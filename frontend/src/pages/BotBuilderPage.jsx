import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Eye,
  Layers,
  Plus,
  QrCode,
  Rocket,
  Save,
  Send,
  Sliders,
  Trash2,
} from 'lucide-react';
import Layout from '../components/Layout';
import { CardHeader, ExecutiveHero, Modal, StatusBadge, ToastBanner } from '../components/Ui';
import WhatsAppQrModal from '../components/WhatsAppQrModal';
import { api } from '../lib/api';

const QUESTION_TYPES = [
  { type: 'Text', label: 'Text Input (Single Line)' },
  { type: 'Multi-line', label: 'Text Input (Multi-line)' },
  { type: 'Single Select', label: 'Multiple Choice (Single)' },
  { type: 'Multi Select', label: 'Multiple Choice (Multi)' },
  { type: 'Dropdown', label: 'Dropdown (Master DB)' },
  { type: 'Number', label: 'Number Input' },
  { type: 'Phone', label: 'Phone Number' },
  { type: 'Email', label: 'Email' },
  { type: 'Date Picker', label: 'Date Picker' },
  { type: 'File Upload', label: 'File Upload (Photo/ID)' },
  { type: 'OTP', label: 'OTP Verification' },
  { type: 'Confirmation', label: 'Confirmation (Yes/No)' },
  { type: 'Message', label: 'Thank You / Info Message' },
];

const CRM_FIELD_MAPPINGS = [
  '',
  '$partner.language',
  '$partner.full_name',
  '$partner.mobile',
  '$partner.society_name',
  '$partner.building',
  '$partner.security_id',
  '$partner.selfie',
  '$lead.customer_name',
  '$lead.mobile',
  '$lead.lead_type',
  '$lead.society_name',
  '$lead.budget_or_rent',
];

const FLOW_TYPES = ['Registration', 'Lead Submission', 'Lead Status', 'Earnings', 'Rewards', 'Custom'];

function parseNodes(flow) {
  try {
    const parsed = JSON.parse(flow?.nodesJson || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function BotBuilderPage() {
  const [flows, setFlows] = useState([]);
  const [selectedFlowId, setSelectedFlowId] = useState(null);
  const [flowName, setFlowName] = useState('');
  const [flowType, setFlowType] = useState('Registration');
  const [flowStatus, setFlowStatus] = useState('Draft');
  const [flowVersion, setFlowVersion] = useState(1);
  const [nodes, setNodes] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [simPhone, setSimPhone] = useState('+91 98765 11001');
  const [simLeadName, setSimLeadName] = useState('Bot Test Lead');
  const [simLeadPhone, setSimLeadPhone] = useState('');
  const [waStatus, setWaStatus] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { sender: 'bot', text: 'Send "Hi" to test the live multi-step Watchman WhatsApp bot!' },
  ]);
  const [chatBusy, setChatBusy] = useState(false);
  const [toast, setToast] = useState('');

  async function loadFlows(pickId) {
    const list = await api.get('/bot/flows').catch(() => []);
    const arr = Array.isArray(list) ? list : [];
    setFlows(arr);
    const chosen = arr.find((f) => f.id === (pickId ?? selectedFlowId)) || arr[0];
    if (chosen) {
      selectFlow(chosen);
    }
  }

  function selectFlow(flow) {
    setSelectedFlowId(flow.id);
    setFlowName(flow.name || '');
    setFlowType(flow.flowType || 'Registration');
    setFlowStatus(flow.status || 'Draft');
    setFlowVersion(flow.version || 1);
    const parsed = parseNodes(flow);
    setNodes(parsed);
    setSelectedIdx(0);
  }

  useEffect(() => {
    loadFlows();
    api.get('/bot/whatsapp-status').then(setWaStatus).catch(() => {});
  }, []);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }

  function addNode(questionType) {
    const nextNum = nodes.length + 1;
    const newNode = {
      id: `Q${String(nextNum).padStart(3, '0')}`,
      text: `Enter ${questionType} question...`,
      type: questionType,
      required: true,
      validation: '',
      conditionNext: '',
      crmField: '',
      helpText: '',
    };
    const next = [...nodes, newNode];
    setNodes(next);
    setSelectedIdx(next.length - 1);
  }

  function moveNode(idx, dir) {
    const target = idx + dir;
    if (target < 0 || target >= nodes.length) return;
    const copy = [...nodes];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setNodes(copy);
    setSelectedIdx(target);
  }

  function removeNode(idx) {
    const copy = nodes.filter((_, i) => i !== idx);
    setNodes(copy);
    setSelectedIdx(Math.max(0, Math.min(selectedIdx, copy.length - 1)));
  }

  function updateSelectedNode(patch) {
    setNodes((prev) => prev.map((n, i) => (i === selectedIdx ? { ...n, ...patch } : n)));
  }

  async function handleNewFlow() {
    const created = await api.post('/bot/flows', {
      name: `Custom Flow ${flows.length + 1}`,
      flowType: 'Custom',
      nodes: [
        {
          id: 'Q001',
          text: 'Welcome to Gatekeeper Network!',
          type: 'Text',
          required: true,
          crmField: '$lead.customer_name',
        },
      ],
    });
    notify(`Created draft "${created.name}"`);
    await loadFlows(created.id);
  }

  async function handleSaveDraft() {
    if (!selectedFlowId) return;
    await api.patch(`/bot/flows/${selectedFlowId}`, {
      name: flowName,
      flowType,
      nodes,
    });
    notify(`Saved draft "${flowName}"`);
    await loadFlows(selectedFlowId);
  }

  async function handlePublish() {
    if (!selectedFlowId) return;
    await api.patch(`/bot/flows/${selectedFlowId}`, {
      name: flowName,
      flowType,
      nodes,
    });
    const pub = await api.post(`/bot/flows/${selectedFlowId}/publish`, {});
    notify(`Published "${pub.name}" v${pub.version}`);
    await loadFlows(selectedFlowId);
  }

  async function handleSimulateSubmit(e) {
    e.preventDefault();
    const phoneToUse = simLeadPhone.trim() || `+91 98${Math.floor(10000000 + Math.random() * 89999999)}`;
    const res = await api.post('/bot/webhook/simulate', {
      action: 'SUBMIT_LEAD',
      partnerPhone: simPhone,
      data: {
        name: simLeadName,
        phone: phoneToUse,
        leadType: 'Property',
        societyName: 'Lodha Aqua',
        flatWing: 'B-502',
      },
    });
    notify(`Webhook Simulated: ${res.lead?.leadCode} created (${res.lead?.status})`);
  }

  async function sendLiveChatMessage(textToSend) {
    const msg = String(textToSend || '').trim();
    if (!msg || chatBusy) return;
    setChatMessages((prev) => [...prev, { sender: 'user', text: msg }]);
    setChatInput('');
    setChatBusy(true);
    try {
      const res = await api.post('/bot/webhook/chat', {
        from: simPhone,
        text: msg,
      });
      setChatMessages((prev) => [...prev, { sender: 'bot', text: res?.reply || 'OK' }]);
      if (res?.created?.leadCode) {
        notify(`Live Chat created Lead ${res.created.leadCode}`);
      } else if (res?.created?.partnerCode) {
        notify(`Live Chat registered Partner ${res.created.partnerCode}`);
      }
    } catch (err) {
      setChatMessages((prev) => [...prev, { sender: 'bot', text: `Error: ${err.message}` }]);
    } finally {
      setChatBusy(false);
    }
  }

  const activeNode = nodes[selectedIdx] || null;

  return (
    <Layout
      title="WhatsApp Bot Flow Builder"
      subtitle="3-Panel Visual Flow Designer (Question Types, Flow Canvas & CRM Field Mapping)"
    >
      <ToastBanner message={toast} />

      <ExecutiveHero
        icon={Bot}
        badge={`${flowStatus} v${flowVersion}`}
        title={flowName || 'WhatsApp Bot Designer'}
        subtitle="Design Watchman WhatsApp conversations without code & simulate incoming leads"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleNewFlow}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Flow
            </button>
            <button
              onClick={() => setQrOpen(true)}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center gap-1"
            >
              <QrCode className="w-3.5 h-3.5" /> WhatsApp QR
            </button>
            <button
              onClick={() => setPreviewOpen(true)}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold flex items-center gap-1"
            >
              <Eye className="w-3.5 h-3.5" /> Preview & Simulate
            </button>
            <button
              onClick={handleSaveDraft}
              className="px-3.5 py-2 rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Save Draft
            </button>
            <button
              onClick={handlePublish}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md"
            >
              <Rocket className="w-3.5 h-3.5" /> Publish
            </button>
          </div>
        }
      />

      {/* Flow Selector Top Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 mb-5 shadow-sm flex flex-wrap items-center gap-3 text-xs">
        <select
          aria-label="Select Bot Flow"
          value={selectedFlowId || ''}
          onChange={(e) => {
            const found = flows.find((f) => f.id === Number(e.target.value));
            if (found) selectFlow(found);
          }}
          className="w-full sm:w-auto max-w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-800"
        >
          {flows.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name} (v{f.version} • {f.status})
            </option>
          ))}
        </select>

        <input
          value={flowName}
          onChange={(e) => setFlowName(e.target.value)}
          placeholder="Flow Name"
          className="w-full sm:flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-2 font-semibold outline-none focus:border-blue-500"
        />

        <select
          value={flowType}
          onChange={(e) => setFlowType(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold"
        >
          {FLOW_TYPES.map((ft) => (
            <option key={ft} value={ft}>
              {ft}
            </option>
          ))}
        </select>

        <StatusBadge status={flowStatus} />
        <span className="text-[11px] font-bold text-slate-400">v{flowVersion}</span>
      </div>

      {/* 3-Panel Visual Flow Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Panel: Question Types */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm h-fit">
          <CardHeader
            icon={Layers}
            iconTone="blue"
            title="Question Types"
            subtitle="Drag or click to add"
          />
          <div className="space-y-1.5">
            {QUESTION_TYPES.map((q) => (
              <button
                key={q.type}
                type="button"
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', q.type)}
                onClick={() => addNode(q.type)}
                className="w-full text-left px-3 py-2 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:border-blue-400 hover:bg-blue-50/50 text-xs font-semibold text-slate-700 flex items-center justify-between transition"
              >
                <span>{q.label}</span>
                <Plus className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Center Canvas: Flow Nodes */}
        <div
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm min-h-[480px]"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const qType = e.dataTransfer.getData('text/plain');
            if (qType) addNode(qType);
          }}
        >
          <CardHeader
            icon={Bot}
            iconTone="purple"
            title="Flow Canvas"
            subtitle="Click any step to configure"
            pill={`${nodes.length} Steps`}
          />

          <div className="space-y-3 bg-slate-50/70 rounded-2xl border border-dashed border-slate-300 p-3">
            {nodes.map((node, idx) => (
              <div
                key={`${node.id}-${idx}`}
                onClick={() => setSelectedIdx(idx)}
                className={`bg-white rounded-2xl p-3.5 border-2 cursor-pointer transition shadow-sm ${
                  idx === selectedIdx
                    ? 'border-blue-600 ring-2 ring-blue-500/15'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-mono text-[11px] font-bold">
                      {node.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold">
                      {node.type}
                    </span>
                    {node.required && (
                      <span className="text-[10px] font-bold text-rose-500">Required</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => moveNode(idx, -1)}
                      className="p-1 rounded hover:bg-slate-100 text-slate-500"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => moveNode(idx, 1)}
                      className="p-1 rounded hover:bg-slate-100 text-slate-500"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeNode(idx)}
                      className="p-1 rounded hover:bg-rose-50 text-rose-500"
                      title="Delete Step"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-xs font-semibold text-slate-800">{node.text}</div>

                {(node.crmField || node.conditionNext) && (
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                    {node.crmField && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono">
                        Map: {node.crmField}
                      </span>
                    )}
                    {node.conditionNext && (
                      <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                        Rule: {node.conditionNext}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel: Question Properties */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm h-fit text-xs">
          <CardHeader
            icon={Sliders}
            iconTone="green"
            title="Question Properties"
            subtitle="Prompt text, CRM field & logic"
          />
          {activeNode ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Question ID</label>
                  <input
                    value={activeNode.id}
                    onChange={(e) => updateSelectedNode({ id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Question Type</label>
                  <select
                    value={activeNode.type}
                    onChange={(e) => updateSelectedNode({ type: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    {QUESTION_TYPES.map((q) => (
                      <option key={q.type} value={q.type}>
                        {q.type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Question Text (WhatsApp Prompt)</label>
                <textarea
                  rows={3}
                  value={activeNode.text}
                  onChange={(e) => updateSelectedNode({ text: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">CRM Field Mapping</label>
                <select
                  value={activeNode.crmField || ''}
                  onChange={(e) => updateSelectedNode({ crmField: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono"
                >
                  {CRM_FIELD_MAPPINGS.map((m) => (
                    <option key={m || 'none'} value={m}>
                      {m || '-- None --'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1">Conditional Branch / Next Rule</label>
                <input
                  value={activeNode.conditionNext || ''}
                  onChange={(e) => updateSelectedNode({ conditionNext: e.target.value })}
                  placeholder="e.g., If Property -> Q006 else Q009"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Validation / Help Text</label>
                <input
                  value={activeNode.helpText || ''}
                  onChange={(e) => updateSelectedNode({ helpText: e.target.value })}
                  placeholder="e.g., Enter 10-digit mobile number"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-2"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/70 font-semibold cursor-pointer">
                <span>Required Step</span>
                <input
                  type="checkbox"
                  checked={Boolean(activeNode.required)}
                  onChange={(e) => updateSelectedNode({ required: e.target.checked })}
                />
              </label>
            </div>
          ) : (
            <div className="text-slate-400 py-8 text-center">Select a step on canvas to edit.</div>
          )}
        </div>
      </div>

      {/* Preview + Live Webhook & Interactive Chat Simulator Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`WhatsApp Preview & Live Bot — ${flowName}`}
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-slate-800">Meta Cloud API Webhook Ready</div>
              <div className="text-[11px] text-slate-500">
                Callback: <code className="font-mono text-blue-600">/api/v1/bot/webhook</code> • Redis:{' '}
                {waStatus?.redisConnected ? 'Connected' : 'In-Memory'}
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                waStatus?.hasAccessToken && waStatus?.hasPhoneNumberId
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {waStatus?.hasAccessToken && waStatus?.hasPhoneNumberId
                ? 'Meta Token Active'
                : 'Simulator Mode (Add Token in .env for Phone)'}
            </span>
          </div>

          <div className="bg-[#e5ddd5] rounded-2xl p-3.5 space-y-2 max-h-56 overflow-y-auto">
            {chatMessages.map((m, i) => (
              <div
                key={i}
                className={`rounded-xl p-2.5 shadow-sm max-w-[85%] whitespace-pre-line ${
                  m.sender === 'user'
                    ? 'bg-[#dcf8c6] ml-auto rounded-tr-none text-slate-900'
                    : 'bg-white rounded-tl-none text-slate-800'
                }`}
              >
                <div className="text-[10px] font-bold text-emerald-700 mb-0.5">
                  {m.sender === 'user' ? simPhone : 'Gatekeeper Bot'}
                </div>
                <div>{m.text}</div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendLiveChatMessage(chatInput);
            }}
            className="flex gap-2"
          >
            <button
              type="button"
              onClick={() => sendLiveChatMessage('Hi')}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 shrink-0"
            >
              Send "Hi"
            </button>
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder='Reply here (e.g. "Hi", "1", name, phone)...'
              className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
            <button
              type="submit"
              disabled={chatBusy}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shrink-0"
            >
              Send
            </button>
          </form>

          <form onSubmit={handleSimulateSubmit} className="border-t border-slate-200 pt-3 space-y-2.5">
            <div className="font-bold text-slate-900">Quick 1-Click Webhook Lead Test</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={simPhone}
                onChange={(e) => setSimPhone(e.target.value)}
                placeholder="Partner Phone"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
              <input
                value={simLeadName}
                onChange={(e) => setSimLeadName(e.target.value)}
                placeholder="Lead Customer Name"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
            </div>
            <input
              value={simLeadPhone}
              onChange={(e) => setSimLeadPhone(e.target.value)}
              placeholder="Customer Phone (leave blank for random)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" /> Test Webhook & Create Lead in CRM
            </button>
          </form>
        </div>
      </Modal>

      <WhatsAppQrModal open={qrOpen} onClose={() => setQrOpen(false)} onNotify={notify} />
    </Layout>
  );
}

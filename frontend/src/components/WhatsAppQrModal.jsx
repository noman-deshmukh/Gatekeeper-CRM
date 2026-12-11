import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, ExternalLink, QrCode } from 'lucide-react';
import { Modal } from './Ui';

const WA_NUMBER_STORAGE_KEY = 'gatekeeper_wa_business_number';

function normalizeDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '919876500000';
  return digits.length === 10 ? `91${digits}` : digits;
}

function buildDefaultMessage(mode, partner) {
  if (mode === 'register') {
    return [
      'Hi Gatekeeper CRM!',
      'Watchman Partner Registration:',
      'Name: ',
      `Society: ${partner?.societyName || ''}`,
      `Wing: ${partner?.buildingWing || ''}`,
    ].join('\n');
  }
  const tag = partner
    ? `Partner: ${partner.partnerCode} (${partner.name}${partner.societyName ? ` • ${partner.societyName}` : ''})`
    : 'Watchman Referral';
  return [
    'Hi Gatekeeper CRM!',
    tag,
    'New Lead:',
    'Customer Name: ',
    'Mobile: ',
    'Type (Property/Loan): Property',
  ].join('\n');
}

export default function WhatsAppQrModal({ open, onClose, partner = null, onNotify }) {
  const [businessPhone, setBusinessPhone] = useState(
    () => localStorage.getItem(WA_NUMBER_STORAGE_KEY) || '+91 98765 00000',
  );
  const [mode, setMode] = useState('lead');
  const [messageText, setMessageText] = useState('');
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (!open) return;
    setMessageText(buildDefaultMessage(mode, partner));
  }, [open, mode, partner]);

  useEffect(() => {
    localStorage.setItem(WA_NUMBER_STORAGE_KEY, businessPhone);
  }, [businessPhone]);

  const cleanPhone = normalizeDigits(businessPhone);
  const waLink = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText || 'Hi Gatekeeper CRM!')}`;

  useEffect(() => {
    if (!open) return;
    let active = true;
    QRCode.toDataURL(waLink, {
      width: 260,
      margin: 2,
      color: { dark: '#071a3d', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, waLink]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(waLink);
      onNotify?.('WhatsApp link copied!');
    } catch {
      onNotify?.('Copy failed — use Open WhatsApp below');
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        partner
          ? `WhatsApp QR & Link — ${partner.name} (${partner.partnerCode})`
          : 'Watchman WhatsApp QR & Direct Link'
      }
    >
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              CRM / Receiver WhatsApp Number
            </label>
            <input
              value={businessPhone}
              onChange={(e) => setBusinessPhone(e.target.value)}
              placeholder="+91 98765 00000"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-2 font-semibold outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Quick Template</label>
            <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setMode('lead')}
                className={`py-1.5 rounded-lg font-bold transition ${
                  mode === 'lead' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
                }`}
              >
                Submit Lead
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`py-1.5 rounded-lg font-bold transition ${
                  mode === 'register' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
                }`}
              >
                Register Guard
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#ecfdf5] to-[#e0f2fe] p-4 flex flex-col items-center text-center">
          <div className="bg-white p-3 rounded-2xl shadow-sm">
            {qrUrl ? (
              <img src={qrUrl} alt="Watchman WhatsApp QR Code" className="w-44 h-44 rounded-lg" />
            ) : (
              <div className="w-44 h-44 flex items-center justify-center text-slate-400">
                <QrCode className="w-10 h-10" />
              </div>
            )}
          </div>
          <div className="mt-2.5 font-extrabold text-slate-900 text-sm">
            {partner ? `${partner.partnerCode} • ${partner.societyName || 'Watchman Partner'}` : 'Gatekeeper Watchman QR'}
          </div>
          <div className="text-[11px] text-slate-600">
            Scan with any phone camera to open pre-filled WhatsApp chat
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">Pre-filled WhatsApp Message</label>
          <textarea
            rows={4}
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-2 outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Link
          </button>
          <a
            href={qrUrl || '#'}
            download={`${partner?.partnerCode || 'gatekeeper'}-whatsapp-qr.png`}
            className="py-2.5 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Save QR
          </a>
          <a
            href={waLink}
            target="_blank"
            rel="noreferrer"
            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open WhatsApp
          </a>
        </div>
      </div>
    </Modal>
  );
}

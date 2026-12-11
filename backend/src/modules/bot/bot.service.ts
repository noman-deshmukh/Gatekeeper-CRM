import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { RedisService } from '../../infra/redis/redis.service';
import { PrismaService } from '../../prisma/prisma.service';
import { LeadsService } from '../leads/leads.service';
import { PartnersService } from '../partners/partners.service';

interface FlowStep {
  id: string;
  text: string;
  type: string;
  required?: boolean;
  crmField?: string;
}

interface WhatsAppSession {
  flowType: 'Lead Submission' | 'Registration';
  flowName: string;
  steps: FlowStep[];
  stepIdx: number;
  answers: Record<string, string>;
}

const DEFAULT_LEAD_STEPS: FlowStep[] = [
  { id: 'Q001', text: 'Customer ka Poora Naam bhejein:', type: 'Text', required: true, crmField: '$lead.customer_name' },
  { id: 'Q002', text: 'Customer ka 10-digit Mobile Number bhejein:', type: 'Phone', required: true, crmField: '$lead.mobile' },
  { id: 'Q003', text: 'Requirement type choose karein (Property ya Loan):', type: 'Single Select', required: true, crmField: '$lead.lead_type' },
  { id: 'Q004', text: 'Society ka naam aur Budget/Note bhejein:', type: 'Text', required: false, crmField: '$lead.society_name' },
];

const DEFAULT_REGISTRATION_STEPS: FlowStep[] = [
  { id: 'Q001', text: 'Apna Poora Naam bhejein:', type: 'Text', required: true, crmField: '$partner.full_name' },
  { id: 'Q002', text: 'Apni Society ka naam bhejein:', type: 'Text', required: true, crmField: '$partner.society_name' },
  { id: 'Q003', text: 'Building / Wing ka naam bhejein:', type: 'Text', required: false, crmField: '$partner.building' },
];

@Injectable()
export class BotService {
  private readonly logger = new Logger(BotService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly leadsService: LeadsService,
    private readonly partnersService: PartnersService,
  ) {}

  findAllFlows() {
    return this.prisma.botFlow.findMany({ orderBy: { updatedAt: 'desc' } });
  }

  createFlow(dto: any, actor: any) {
    return this.prisma.botFlow.create({
      data: {
        name: dto.name,
        flowType: dto.flowType || 'Custom',
        status: 'Draft',
        version: 1,
        nodesJson: typeof dto.nodes === 'string' ? dto.nodes : JSON.stringify(dto.nodes || []),
        templatesJson:
          typeof dto.templates === 'string' ? dto.templates : JSON.stringify(dto.templates || {}),
        updatedBy: actor?.name || 'Admin',
      },
    });
  }

  async publishFlow(id: number, actor: any) {
    const flow = await this.prisma.botFlow.findUnique({ where: { id } });
    if (!flow) throw new NotFoundException('Bot flow not found');
    return this.prisma.botFlow.update({
      where: { id },
      data: {
        status: 'Published',
        version: flow.version + 1,
        updatedBy: actor?.name || 'Admin',
      },
    });
  }

  async updateFlow(id: number, dto: any, actor: any) {
    const flow = await this.prisma.botFlow.findUnique({ where: { id } });
    if (!flow) throw new NotFoundException('Bot flow not found');
    return this.prisma.botFlow.update({
      where: { id },
      data: {
        name: dto.name ?? flow.name,
        flowType: dto.flowType ?? flow.flowType,
        status: dto.status ?? flow.status,
        nodesJson:
          dto.nodes !== undefined
            ? typeof dto.nodes === 'string'
              ? dto.nodes
              : JSON.stringify(dto.nodes)
            : flow.nodesJson,
        templatesJson:
          dto.templates !== undefined
            ? typeof dto.templates === 'string'
              ? dto.templates
              : JSON.stringify(dto.templates)
            : flow.templatesJson,
        updatedBy: actor?.name || 'Admin',
      },
    });
  }

  async deleteFlow(id: number) {
    const flow = await this.prisma.botFlow.findUnique({ where: { id } });
    if (!flow) throw new NotFoundException('Bot flow not found');
    await this.prisma.botFlow.delete({ where: { id } });
    return { deleted: true, id };
  }

  async simulateIncomingWebhook(payload: {
    action: 'SUBMIT_LEAD' | 'REGISTER_PARTNER';
    partnerPhone: string;
    data: Record<string, any>;
  }) {
    const partner = await this.prisma.partner.findUnique({ where: { phone: payload.partnerPhone } });

    if (payload.action === 'REGISTER_PARTNER') {
      const created = await this.partnersService.create(
        {
          name: payload.data.name || 'Watchman Partner',
          phone: payload.partnerPhone,
          societyName: payload.data.societyName,
          buildingWing: payload.data.buildingWing,
          language: payload.data.language || 'hi',
          mobileOtpVerified: true,
          whatsappVerified: true,
        },
        { name: 'WhatsApp Bot' },
      );
      return { status: 'PARTNER_CREATED', partner: created };
    }

    const lead = await this.leadsService.create(
      {
        name: payload.data.name,
        phone: payload.data.phone,
        email: payload.data.email,
        leadType: payload.data.leadType || 'Property',
        source: 'WhatsApp',
        societyName: payload.data.societyName || partner?.societyName,
        flatWing: payload.data.flatWing,
        propertyType: payload.data.propertyType,
        requirement: payload.data.requirement,
        budgetOrRent: payload.data.budgetOrRent,
        loanType: payload.data.loanType,
        loanAmount: payload.data.loanAmount,
        partnerId: partner?.id,
      },
      { name: 'WhatsApp Bot' },
    );

    return { status: 'LEAD_CREATED', lead };
  }

  getWhatsAppConfigStatus() {
    return {
      webhookPath: '/api/v1/bot/webhook',
      chatPath: '/api/v1/bot/webhook/chat',
      simulatePath: '/api/v1/bot/webhook/simulate',
      graphApiVersion: process.env.WHATSAPP_API_VERSION || 'v21.0',
      verifyTokenConfigured: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
      hasAccessToken: Boolean(process.env.WHATSAPP_TOKEN),
      hasPhoneNumberId: Boolean(process.env.WHATSAPP_PHONE_ID),
      redisConnected: this.redis.isConnected(),
    };
  }

  verifyMetaWebhook(mode?: string, token?: string, challenge?: string) {
    const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'gatekeeper-verify-token';
    if (mode === 'subscribe' && token === expectedToken && challenge) {
      return challenge;
    }
    throw new ForbiddenException('Invalid WhatsApp webhook verification token');
  }

  async handleMetaWebhook(body: any) {
    const entries = Array.isArray(body?.entry) ? body.entry : [];
    const replies: Array<{ to: string; reply: string; metaSent: boolean }> = [];

    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const messages = Array.isArray(change?.value?.messages) ? change.value.messages : [];
        for (const msg of messages) {
          const from = String(msg?.from || '').trim();
          const text = this.extractMetaMessageText(msg);
          if (!from || !text) continue;
          const res = await this.handleIncomingChat({ from, text, sendToMeta: true });
          replies.push({ to: from, reply: res.reply, metaSent: res.metaSent });
        }
      }
    }

    return { status: 'EVENT_RECEIVED', processed: replies.length, replies };
  }

  private extractMetaMessageText(msg: any): string {
    if (msg?.text?.body) return String(msg.text.body).trim();
    if (msg?.interactive?.button_reply) {
      return String(msg.interactive.button_reply.title || msg.interactive.button_reply.id || '').trim();
    }
    if (msg?.interactive?.list_reply) {
      return String(msg.interactive.list_reply.title || msg.interactive.list_reply.id || '').trim();
    }
    if (msg?.image || msg?.document) return '[Uploaded Media]';
    return '';
  }

  async handleIncomingChat(input: { from: string; text: string; sendToMeta?: boolean }) {
    const from = String(input.from || '').trim() || '+91 98765 11001';
    const text = String(input.text || '').trim();
    const sessionKey = `wa_session:${from.replace(/\s+/g, '')}`;
    const cmd = text.toLowerCase();

    let reply = '';

    if (!text || ['hi', 'hello', 'hey', 'start', 'menu', '0', 'reset', 'cancel'].includes(cmd)) {
      await this.redis.del(sessionKey);
      reply = this.welcomeMenuText();
      const metaSent = input.sendToMeta ? await this.sendMetaReply(from, reply) : false;
      return { from, reply, sessionActive: false, metaSent };
    }

    let session = await this.redis.getJson<WhatsAppSession>(sessionKey);

    if (!session) {
      if (cmd === '1' || cmd.includes('lead')) {
        session = await this.createSession('Lead Submission');
      } else if (cmd === '2' || cmd.includes('register') || cmd.includes('partner')) {
        session = await this.createSession('Registration');
      } else if (cmd === '3' || cmd.includes('status')) {
        reply = await this.buildLeadStatusReply(from);
        const metaSent = input.sendToMeta ? await this.sendMetaReply(from, reply) : false;
        return { from, reply, sessionActive: false, metaSent };
      } else if (cmd === '4' || cmd.includes('earning') || cmd.includes('commission')) {
        reply = await this.buildEarningsReply(from);
        const metaSent = input.sendToMeta ? await this.sendMetaReply(from, reply) : false;
        return { from, reply, sessionActive: false, metaSent };
      } else {
        reply = this.welcomeMenuText();
        const metaSent = input.sendToMeta ? await this.sendMetaReply(from, reply) : false;
        return { from, reply, sessionActive: false, metaSent };
      }

      const firstPrompt = this.advanceToNextPrompt(session);
      if (firstPrompt.done) {
        const finalMsg = await this.finalizeSession(from, session, firstPrompt.messages);
        await this.redis.del(sessionKey);
        const metaSent = input.sendToMeta ? await this.sendMetaReply(from, finalMsg.reply) : false;
        return { from, reply: finalMsg.reply, created: finalMsg.created, sessionActive: false, metaSent };
      }
      await this.redis.setJson(sessionKey, session, 1800);
      reply = [...firstPrompt.messages, firstPrompt.prompt].join('\n\n');
      const metaSent = input.sendToMeta ? await this.sendMetaReply(from, reply) : false;
      return { from, reply, sessionActive: true, stepIdx: session.stepIdx, metaSent };
    }

    const currentStep = session.steps[session.stepIdx];
    if (currentStep) {
      if (currentStep.type === 'Phone' && text.replace(/\D/g, '').length < 8) {
        reply = `Please enter a valid mobile number (at least 8 digits).\n\n${currentStep.text}`;
        const metaSent = input.sendToMeta ? await this.sendMetaReply(from, reply) : false;
        return { from, reply, sessionActive: true, stepIdx: session.stepIdx, metaSent };
      }
      const fieldKey = currentStep.crmField || this.inferFieldKey(session.flowType, currentStep, session.stepIdx);
      session.answers[fieldKey] = text;
      session.stepIdx += 1;
    }

    const nextPrompt = this.advanceToNextPrompt(session);
    if (nextPrompt.done) {
      const finalMsg = await this.finalizeSession(from, session, nextPrompt.messages);
      await this.redis.del(sessionKey);
      const metaSent = input.sendToMeta ? await this.sendMetaReply(from, finalMsg.reply) : false;
      return { from, reply: finalMsg.reply, created: finalMsg.created, sessionActive: false, metaSent };
    }

    await this.redis.setJson(sessionKey, session, 1800);
    reply = [...nextPrompt.messages, nextPrompt.prompt].join('\n\n');
    const metaSent = input.sendToMeta ? await this.sendMetaReply(from, reply) : false;
    return { from, reply, sessionActive: true, stepIdx: session.stepIdx, metaSent };
  }

  private welcomeMenuText() {
    return [
      'Gatekeeper Network CRM — Watchman Bot',
      'Reply with an option number:',
      '1. Submit New Lead (Property / Loan)',
      '2. Register as Watchman Partner',
      '3. Check My Lead Status',
      '4. Check My Commission Earnings',
      '(Send "menu" anytime to restart)',
    ].join('\n');
  }

  private async createSession(flowType: 'Lead Submission' | 'Registration'): Promise<WhatsAppSession> {
    const published = await this.prisma.botFlow.findFirst({
      where: { flowType, status: 'Published' },
      orderBy: { version: 'desc' },
    });
    const fallback = published
      ? null
      : await this.prisma.botFlow.findFirst({
          where: { flowType },
          orderBy: { updatedAt: 'desc' },
        });
    const flow = published || fallback;

    let steps: FlowStep[] = [];
    if (flow?.nodesJson) {
      try {
        const parsed = JSON.parse(flow.nodesJson);
        if (Array.isArray(parsed) && parsed.length > 0) steps = parsed;
      } catch {
        steps = [];
      }
    }
    if (steps.length === 0) {
      steps = flowType === 'Registration' ? DEFAULT_REGISTRATION_STEPS : DEFAULT_LEAD_STEPS;
    }

    return {
      flowType,
      flowName: flow?.name || flowType,
      steps,
      stepIdx: 0,
      answers: {},
    };
  }

  private advanceToNextPrompt(session: WhatsAppSession) {
    const messages: string[] = [];
    while (session.stepIdx < session.steps.length) {
      const step = session.steps[session.stepIdx];
      if (step.type === 'Message') {
        if (step.text) messages.push(step.text);
        session.stepIdx += 1;
        continue;
      }
      return {
        done: false,
        messages,
        prompt: `[${session.stepIdx + 1}/${session.steps.length}] ${step.text}`,
      };
    }
    return { done: true, messages, prompt: '' };
  }

  private inferFieldKey(flowType: string, step: FlowStep, idx: number) {
    const low = `${step.text} ${step.type}`.toLowerCase();
    if (flowType === 'Registration') {
      if (low.includes('language')) return '$partner.language';
      if (low.includes('name') && !low.includes('society')) return '$partner.full_name';
      if (low.includes('mobile') || low.includes('phone') || step.type === 'Phone') return '$partner.mobile';
      if (low.includes('society')) return '$partner.society_name';
      if (low.includes('building') || low.includes('wing')) return '$partner.building';
      if (low.includes('security id')) return '$partner.security_id';
      if (low.includes('selfie')) return '$partner.selfie';
      return `$partner.step_${idx + 1}`;
    }
    if (low.includes('name') && !low.includes('society')) return '$lead.customer_name';
    if (low.includes('mobile') || low.includes('phone') || step.type === 'Phone') return '$lead.mobile';
    if (low.includes('loan') || low.includes('type') || low.includes('property')) return '$lead.lead_type';
    if (low.includes('society')) return '$lead.society_name';
    if (low.includes('budget') || low.includes('rent')) return '$lead.budget_or_rent';
    return `$lead.step_${idx + 1}`;
  }

  private async finalizeSession(from: string, session: WhatsAppSession, trailingMsgs: string[]) {
    const a = session.answers;
    if (session.flowType === 'Registration') {
      const partner = await this.partnersService.create(
        {
          name: a['$partner.full_name'] || 'Watchman Partner',
          phone: a['$partner.mobile'] || from,
          societyName: a['$partner.society_name'] || 'Lodha Aqua (Dahisar East)',
          buildingWing: a['$partner.building'] || 'Tower 1',
          language: (a['$partner.language'] || 'hi').slice(0, 2).toLowerCase(),
          mobileOtpVerified: true,
          whatsappVerified: true,
          securityIdUploaded: Boolean(a['$partner.security_id']),
          selfieUploaded: Boolean(a['$partner.selfie']),
        },
        { name: 'WhatsApp Bot' },
      );
      const reply = [
        ...trailingMsgs,
        `Partner Registered! ID: ${partner.partnerCode} (${partner.verificationScore}/100 • ${partner.tier})`,
      ].join('\n');
      return { reply, created: { partnerCode: partner.partnerCode, id: partner.id } };
    }

    const rawType = String(a['$lead.lead_type'] || '').toLowerCase();
    const leadType = rawType.includes('loan') ? 'Loan' : 'Property';
    const simRes = await this.simulateIncomingWebhook({
      action: 'SUBMIT_LEAD',
      partnerPhone: from,
      data: {
        name: a['$lead.customer_name'] || 'WhatsApp Lead',
        phone: a['$lead.mobile'] || from,
        leadType,
        societyName: a['$lead.society_name'],
        budgetOrRent: a['$lead.budget_or_rent'],
      },
    });
    const createdLead = (simRes as any).lead;
    const reply = [
      ...trailingMsgs,
      `Lead Created in CRM! Code: ${createdLead.leadCode} (${createdLead.leadType} • ${createdLead.status})`,
    ].join('\n');
    return { reply, created: { leadCode: createdLead.leadCode, id: createdLead.id } };
  }

  private async buildLeadStatusReply(from: string) {
    const partner = await this.prisma.partner.findUnique({ where: { phone: from } });
    const leads = await this.prisma.lead.findMany({
      where: partner ? { partnerId: partner.id } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 4,
    });
    if (!leads.length) return 'No leads found yet. Reply 1 to submit a new lead.';
    return [
      'Latest Leads Status:',
      ...leads.map((l) => `• ${l.leadCode}: ${l.name} — ${l.status}`),
    ].join('\n');
  }

  private async buildEarningsReply(from: string) {
    const partner = await this.prisma.partner.findUnique({ where: { phone: from } });
    const commissions = await this.prisma.commission.findMany({
      where: partner ? { partnerId: partner.id } : undefined,
      take: 20,
    });
    const pending = commissions
      .filter((c) => c.status !== 'Paid')
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    const paid = commissions
      .filter((c) => c.status === 'Paid')
      .reduce((s, c) => s + Number(c.amount || 0), 0);
    return `Commission Summary:\n• Paid: ₹${paid.toLocaleString('en-IN')}\n• Pending/Approved: ₹${pending.toLocaleString('en-IN')}`;
  }

  private async sendMetaReply(to: string, messageText: string): Promise<boolean> {
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_ID;
    const version = process.env.WHATSAPP_API_VERSION || 'v21.0';
    if (!token || !phoneId) {
      this.logger.log(`WhatsApp reply simulated (no WHATSAPP_TOKEN/WHATSAPP_PHONE_ID): "${messageText.split('\n')[0]}"`);
      return false;
    }
    try {
      const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: to.replace(/\D/g, ''),
          type: 'text',
          text: { body: messageText },
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        this.logger.warn(`Meta Graph API send failed (${res.status}): ${errBody}`);
        return false;
      }
      return true;
    } catch (err: any) {
      this.logger.warn(`Meta Graph API send error: ${err?.message || err}`);
      return false;
    }
  }
}

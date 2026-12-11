import {
  BarChart3,
  Briefcase,
  Building2,
  Check,
  HandCoins,
  Handshake,
  IndianRupee,
  Landmark,
  MapPin,
  PhoneCall,
  Upload,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { formatINR } from '../components/Ui';

export const ROLE_BAR_COLORS = ['#0b63f3', '#10b981', '#f59e0b', '#8b5cf6'];

/**
 * Builds role-specific hero stats, KPI cards, chart dataset, and overview action queue
 * so every role dashboard reflects its own BRD workflow instead of sharing one generic view.
 */
export function buildRoleDashboardView({
  roleKey,
  kpis = {},
  leads = [],
  partners = [],
  commissions = [],
  payouts = [],
}) {
  const propertyLeads = leads.filter((l) => l.leadType === 'Property');
  const loanLeads = leads.filter((l) => l.leadType === 'Loan');
  const activePartners = partners.filter((p) => p.status === 'Active');
  const pendingPartners = partners.filter((p) => p.status !== 'Active');
  const newOrFollowupLeads = leads.filter(
    (l) => !['Qualified', 'Converted', 'Closed', 'Duplicate', 'Rejected', 'Lost'].includes(l.status),
  );
  const qualifiedLeads = leads.filter((l) => l.status === 'Qualified');
  const closedLeads = leads.filter((l) => l.status === 'Closed' || l.status === 'Converted');

  const pendingCommSum = commissions
    .filter((c) => c.status === 'Pending')
    .reduce((s, c) => s + Number(c.amount || 0), 0);
  const approvedCommSum = commissions
    .filter((c) => c.status === 'Approved')
    .reduce((s, c) => s + Number(c.amount || 0), 0);
  const paidCommSum = commissions
    .filter((c) => c.status === 'Paid')
    .reduce((s, c) => s + Number(c.amount || 0), 0);

  switch (roleKey) {
    case 'marketing-manager': {
      const topPartners = [...partners]
        .sort((a, b) => (b.verificationScore || 0) - (a.verificationScore || 0))
        .slice(0, 5);
      const tierCount = (tier) => partners.filter((p) => p.tier === tier).length;
      return {
        heroStats: [
          { label: 'Areas', value: kpis.areasCovered ?? 0 },
          { label: 'Watchmen', value: partners.length },
          { label: 'Verified', value: activePartners.length },
        ],
        kpiCards: [
          { title: 'Areas Covered', value: kpis.areasCovered ?? 0, icon: MapPin, tone: 'purple' },
          { title: 'Watchmen Registered', value: partners.length, icon: Handshake, tone: 'blue' },
          { title: 'Verified Partners', value: activePartners.length, icon: Check, tone: 'green' },
          {
            title: 'Team Commission',
            value: formatINR((kpis.commissionPaid || 0) + (kpis.commissionPending || 0)),
            icon: IndianRupee,
            tone: 'amber',
          },
        ],
        chartTitle: 'Watchman Partner Tiers',
        chartSubtitle: '100-Point verification tier distribution',
        chartData: [
          { name: 'Platinum', value: tierCount('Platinum'), color: '#8b5cf6' },
          { name: 'Gold', value: tierCount('Gold'), color: '#f59e0b' },
          { name: 'Silver', value: tierCount('Silver'), color: '#64748b' },
          { name: 'Bronze', value: tierCount('Bronze'), color: '#f97316' },
        ],
        queueTitle: 'Top Watchmen Network',
        queueSubtitle: 'Ranked by 100-point verification score',
        queuePill: `${partners.length} Partners`,
        emptyQueueText: 'No watchman partners registered yet.',
        queueItems: topPartners.map((p) => ({
          id: `mm-${p.id}`,
          title: `${p.name} (${p.partnerCode})`,
          subtitle: `${p.societyName || 'Unassigned'} • ${p.verificationScore}/100 pts`,
          badge: p.tier,
        })),
      };
    }

    case 'marketing-executive': {
      const highTier = partners.filter((p) => p.tier === 'Platinum' || p.tier === 'Gold').length;
      return {
        heroStats: [
          { label: 'Target', value: '5/day' },
          { label: 'Watchmen', value: partners.length },
          { label: 'Pending', value: pendingPartners.length },
        ],
        kpiCards: [
          { title: "Today's Target", value: '5 Guards', icon: Briefcase, tone: 'blue' },
          { title: 'My Watchmen', value: partners.length, icon: Handshake, tone: 'green' },
          { title: 'Pending Verification', value: pendingPartners.length, icon: UserPlus, tone: 'amber' },
          { title: 'Commission Earned', value: formatINR(paidCommSum), icon: Wallet, tone: 'purple' },
        ],
        chartTitle: 'Field Onboarding Progress',
        chartSubtitle: 'Verified watchmen vs pending KYC checks',
        chartData: [
          { name: 'Registered', value: partners.length, color: '#0b63f3' },
          { name: 'Active', value: activePartners.length, color: '#10b981' },
          { name: 'Pending', value: pendingPartners.length, color: '#f59e0b' },
          { name: 'Gold / Plat', value: highTier, color: '#8b5cf6' },
        ],
        queueTitle: 'Recent Watchman Onboarding',
        queueSubtitle: '100-Point verification status by guard',
        queuePill: `${partners.length} Watchmen`,
        emptyQueueText: 'Register your first society watchman from the tab above.',
        queueItems: partners.slice(0, 5).map((p) => ({
          id: `me-${p.id}`,
          title: `${p.name} (${p.partnerCode})`,
          subtitle: `${p.societyName || 'Society'} • ${p.verificationScore}/100 (${p.tier})`,
          badge: p.status,
          actionType: p.status !== 'Active' ? 'approvePartner' : undefined,
          actionLabel: p.status !== 'Active' ? 'Verify' : undefined,
          raw: p,
        })),
      };
    }

    case 'telecaller': {
      const newCount = leads.filter((l) => l.status === 'New').length;
      const contactedCount = leads.filter((l) => l.status === 'Contacted').length;
      return {
        heroStats: [
          { label: 'New', value: newCount },
          { label: 'Queue', value: newOrFollowupLeads.length },
          { label: 'Qualified', value: qualifiedLeads.length },
        ],
        kpiCards: [
          { title: 'New Leads', value: newCount, icon: PhoneCall, tone: 'blue' },
          { title: 'Follow-ups / Contacted', value: contactedCount, icon: Users, tone: 'amber' },
          { title: 'Qualified Leads', value: qualifiedLeads.length, icon: Check, tone: 'green' },
          { title: 'Converted / Closed', value: closedLeads.length, icon: BarChart3, tone: 'purple' },
        ],
        chartTitle: 'Telecalling Funnel',
        chartSubtitle: 'New inbound calls to qualified & closed leads',
        chartData: [
          { name: 'New', value: newCount, color: '#0b63f3' },
          { name: 'Contacted', value: contactedCount, color: '#f59e0b' },
          { name: 'Qualified', value: qualifiedLeads.length, color: '#8b5cf6' },
          { name: 'Closed', value: closedLeads.length, color: '#10b981' },
        ],
        queueTitle: 'Priority Call Queue',
        queueSubtitle: 'Unqualified leads awaiting confirmation call',
        queuePill: `${newOrFollowupLeads.length} To Call`,
        emptyQueueText: 'All leads in the queue are already qualified!',
        queueItems: newOrFollowupLeads.slice(0, 5).map((l) => ({
          id: `tc-${l.id}`,
          title: `${l.name} (${l.leadCode})`,
          subtitle: `${l.phone || 'No phone'} • ${l.leadType} • ${l.source}`,
          badge: l.status,
          actionType: 'qualifyLead',
          actionLabel: 'Qualify',
          raw: l,
        })),
      };
    }

    case 'property': {
      const visitsCount = propertyLeads.filter((l) => l.status === 'Visit Scheduled').length;
      const negCount = propertyLeads.filter((l) => l.status === 'Negotiation').length;
      const propClosed = propertyLeads.filter(
        (l) => l.status === 'Closed' || l.status === 'Converted',
      ).length;
      const propInitial = propertyLeads.length - visitsCount - negCount - propClosed;
      return {
        heroStats: [
          { label: 'Property', value: propertyLeads.length },
          { label: 'Visits', value: kpis.siteVisits ?? visitsCount },
          { label: 'Closed', value: propClosed },
        ],
        kpiCards: [
          { title: 'Property Leads', value: propertyLeads.length, icon: Building2, tone: 'blue' },
          { title: 'Site Visits', value: kpis.siteVisits ?? 0, icon: Briefcase, tone: 'purple' },
          { title: 'Negotiation / Visit', value: visitsCount + negCount, icon: Users, tone: 'amber' },
          { title: 'Deals Closed', value: propClosed, icon: Check, tone: 'green' },
        ],
        chartTitle: 'Property Deal Pipeline',
        chartSubtitle: 'Property leads by visit & closure stage',
        chartData: [
          { name: 'Initial', value: Math.max(0, propInitial), color: '#0b63f3' },
          { name: 'Site Visit', value: visitsCount, color: '#8b5cf6' },
          { name: 'Negotiation', value: negCount, color: '#f59e0b' },
          { name: 'Closed', value: propClosed, color: '#10b981' },
        ],
        queueTitle: 'Property Site Visit Queue',
        queueSubtitle: 'Property inquiries ready for visit or closure',
        queuePill: `${propertyLeads.length} Property`,
        emptyQueueText: 'No property leads assigned yet.',
        queueItems: propertyLeads.slice(0, 5).map((l) => ({
          id: `pr-${l.id}`,
          title: `${l.name} (${l.leadCode})`,
          subtitle: `${l.societyName || l.source} • ${l.phone || ''}`,
          badge: l.status,
          actionType: 'visitModal',
          actionLabel: 'Schedule Visit',
          raw: l,
        })),
      };
    }

    case 'loan': {
      const loanInitial = loanLeads.filter(
        (l) => l.status === 'New' || l.status === 'Contacted',
      ).length;
      const loanDocsPending = loanLeads.filter((l) => l.status === 'Qualified').length;
      const loanBankSub = loanLeads.filter((l) => l.status === 'Converted').length;
      const loanDisbursed = loanLeads.filter((l) => l.status === 'Closed').length;
      return {
        heroStats: [
          { label: 'Loan Leads', value: loanLeads.length },
          { label: 'Processing', value: loanDocsPending + loanBankSub },
          { label: 'Disbursed', value: loanDisbursed },
        ],
        kpiCards: [
          { title: 'Loan Leads', value: loanLeads.length, icon: Landmark, tone: 'blue' },
          { title: 'Docs / Processing', value: loanDocsPending, icon: Upload, tone: 'amber' },
          { title: 'Sanctioned / Closed', value: loanBankSub + loanDisbursed, icon: Check, tone: 'green' },
          { title: 'Loan Apps', value: kpis.loanApplicationsCount ?? loanLeads.length, icon: BarChart3, tone: 'purple' },
        ],
        chartTitle: 'Home Loan Stages',
        chartSubtitle: 'KYC collection to bank submission & disbursement',
        chartData: [
          { name: 'Initial', value: loanInitial, color: '#0b63f3' },
          { name: 'KYC Docs', value: loanDocsPending, color: '#f59e0b' },
          { name: 'Bank Sent', value: loanBankSub, color: '#8b5cf6' },
          { name: 'Disbursed', value: loanDisbursed, color: '#10b981' },
        ],
        queueTitle: 'Loan KYC & Bank Queue',
        queueSubtitle: 'Home loan files awaiting KYC upload or bank push',
        queuePill: `${loanLeads.length} Loans`,
        emptyQueueText: 'No home loan applications in queue.',
        queueItems: loanLeads.slice(0, 5).map((l) => ({
          id: `ln-${l.id}`,
          title: `${l.name} (${l.leadCode})`,
          subtitle: `${l.societyName || l.source} • ${l.phone || ''}`,
          badge: l.status,
          actionType: l.status !== 'Closed' ? 'loanModal' : undefined,
          actionLabel: l.status !== 'Closed' ? 'KYC Docs' : undefined,
          raw: l,
        })),
      };
    }

    case 'accounts': {
      return {
        heroStats: [
          { label: 'Pending', value: formatINR(kpis.commissionPending || 0) },
          { label: 'Paid', value: formatINR(kpis.commissionPaid || 0) },
          { label: 'Payouts', value: payouts.length },
        ],
        kpiCards: [
          { title: 'Pending Commissions', value: formatINR(kpis.commissionPending || 0), icon: HandCoins, tone: 'amber' },
          { title: 'Paid Commissions', value: formatINR(kpis.commissionPaid || 0), icon: Wallet, tone: 'green' },
          { title: 'Total Payouts', value: payouts.length, icon: IndianRupee, tone: 'blue' },
          { title: 'Deal Revenue', value: formatINR(kpis.totalRevenue || 0), icon: BarChart3, tone: 'purple' },
        ],
        chartTitle: 'Commission Settlement Breakdown',
        chartSubtitle: 'Pending vs approved vs paid amounts (₹)',
        valueFormatter: formatINR,
        yTickFormatter: (v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`),
        chartData: [
          { name: 'Pending', value: pendingCommSum, color: '#f59e0b' },
          { name: 'Approved', value: approvedCommSum, color: '#0b63f3' },
          { name: 'Paid Out', value: paidCommSum, color: '#10b981' },
        ],
        queueTitle: 'Commission Approval & UPI Queue',
        queueSubtitle: 'Approve partner earnings or release UPI payouts',
        queuePill: `${commissions.length} Records`,
        emptyQueueText: 'No commission entries pending action.',
        queueItems: commissions.slice(0, 5).map((c) => ({
          id: `ac-${c.id}`,
          title: `${c.partnerName} — ${formatINR(c.amount)}`,
          subtitle: `${c.dealName} • ${c.dealType || 'Deal'}`,
          badge: c.status,
          actionType:
            c.status === 'Pending'
              ? 'approveCommission'
              : c.status === 'Approved'
                ? 'payCommission'
                : undefined,
          actionLabel:
            c.status === 'Pending'
              ? 'Approve'
              : c.status === 'Approved'
                ? 'Pay UPI'
                : undefined,
          raw: c,
        })),
      };
    }

    case 'operations':
    default: {
      const queueMix = [
        ...pendingPartners.slice(0, 3).map((p) => ({
          id: `op-p-${p.id}`,
          title: `${p.name} (${p.partnerCode})`,
          subtitle: `Watchman • ${p.societyName || 'Society'} • ${p.verificationScore}/100 pts`,
          badge: p.status,
          actionType: 'approvePartner',
          actionLabel: 'Approve',
          raw: p,
        })),
        ...leads.slice(0, 5 - Math.min(3, pendingPartners.length)).map((l) => ({
          id: `op-l-${l.id}`,
          title: `${l.name} (${l.leadCode})`,
          subtitle: `${l.leadType} • ${l.societyName || l.source}`,
          badge: l.status,
        })),
      ];
      return {
        heroStats: [
          { label: 'Partners', value: activePartners.length },
          { label: 'Pending', value: pendingPartners.length },
          { label: 'Leads', value: leads.length },
        ],
        kpiCards: [
          { title: 'Active Partners', value: kpis.activePartners ?? activePartners.length, icon: Handshake, tone: 'green' },
          { title: 'Pending Verifications', value: kpis.pendingPartners ?? pendingPartners.length, icon: UserPlus, tone: 'amber' },
          { title: 'Total Leads', value: kpis.totalLeads ?? leads.length, icon: Users, tone: 'blue' },
          { title: 'Commission Pending', value: formatINR(kpis.commissionPending || 0), icon: Wallet, tone: 'purple' },
        ],
        chartTitle: 'Operations & Lead Distribution',
        chartSubtitle: 'Property vs Loan pipeline & partner status',
        chartData: [
          { name: 'Property', value: propertyLeads.length, color: '#0b63f3' },
          { name: 'Loan', value: loanLeads.length, color: '#8b5cf6' },
          { name: 'Active Partners', value: activePartners.length, color: '#10b981' },
          { name: 'Pending Verif', value: pendingPartners.length, color: '#f59e0b' },
        ],
        queueTitle: 'Operations Approval & Lead Queue',
        queueSubtitle: 'Pending partner verifications & recent leads',
        queuePill: `${pendingPartners.length} Pending`,
        emptyQueueText: 'No pending verifications or leads right now.',
        queueItems: queueMix,
      };
    }
  }
}

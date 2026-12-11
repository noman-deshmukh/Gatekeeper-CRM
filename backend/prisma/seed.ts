import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('gatekeeper123', 10);

  // 1. Seed Users across all BRD Roles
  const usersData = [
    {
      name: 'Noman Deshmukh',
      email: 'noman@gatekeeper.crm',
      phone: '+91 98200 10001',
      role: 'SUPER_ADMIN',
      department: 'Executive',
      assignedArea: 'All Mumbai',
      language: 'en',
      status: 'Active',
      avatarClass: 'avatar-sky',
    },
    {
      name: 'Ayesha Khan',
      email: 'ayesha@gatekeeper.crm',
      phone: '+91 98200 10002',
      role: 'OPERATIONS_MANAGER',
      department: 'Operations',
      assignedArea: 'Mira-Bhayandar',
      language: 'en',
      status: 'Active',
      avatarClass: 'avatar-mint',
    },
    {
      name: 'Rohit Sharma',
      email: 'rohit@gatekeeper.crm',
      phone: '+91 98200 10003',
      role: 'MARKETING_MANAGER',
      department: 'Field Marketing',
      assignedArea: 'Western Suburbs',
      language: 'hi',
      status: 'Active',
      avatarClass: 'avatar-violet',
    },
    {
      name: 'Vikram Joshi',
      email: 'vikram@gatekeeper.crm',
      phone: '+91 98200 10004',
      role: 'MARKETING_EXECUTIVE',
      department: 'Field Marketing',
      assignedArea: 'Mira Road East',
      language: 'mr',
      status: 'Active',
      avatarClass: 'avatar-amber',
    },
    {
      name: 'Priya Verma',
      email: 'priya@gatekeeper.crm',
      phone: '+91 98200 10005',
      role: 'TELECALLER',
      department: 'Telecalling',
      assignedArea: 'Mira Road East',
      language: 'hi',
      status: 'Active',
      avatarClass: 'avatar-purple',
    },
    {
      name: 'Imran Siddiqui',
      email: 'imran@gatekeeper.crm',
      phone: '+91 98200 10006',
      role: 'PROPERTY_EXECUTIVE',
      department: 'Property Sales',
      assignedArea: 'Dahisar East',
      language: 'en',
      status: 'Active',
      avatarClass: 'avatar-emerald',
    },
    {
      name: 'Kabir Shaikh',
      email: 'kabir@gatekeeper.crm',
      phone: '+91 98200 10007',
      role: 'LOAN_EXECUTIVE',
      department: 'Home Loans',
      assignedArea: 'All Mumbai',
      language: 'hi',
      status: 'Active',
      avatarClass: 'avatar-sky',
    },
    {
      name: 'Sara Ahmed',
      email: 'sara@gatekeeper.crm',
      phone: '+91 98200 10008',
      role: 'ACCOUNTS',
      department: 'Finance & Payouts',
      assignedArea: 'Head Office',
      language: 'en',
      status: 'Active',
      avatarClass: 'avatar-emerald',
    },
  ];

  const usersByEmail: Record<string, any> = {};
  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, department: u.department, assignedArea: u.assignedArea },
      create: { ...u, passwordHash, lastActiveAt: new Date() },
    });
    usersByEmail[u.email] = user;
  }

  // 2. Seed Area Master & Society Database
  const areaRecords = [
    { city: 'Mumbai', areaName: 'Mira Road East', pincode: '401107' },
    { city: 'Mumbai', areaName: 'Dahisar East', pincode: '400068' },
    { city: 'Mumbai', areaName: 'Borivali West', pincode: '400092' },
    { city: 'Mumbai', areaName: 'Thane West', pincode: '400601' },
  ];

  const areas: Record<string, any> = {};
  for (const a of areaRecords) {
    const rec = await prisma.areaMaster.upsert({
      where: { city_areaName: { city: a.city, areaName: a.areaName } },
      update: { pincode: a.pincode },
      create: a,
    });
    areas[a.areaName] = rec;
  }

  const existingSocieties = await prisma.society.count();
  let societies = await prisma.society.findMany();
  if (existingSocieties === 0) {
    const societySeeds = [
      {
        name: 'Lodha Aqua',
        city: 'Mumbai',
        areaName: 'Dahisar East',
        buildingName: 'Aqua Tower 1',
        wing: 'B-Wing',
        totalFlats: 240,
        areaId: areas['Dahisar East']?.id,
      },
      {
        name: 'RNA Courtyard',
        city: 'Mumbai',
        areaName: 'Mira Road East',
        buildingName: 'Courtyard A',
        wing: 'A-Wing',
        totalFlats: 180,
        areaId: areas['Mira Road East']?.id,
      },
      {
        name: 'Srishti Complex',
        city: 'Mumbai',
        areaName: 'Mira Road East',
        buildingName: 'Sector 3',
        wing: 'C-Wing',
        totalFlats: 310,
        areaId: areas['Mira Road East']?.id,
      },
      {
        name: 'Hiranandani Meadows',
        city: 'Mumbai',
        areaName: 'Thane West',
        buildingName: 'Meadows Orchid',
        wing: 'D-Wing',
        totalFlats: 260,
        areaId: areas['Thane West']?.id,
      },
    ];
    for (const s of societySeeds) {
      await prisma.society.create({ data: s });
    }
    societies = await prisma.society.findMany();
  }

  // 3. Seed Watchman Partners
  const partnerSeeds = [
    {
      partnerCode: 'GP-1891',
      name: 'Ramesh Yadav',
      email: 'ramesh.gp@gatekeeper.crm',
      phone: '+91 98765 11001',
      company: 'Lodha Aqua Security',
      societyId: societies[0]?.id,
      societyName: 'Lodha Aqua (Dahisar East)',
      buildingWing: 'Tower 1 / B-Wing',
      experienceYears: 6,
      language: 'hi',
      mobileOtpVerified: true,
      whatsappVerified: true,
      securityIdUploaded: true,
      selfieUploaded: true,
      societyVerified: true,
      experienceVerified: false,
      verificationScore: 90,
      tier: 'Platinum',
      status: 'Active',
      totalCommission: 27000,
      avatarClass: 'avatar-sky',
      registeredByUserId: usersByEmail['vikram@gatekeeper.crm']?.id,
    },
    {
      partnerCode: 'GP-1896',
      name: 'Dinesh Pawar',
      email: 'dinesh.gp@gatekeeper.crm',
      phone: '+91 98765 11002',
      company: 'RNA Courtyard Security',
      societyId: societies[1]?.id,
      societyName: 'RNA Courtyard (Mira Road East)',
      buildingWing: 'A-Wing',
      experienceYears: 4,
      language: 'mr',
      mobileOtpVerified: true,
      whatsappVerified: true,
      securityIdUploaded: true,
      selfieUploaded: true,
      societyVerified: false,
      experienceVerified: true,
      verificationScore: 80,
      tier: 'Gold',
      status: 'Active',
      totalCommission: 18000,
      avatarClass: 'avatar-mint',
      registeredByUserId: usersByEmail['vikram@gatekeeper.crm']?.id,
    },
    {
      partnerCode: 'GP-1902',
      name: 'Kamlesh Gupta',
      email: 'kamlesh.gp@gatekeeper.crm',
      phone: '+91 98765 11003',
      company: 'Srishti Complex Gate 2',
      societyId: societies[2]?.id,
      societyName: 'Srishti Complex (Mira Road East)',
      buildingWing: 'Sector 3 / C-Wing',
      experienceYears: 2,
      language: 'hi',
      mobileOtpVerified: true,
      whatsappVerified: true,
      securityIdUploaded: true,
      selfieUploaded: false,
      societyVerified: false,
      experienceVerified: false,
      verificationScore: 50,
      tier: 'Silver',
      status: 'Pending',
      totalCommission: 0,
      avatarClass: 'avatar-amber',
      registeredByUserId: usersByEmail['vikram@gatekeeper.crm']?.id,
    },
  ];

  const seededPartners: any[] = [];
  for (const p of partnerSeeds) {
    const partner = await prisma.partner.upsert({
      where: { partnerCode: p.partnerCode },
      update: {},
      create: p,
    });
    seededPartners.push(partner);
  }

  // 4. Seed Leads + Activities + Site Visits + Loan Apps
  const leadSeeds = [
    {
      leadCode: 'GNL-P-10001',
      leadType: 'Property',
      name: 'Ali Khan',
      email: 'ali@gmail.com',
      phone: '+91 98765 43210',
      company: 'Tech Solutions',
      source: 'WhatsApp',
      status: 'New',
      propertyType: 'Residential',
      requirement: 'Sell',
      budgetOrRent: '1.25 Cr',
      societyId: societies[0]?.id,
      societyName: 'Lodha Aqua',
      flatWing: 'B-1204',
      notes: '3BHK flat owner looking to sell within 60 days',
      partnerId: seededPartners[0]?.id,
      assignedTelecallerId: usersByEmail['priya@gatekeeper.crm']?.id,
      assignedExecutiveId: usersByEmail['imran@gatekeeper.crm']?.id,
      avatarClass: 'avatar-sky',
    },
    {
      leadCode: 'GNL-P-10002',
      leadType: 'Property',
      name: 'Sara Ahmed',
      email: 'sara.buyer@gmail.com',
      phone: '+91 91234 56789',
      company: 'Digital Media',
      source: 'Referral',
      status: 'Visit Scheduled',
      propertyType: 'Residential',
      requirement: 'Rent',
      budgetOrRent: '38,000 / mo',
      societyId: societies[1]?.id,
      societyName: 'RNA Courtyard',
      flatWing: 'A-402',
      notes: 'Tenant vacating next month',
      partnerId: seededPartners[1]?.id,
      assignedTelecallerId: usersByEmail['priya@gatekeeper.crm']?.id,
      assignedExecutiveId: usersByEmail['imran@gatekeeper.crm']?.id,
      avatarClass: 'avatar-mint',
    },
    {
      leadCode: 'GNL-L-10003',
      leadType: 'Loan',
      name: 'Noman Raza',
      email: 'noman.raza@gmail.com',
      phone: '+91 99887 76655',
      company: 'Growth Hub',
      source: 'WhatsApp',
      status: 'Qualified',
      loanType: 'Home Loan',
      loanAmount: 6500000,
      societyId: societies[2]?.id,
      societyName: 'Srishti Complex',
      flatWing: 'C-803',
      notes: 'Requires Home Loan sanction for resale purchase',
      partnerId: seededPartners[0]?.id,
      assignedTelecallerId: usersByEmail['priya@gatekeeper.crm']?.id,
      assignedExecutiveId: usersByEmail['kabir@gatekeeper.crm']?.id,
      avatarClass: 'avatar-violet',
    },
    {
      leadCode: 'GNL-P-10004',
      leadType: 'Property',
      name: 'Ahmed Raza',
      email: 'ahmed@gmail.com',
      phone: '+91 90123 45678',
      company: 'Business Pro',
      source: 'WhatsApp',
      status: 'Closed',
      propertyType: 'Commercial',
      requirement: 'Sell',
      budgetOrRent: '95,00,000',
      societyId: societies[0]?.id,
      societyName: 'Lodha Aqua',
      flatWing: 'Shop-14',
      notes: 'Deal closed and registered',
      partnerId: seededPartners[0]?.id,
      assignedTelecallerId: usersByEmail['priya@gatekeeper.crm']?.id,
      assignedExecutiveId: usersByEmail['imran@gatekeeper.crm']?.id,
      avatarClass: 'avatar-emerald',
    },
  ];

  const seededLeads: any[] = [];
  for (const l of leadSeeds) {
    const existing = await prisma.lead.findUnique({ where: { leadCode: l.leadCode } });
    if (!existing) {
      const created = await prisma.lead.create({ data: l });
      await prisma.leadActivity.create({
        data: {
          leadId: created.id,
          actorName: 'System',
          action: 'Lead Created',
          toStatus: created.status,
          notes: `Lead ${created.leadCode} created via ${created.source}`,
        },
      });
      seededLeads.push(created);
    } else {
      seededLeads.push(existing);
    }
  }

  if ((await prisma.siteVisit.count()) === 0 && seededLeads[1]) {
    await prisma.siteVisit.create({
      data: {
        leadId: seededLeads[1].id,
        executiveId: usersByEmail['imran@gatekeeper.crm']?.id,
        scheduledAt: new Date(Date.now() + 86400000),
        status: 'Scheduled',
        photosCount: 4,
        feedback: 'Client prefers evening visit after 5 PM',
      },
    });
  }

  if ((await prisma.loanApplication.count()) === 0 && seededLeads[2]) {
    await prisma.loanApplication.create({
      data: {
        leadId: seededLeads[2].id,
        executiveId: usersByEmail['kabir@gatekeeper.crm']?.id,
        bankName: 'HDFC Bank',
        loanType: 'Home Loan',
        amountRequested: 6500000,
        idProofStatus: 'Verified',
        addressProofStatus: 'Verified',
        incomeProofStatus: 'Pending',
        propertyDocsStatus: 'Submitted',
        stage: 'Documents Pending',
      },
    });
  }

  // 5. Seed Commissions & Payouts
  if ((await prisma.commission.count()) === 0) {
    const payout = await prisma.payout.create({
      data: {
        payoutCode: 'PAY-2026-001',
        partnerId: seededPartners[0]?.id,
        partnerName: 'Ramesh Yadav',
        amount: 27000,
        mode: 'UPI',
        transactionRef: 'UPI6349182741',
        status: 'Paid',
        paidAt: new Date(),
      },
    });

    await prisma.commission.createMany({
      data: [
        {
          leadId: seededLeads[3]?.id,
          partnerId: seededPartners[0]?.id,
          partnerName: 'Ramesh Yadav',
          dealName: 'Lodha Aqua Shop-14 Sale',
          dealType: 'Property Sale',
          dealValue: 9500000,
          ratePercent: 1,
          amount: 95000,
          status: 'Pending',
          avatarClass: 'avatar-sky',
        },
        {
          partnerId: seededPartners[0]?.id,
          partnerName: 'Ramesh Yadav',
          dealName: 'Apex 2BHK Resale',
          dealType: 'Property Sale',
          dealValue: 2700000,
          ratePercent: 1,
          amount: 27000,
          status: 'Paid',
          payoutId: payout.id,
          avatarClass: 'avatar-sky',
        },
        {
          partnerId: seededPartners[1]?.id,
          partnerName: 'Dinesh Pawar',
          dealName: 'RNA Courtyard Rental',
          dealType: 'Property Rental',
          dealValue: 36000,
          ratePercent: 50,
          amount: 18000,
          status: 'Approved',
          avatarClass: 'avatar-mint',
        },
      ],
    });
  }

  // 6. Seed Default WhatsApp Bot Flows (BRD Appendix B)
  if ((await prisma.botFlow.count()) === 0) {
    await prisma.botFlow.create({
      data: {
        name: 'Watchman Partner Registration Flow',
        flowType: 'Registration',
        status: 'Published',
        version: 1,
        nodesJson: JSON.stringify([
          { id: 'Q001', text: 'Welcome to Gatekeeper Network! Please select your language', type: 'Dropdown', required: true },
          { id: 'Q002', text: 'What is your full name?', type: 'Text', required: true },
          { id: 'Q003', text: 'Please share your mobile number', type: 'Phone', required: true },
          { id: 'Q004', text: 'Please verify your mobile with OTP', type: 'OTP', required: true },
          { id: 'Q005', text: 'Select your society from the list', type: 'Dropdown', required: true },
          { id: 'Q006', text: 'Select your building', type: 'Dropdown', required: true },
          { id: 'Q007', text: 'Please upload your Security ID', type: 'File Upload', required: true },
          { id: 'Q008', text: 'Please upload a selfie', type: 'File Upload', required: true },
          { id: 'Q009', text: 'How many years of experience do you have?', type: 'Number', required: false },
          { id: 'Q010', text: 'Thank you! Your registration is complete.', type: 'Message', required: false },
        ]),
        templatesJson: JSON.stringify({
          en: 'Welcome to Gatekeeper Network!',
          hi: 'गेटकीपर नेटवर्क में आपका स्वागत है!',
          mr: 'गेटकीपर नेटवर्कमध्ये आपले स्वागत आहे!',
        }),
        updatedBy: 'Noman Deshmukh',
      },
    });
  }

  // 7. Seed Default Settings (Commission Slabs + Languages)
  await prisma.workspaceSetting.upsert({
    where: { key: 'crm_config' },
    update: {},
    create: {
      key: 'crm_config',
      valueJson: JSON.stringify({
        supportedLanguages: ['en', 'hi', 'mr', 'gu', 'ta', 'te', 'kn', 'ml', 'bn', 'or', 'pa'],
        commissionSlabs: {
          propertySaleWatchmanPct: 1,
          propertySaleMarketingExecPct: 0.5,
          propertyRentalWatchmanPct: 50,
          propertyRentalMarketingExecPct: 25,
          homeLoanWatchmanPct: 0.5,
          homeLoanMarketingExecPct: 0.25,
        },
        autoDuplicateCheck: true,
        autoRoundRobinAssignment: true,
      }),
    },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

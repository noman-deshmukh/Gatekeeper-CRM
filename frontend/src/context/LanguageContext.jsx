import React, { createContext, useContext, useEffect, useState } from 'react';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml', label: 'മലയാളം (Malayalam)' },
  { code: 'bn', label: 'বাংলা (Bengali)' },
  { code: 'or', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)' },
];

const DICTIONARY = {
  en: {
    welcomeBack: 'Welcome Back!',
    signInSub: 'Sign in to your account',
    loginBtn: 'Login',
    rememberMe: 'Remember Me',
    forgotPassword: 'Forgot Password?',
    dashboard: 'Dashboard',
    leads: 'Leads',
    partners: 'Partners',
    commissions: 'Commissions',
    reports: 'Reports',
    users: 'Users',
    botBuilder: 'Bot Builder',
    settings: 'Settings',
    logout: 'Logout',
    totalLeads: 'Total Leads',
    totalPartners: 'Total Partners',
    totalCommissions: 'Total Commissions',
    conversionRate: 'Conversion Rate',
    addNewLead: '+ Add New Lead',
    addNewPartner: '+ Add New Partner',
    searchPlaceholder: 'Search leads, partners...',
  },
  hi: {
    welcomeBack: 'वापसी पर स्वागत है!',
    signInSub: 'अपने खाते में साइन इन करें',
    loginBtn: 'लॉगिन करें',
    rememberMe: 'मुझे याद रखें',
    forgotPassword: 'पासवर्ड भूल गए?',
    dashboard: 'डैशबोर्ड',
    leads: 'लीड्स',
    partners: 'पार्टनर्स',
    commissions: 'कमीशन',
    reports: 'रिपोर्ट्स',
    users: 'यूज़र्स',
    botBuilder: 'बॉट बिल्डर',
    settings: 'सेटिंग्स',
    logout: 'लॉगआउट',
    totalLeads: 'कुल लीड्स',
    totalPartners: 'कुल पार्टनर्स',
    totalCommissions: 'कुल कमीशन',
    conversionRate: 'कन्वर्ज़न दर',
    addNewLead: '+ नई लीड जोड़ें',
    addNewPartner: '+ नया पार्टनर जोड़ें',
    searchPlaceholder: 'लीड्स, पार्टनर्स खोजें...',
  },
  mr: {
    welcomeBack: 'पुन्हा स्वागत आहे!',
    signInSub: 'तुमच्या खात्यात साइन इन करा',
    loginBtn: 'लॉगिन करा',
    rememberMe: 'मला लक्षात ठेवा',
    forgotPassword: 'पासवर्ड विसरलात?',
    dashboard: 'डॅशबोर्ड',
    leads: 'लीड्स',
    partners: 'पार्टनर्स',
    commissions: 'कमिशन',
    reports: 'रिपोर्ट्स',
    users: 'वापरकर्ते',
    settings: 'सेटिंग्ज',
    logout: 'लॉगआउट',
    totalLeads: 'एकूण लीड्स',
    totalPartners: 'एकूण पार्टनर्स',
    totalCommissions: 'एकूण कमिशन',
    conversionRate: 'रूपांतरण दर',
    addNewLead: '+ नवीन लीड जोडा',
    addNewPartner: '+ नवीन पार्टनर जोडा',
    searchPlaceholder: 'लीड्स, पार्टनर्स शोधा...',
  },
  gu: {
    welcomeBack: 'ફરીથી સ્વાગત છે!',
    signInSub: 'તમારા એકાઉન્ટમાં સાઇન ઇન કરો',
    loginBtn: 'લોગિન',
    dashboard: 'ડેશબોર્ડ',
    leads: 'લીડ્સ',
    partners: 'પાર્ટનર્સ',
    commissions: 'કમિશન',
    reports: 'રિપોર્ટ્સ',
    users: 'યુઝર્સ',
    settings: 'સેટિંગ્સ',
    logout: 'લોગઆઉટ',
    totalLeads: 'કુલ લીડ્સ',
    totalPartners: 'કુલ પાર્ટનર્સ',
    totalCommissions: 'કુલ કમિશન',
    conversionRate: 'કન્વર્ઝન દર',
  },
  ta: {
    welcomeBack: 'மீண்டும் வருக!',
    signInSub: 'உங்கள் கணக்கில் உள்நுழையவும்',
    loginBtn: 'உள்நுழைக',
    dashboard: 'டாஷ்போர்டு',
    leads: 'லீட்ஸ்',
    partners: 'பார்ட்னர்கள்',
    commissions: 'கமிஷன்',
    reports: 'அறிக்கைகள்',
    users: 'பயனர்கள்',
    settings: 'அமைப்புகள்',
    logout: 'வெளியேறு',
    totalLeads: 'மொத்த லீட்ஸ்',
    totalPartners: 'மொத்த பார்ட்னர்கள்',
  },
  te: {
    welcomeBack: 'తిరిగి స్వాగతం!',
    signInSub: 'మీ ఖాతాలో సైన్ ఇన్ చేయండి',
    loginBtn: 'లాగిన్',
    dashboard: 'డాష్‌బోర్డ్',
    leads: 'లీడ్స్',
    partners: 'పార్ట్‌నర్స్',
    commissions: 'కమీషన్లు',
    reports: 'నివేదికలు',
    users: 'వినియోగదారులు',
    settings: 'సెట్టింగ్‌లు',
    logout: 'లాగ్ అవుట్',
    totalLeads: 'మొత్తం లీడ్స్',
    totalPartners: 'మొత్తం పార్ట్‌నర్స్',
  },
  kn: {
    welcomeBack: 'ಮತ್ತೆ ಸ್ವಾಗತ!',
    signInSub: 'ನಿಮ್ಮ ಖಾತೆಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ',
    loginBtn: 'ಲಾಗಿನ್',
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    leads: 'ಲೀಡ್ಸ್',
    partners: 'ಪಾಲುದಾರರು',
    commissions: 'ಕಮಿಷನ್',
    reports: 'ವರದಿಗಳು',
    users: 'ಬಳಕೆದಾರರು',
    settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    logout: 'ಲಾಗ್ ಔಟ್',
    totalLeads: 'ಒಟ್ಟು ಲೀಡ್ಸ್',
  },
  ml: {
    welcomeBack: 'വീണ്ടും സ്വാഗതം!',
    signInSub: 'നിങ്ങളുടെ അക്കൗണ്ടിൽ സൈൻ ഇൻ ചെയ്യുക',
    loginBtn: 'ലോഗിൻ',
    dashboard: 'ഡാഷ്ബോർഡ്',
    leads: 'ലീഡുകൾ',
    partners: 'പങ്കാളികൾ',
    commissions: 'കമ്മീഷൻ',
    reports: 'റിപ്പോർട്ടുകൾ',
    users: 'ഉപയോക്താക്കൾ',
    settings: 'ക്രമീകരണങ്ങൾ',
    logout: 'ലോഗൗട്ട്',
    totalLeads: 'ആകെ ലीडുകൾ',
  },
  bn: {
    welcomeBack: 'আবার স্বাগতম!',
    signInSub: 'আপনার অ্যাকাউন্টে সাইন ইন করুন',
    loginBtn: 'লগইন',
    dashboard: 'ড্যাশবোর্ড',
    leads: 'লিডস',
    partners: 'পার্টনার',
    commissions: 'কমিশন',
    reports: 'রিপোর্ট',
    users: 'ব্যবহারকারী',
    settings: 'সেটিংস',
    logout: 'লগআউট',
    totalLeads: 'মোট লিডস',
  },
  or: {
    welcomeBack: 'ପୁନଃ ସ୍ୱାଗତ!',
    signInSub: 'ଆପଣଙ୍କ ଆକାଉଣ୍ଟରେ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ',
    loginBtn: 'ଲଗଇନ୍',
    dashboard: 'ଡ୍ୟାଶବୋର୍ଡ',
    leads: 'ଲିଡ୍ସ',
    partners: 'ପାର୍ଟନର',
    commissions: 'କମିଶନ',
    reports: 'ରିପୋର୍ଟ',
    users: 'ବ୍ୟବହାରକାରୀ',
    settings: 'ସେଟିଂସ୍',
    logout: 'ଲଗଆଉଟ୍',
  },
  pa: {
    welcomeBack: 'ਜੀ ਆਇਆਂ ਨੂੰ!',
    signInSub: 'ਆਪਣੇ ਖਾਤੇ ਵਿੱਚ ਸਾਈਨ ਇਨ ਕਰੋ',
    loginBtn: 'ਲਾਗਇਨ',
    dashboard: 'ਡੈਸ਼ਬੋਰਡ',
    leads: 'ਲੀਡਜ਼',
    partners: 'ਪਾਰਟਨਰ',
    commissions: 'ਕਮਿਸ਼ਨ',
    reports: 'ਰਿਪੋਰਟਾਂ',
    users: 'ਯੂਜ਼ਰ',
    settings: 'ਸੈਟਿੰਗਾਂ',
    logout: 'ਲਾਗਆਉਟ',
    totalLeads: 'ਕੁੱਲ ਲੀਡਜ਼',
  },
};

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(
    () => localStorage.getItem('gatekeeper_language') || 'en',
  );

  function setLanguage(code) {
    const valid = SUPPORTED_LANGUAGES.some((l) => l.code === code) ? code : 'en';
    setLanguageState(valid);
    localStorage.setItem('gatekeeper_language', valid);
    document.documentElement.lang = valid;
  }

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function t(key) {
    return DICTIONARY[language]?.[key] || DICTIONARY.en[key] || key;
  }

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t, languages: SUPPORTED_LANGUAGES }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}

import React from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Paper,
  Chip,
  Divider,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import GavelIcon from '@mui/icons-material/Gavel';
import PrivacyTipIcon from '@mui/icons-material/PrivacyTip';
import InfoIcon from '@mui/icons-material/Info';
import ContactMailIcon from '@mui/icons-material/ContactMail';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import EmailIcon from '@mui/icons-material/Email';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import { appConfig } from '../config/appConfig';
import { useLanguage } from '../utils/i18n';
import { InAppModalShell, getModalWrappers } from './common/InAppModalShell';

const LEGAL_SECTIONS = {
  privacy: {
    id: 'privacy',
    labelHi: 'गोपनीयता नीति',
    labelCg: 'गोपनीयता नीति',
    titleHi: 'गोपनीयता नीति (Privacy Policy)',
    titleCg: 'गोपनीयता नीति (Privacy Policy)',
    subtitleHi: 'किसान मितान • डेटा सुरक्षा व विज्ञापन नीति',
    subtitleCg: 'किसान मितान • डेटा सुरक्षा अउ विज्ञापन नीति',
    icon: PrivacyTipIcon,
    blocks: [
      {
        headingHi: '1. व्यक्तिगत जानकारी एवं डिवाइस स्टोरेज',
        headingCg: '1. व्यक्तिगत जानकारी अउ मोबाइल स्टोरेज',
        bodyHi: 'किसान मितान बिना किसी कागज़ात या खसरा/बी-1 दस्तावेज के काम करता है। आपके फसल कैलकुलेटर, चुने गए जिले व खेत माप का डेटा मुख्य रूप से आपके अपने डिवाइस (ब्राउज़र स्टोरेज) में सुरक्षित रहता है।',
        bodyCg: 'किसान मितान बिना कोनो कागजात या खसरा/बी-1 के काम करथे। तुंहर फसल कैलकुलेटर, जिला अउ खेत नाप के जानकारी तुंहर अपन मोबाइल म सुरक्षित रहिथे।',
      },
      {
        headingHi: '2. कैमरा, लोकेशन (GPS) एवं माइक्रोफ़ोन अनुमति',
        headingCg: '2. कैमरा, लोकेशन (GPS) अउ माइक अनुमति',
        bodyHi: 'कैमरा केवल फसल रोग की फोटो जांचने, GPS केवल स्थानीय मौसम व खेत सीमा नापने, तथा माइक्रोफ़ोन केवल बोलकर कृषि प्रश्न पूछने हेतु उपयोग किया जाता है। इन्हें आपकी अनुमति के बिना कभी चालू नहीं किया जाता।',
        bodyCg: 'कैमरा केवल फसल रोग के फोटो देखे, GPS केवल मौसम अउ खेत नापे, अउ माइक केवल बोलके सवाल पूछे बर उपयोग होथे। तुंहर बिना अनुमति के कभू चालू नई होवय।',
      },
      {
        headingHi: '3. कुकीज़ और Google AdSense विज्ञापन',
        headingCg: '3. कुकीज़ अउ विज्ञापन नीति',
        bodyHi: 'इस वेबसाइट पर Google AdSense जैसे तृतीय-पक्ष विज्ञापन भागीदार कुकीज़ (जैसे DART कुकी) का उपयोग कर सकते हैं ताकि आपकी रुचि व पिछली विज़िट के आधार पर प्रासंगिक विज्ञापन दिखाए जा सकें। उपयोगकर्ता Google विज्ञापन सेटिंग्स (https://adssettings.google.com/) पर जाकर व्यक्तिगत विज्ञापनों को बंद कर सकते हैं।',
        bodyCg: 'वेबसाइट म Google AdSense जैसे विज्ञापन सेवा कुकीज़ के उपयोग कर सकत हे ताकि सही अउ उपयोगी जानकारी दिखाय जा सके। उपयोगकर्ता Google Ad Settings म जाके एला बंद भी कर सकथव।',
      },
      {
        headingHi: '4. डेटा सुरक्षा एवं संपर्क',
        headingCg: '4. डेटा सुरक्षा अउ संपर्क',
        bodyHi: `हम किसान का कोई भी संवेदनशील डेटा किसी तीसरे पक्ष को नहीं बेचते। किसी भी गोपनीयता संबंधी प्रश्न या डेटा हटाने के अनुरोध हेतु ${appConfig.supportEmail} पर संपर्क करें।`,
        bodyCg: `हमन किसान मन के कोनो भी जानकारी काकरो ल नई बेंचन। कोनो भी सवाल बर ${appConfig.supportEmail} म ईमेल कर सकथव।`,
      },
    ],
  },
  terms: {
    id: 'terms',
    labelHi: 'नियम व शर्तें',
    labelCg: 'नियम अउ शर्त',
    titleHi: 'नियम एवं शर्तें (Terms of Use)',
    titleCg: 'नियम अउ शर्त (Terms of Use)',
    subtitleHi: 'किसान मितान सेवा उपयोग की शर्तें',
    subtitleCg: 'किसान मितान सेवा उपयोग के नियम',
    icon: GavelIcon,
    blocks: [
      {
        headingHi: '1. सेवा का उद्देश्य',
        headingCg: '1. सेवा के उद्देश्य',
        bodyHi: 'किसान मितान एक निःशुल्क डिजिटल कृषि सहायता मंच है जो किसानों को मौसम, खाद गणना, फसल रोग मार्गदर्शन, मंडी भाव तथा सरकारी योजनाओं की जानकारी सरल भाषा में उपलब्ध कराता है।',
        bodyCg: 'किसान मितान एक मुफ्त कृषि सहायता मंच हे जऊन किसान संगी मन ला मौसम, खाद हिसाब, फसल रोग सलाह, मंडी भाव अउ सरकारी योजना के जानकारी सरल बोली म देथे।',
      },
      {
        headingHi: '2. उचित उपयोग',
        headingCg: '2. सही उपयोग',
        bodyHi: 'किसान चौपाल व मंडी व्यापार मंच पर केवल वास्तविक, सम्मानजनक और कृषि संबंधी जानकारी ही साझा करें। भ्रामक, अवैध या स्पैम सामग्री को बिना पूर्व सूचना हटाया जा सकता है।',
        bodyCg: 'किसान चौपाल अउ मंडी मंच म सिरिफ सही अउ खेती ले जुड़े जानकारी ही साझा करव। गलत या स्पैम जानकारी हटाए जा सकथे।',
      },
      {
        headingHi: '3. बदलाव का अधिकार',
        headingCg: '3. बदलाव के अधिकार',
        bodyHi: 'किसान कल्याण व तकनीकी सुधार हेतु ऐप की सुविधाओं और इन शर्तों में समय-समय पर अद्यतन किया जा सकता है।',
        bodyCg: 'किसान हित अउ सुधार बर समय-समय म ऐप अउ नियम मन म बदलाव हो सकथे।',
      },
    ],
  },
  disclaimer: {
    id: 'disclaimer',
    labelHi: 'अस्वीकरण',
    labelCg: 'अस्वीकरण',
    titleHi: 'महत्वपूर्ण अस्वीकरण (Disclaimer)',
    titleCg: 'जरूरी अस्वीकरण (Disclaimer)',
    subtitleHi: 'स्वतंत्र मंच व कृषि सलाह स्पष्टीकरण',
    subtitleCg: 'स्वतंत्र मंच अउ खेती सलाह जानकारी',
    icon: WarningAmberIcon,
    blocks: [
      {
        headingHi: '1. स्वतंत्र मंच (गैर-सरकारी स्पष्टीकरण)',
        headingCg: '1. स्वतंत्र मंच (सरकारी पोर्टल नोहय)',
        bodyHi: 'किसान मितान (Init65 Technologies द्वारा संचालित) एक स्वतंत्र किसान सहायता मंच है। यह किसी भी राज्य या केंद्र सरकार का आधिकारिक सरकारी पोर्टल या विभाग नहीं है। सरकारी योजनाओं व टोकन संबंधी आधिकारिक पोर्टल लिंक केवल किसानों की सुविधा हेतु दिए गए हैं।',
        bodyCg: 'किसान मितान (Init65 Technologies) एक स्वतंत्र किसान सहायता मंच हे। ये कोनो सरकारी विभाग या आधिकारिक सरकारी वेबसाइट नोहय। सरकारी योजना मन के लिंक सिरिफ किसान के सुविधा बर दिए गे हे।',
      },
      {
        headingHi: '2. कृषि व कीटनाशक सलाह',
        headingCg: '2. खेती अउ दवाई सलाह',
        bodyHi: 'ऐप में दी गई खाद मात्रा, रोग निदान व मंडी भाव मार्गदर्शन सूचनात्मक हैं। किसी भी रासायनिक कीटनाशक या भारी निवेश से पहले अपने नजदीकी कृषि विज्ञान केंद्र (KVK), कृषि विस्तार अधिकारी (RAEO) या टोल-फ्री किसान कॉल सेंटर (1800-180-1551) से पुष्टि अवश्य करें।',
        bodyCg: 'ऐप म दिए गे खाद, दवाई अउ भाव के जानकारी मार्गदर्शन बर हे। कोनो भी तेज दवाई छिड़के ले पहिली अपन तीर के कृषि अधिकारी या किसान कॉल सेंटर (1800-180-1551) ले सलाह जरूर लेवव।',
      },
    ],
  },
  about: {
    id: 'about',
    labelHi: 'हमारे बारे में',
    labelCg: 'हमर बारे म',
    titleHi: 'हमारे बारे में (About Kisan Mitan)',
    titleCg: 'हमर बारे म (किसान मितान)',
    subtitleHi: 'छत्तीसगढ़ • फसल से लेकर बिक्री तक सम्पूर्ण समाधान',
    subtitleCg: 'छत्तीसगढ़ • फसल ले लेके बिक्री तक संगवारी',
    icon: InfoIcon,
    blocks: [
      {
        headingHi: 'हमारा मिशन',
        headingCg: 'हमर लक्ष्य',
        bodyHi: 'किसान मितान को विशेष रूप से छत्तीसगढ़ एवं भारतीय किसानों के लिए बनाया गया है ताकि कम नेटवर्क वाले ग्रामीण क्षेत्रों में भी हर किसान अपनी भाषा (छत्तीसगढ़ी व हिंदी) में खेती से जुड़ी सटीक जानकारी प्राप्त कर सके।',
        bodyCg: 'किसान मितान ला खासतौर म छत्तीसगढ़ के किसान भाई-बहिनी मन बर बनाए गे हे ताकि गांव-देहात म भी अपन बोली म खेती, खाद, मंडी भाव अउ योजना के सही जानकारी मिल सके।',
      },
      {
        headingHi: 'प्रमुख सेवाएं',
        headingCg: 'मुख्य सुविधा मन',
        bodyHi: 'इसमें एआई फसल डॉक्टर, खाद व धान ₹3,100 कैलकुलेटर, लाइव मंडी भाव, खेत मेड़ GPS नाप, स्मार्ट मोटर व मिट्टी जांच हब, तथा किसान चौपाल जैसी सेवाएं शामिल हैं।',
        bodyCg: 'एमा फसल डॉक्टर, खाद अउ धान ₹3,100 हिसाब, मंडी भाव, खेत मेड़ GPS नाप, स्मार्ट मोटर कंट्रोलर अउ किसान चौपाल जइसन सबो सुविधा सामिल हे।',
      },
    ],
  },
  contact: {
    id: 'contact',
    labelHi: 'संपर्क करें',
    labelCg: 'संपर्क करव',
    titleHi: 'संपर्क करें (Contact & Support)',
    titleCg: 'संपर्क करव (सहायता केंद्र)',
    subtitleHi: 'तकनीकी सहायता, सुझाव एवं शिकायत निवारण',
    subtitleCg: 'ऐप सहायता, सुझाव अउ शिकायत निवारण',
    icon: ContactMailIcon,
    blocks: [
      {
        headingHi: '1. किसान मितान ऐप सहायता (Init65 Technologies)',
        headingCg: '1. किसान मितान ऐप सहायता',
        bodyHi: `ऐप से जुड़ी किसी भी तकनीकी समस्या, डेटा सुधार, विज्ञापन या साझेदारी सुझाव के लिए हमें ${appConfig.supportEmail} पर ईमेल करें। हमारी टीम 24 कार्य-घंटों के भीतर उत्तर देती है।`,
        bodyCg: `ऐप म कोनो तकनीकी दिक्कत, सुधार या सुझाव बर ${appConfig.supportEmail} म ईमेल करव। हमर टीम 24 घंटा म जवाब देथे।`,
      },
      {
        headingHi: '2. सरकारी कृषि सलाह हेल्पलाइन',
        headingCg: '2. सरकारी खेती सलाह हेल्पलाइन',
        bodyHi: `फसल रोग, कीट प्रबंधन व खेती परामर्श के लिए भारत सरकार के टोल-फ्री किसान कॉल सेंटर ${appConfig.helpline.label} पर सुबह 6:00 से रात 10:00 बजे तक संपर्क करें।`,
        bodyCg: `फसल, कीरा-मकोड़ा अउ खेती सलाह बर किसान कॉल सेंटर ${appConfig.helpline.label} म बिहनिया 6 ले रात 10 बजे तक बात कर सकथव।`,
      },
    ],
  },
};

export const LegalInfoPage = ({
  page = 'privacy',
  onNavigate = () => {},
  onClose = () => {},
}) => {
  const { isChhattisgarhi } = useLanguage();
  const activeSection = LEGAL_SECTIONS[page] || LEGAL_SECTIONS.privacy;
  const IconComp = activeSection.icon;
  const { HeaderWrap, ContentWrap, ActionsWrap } = getModalWrappers(true);

  return (
    <InAppModalShell
      inline
      open
      onClose={onClose}
      maxWidth="md"
      inlineSx={{ bgcolor: '#f8fafc' }}
    >
      <HeaderWrap
        sx={{
          bgcolor: '#1b5e20',
          color: '#fff',
          py: 1.8,
          px: 2.2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
          <IconComp sx={{ color: '#ffeb3b', fontSize: 26 }} />
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2, color: '#fff', fontSize: '1.05rem' }}>
              {isChhattisgarhi ? activeSection.titleCg : activeSection.titleHi}
            </Typography>
            <Typography variant="caption" sx={{ color: '#c8e6c9', fontSize: '0.74rem' }}>
              {isChhattisgarhi ? activeSection.subtitleCg : activeSection.subtitleHi}
            </Typography>
          </Box>
        </Box>
        <IconButton size="small" onClick={onClose} sx={{ color: '#fff' }} aria-label="close">
          <CloseIcon fontSize="small" />
        </IconButton>
      </HeaderWrap>

      <ContentWrap sx={{ p: { xs: 1.5, sm: 2.5 }, bgcolor: '#f8fafc' }}>
        {/* Quick Legal Navigation Pills */}
        <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap', mb: 2 }}>
          {Object.values(LEGAL_SECTIONS).map((sec) => {
            const selected = sec.id === activeSection.id;
            return (
              <Chip
                key={sec.id}
                label={isChhattisgarhi ? sec.labelCg : sec.labelHi}
                clickable
                onClick={() => onNavigate(sec.id)}
                size="small"
                sx={{
                  fontWeight: selected ? 800 : 600,
                  bgcolor: selected ? '#1b5e20' : '#ffffff',
                  color: selected ? '#ffffff' : '#334155',
                  border: '1px solid',
                  borderColor: selected ? '#1b5e20' : '#cbd5e1',
                  '&:hover': { bgcolor: selected ? '#144a19' : '#f1f5f9' },
                }}
              />
            );
          })}
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {activeSection.blocks.map((block, idx) => (
            <Paper
              key={idx}
              elevation={0}
              sx={{ p: 2, borderRadius: 2.5, bgcolor: '#ffffff', border: '1px solid #e2e8f0' }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1b5e20', mb: 0.6, fontSize: '0.92rem' }}>
                {isChhattisgarhi ? block.headingCg : block.headingHi}
              </Typography>
              <Typography variant="body2" sx={{ color: '#334155', fontSize: '0.84rem', lineHeight: 1.65 }}>
                {isChhattisgarhi ? block.bodyCg : block.bodyHi}
              </Typography>
            </Paper>
          ))}
        </Box>

        {activeSection.id === 'contact' && (
          <Box sx={{ display: 'flex', gap: 1.2, flexWrap: 'wrap', mt: 2 }}>
            <Button
              variant="contained"
              size="small"
              component="a"
              href={`mailto:${appConfig.supportEmail}`}
              startIcon={<EmailIcon />}
              sx={{ bgcolor: '#1b5e20', fontWeight: 700, borderRadius: 2 }}
            >
              {appConfig.supportEmail}
            </Button>
            <Button
              variant="outlined"
              size="small"
              component="a"
              href={`tel:${appConfig.helpline.phone}`}
              startIcon={<PhoneInTalkIcon />}
              sx={{ color: '#1b5e20', borderColor: '#86efac', fontWeight: 700, borderRadius: 2 }}
            >
              {appConfig.helpline.label}
            </Button>
          </Box>
        )}

        <Divider sx={{ my: 2 }} />
        <Typography variant="caption" sx={{ color: '#64748b', display: 'block', fontSize: '0.74rem' }}>
          {isChhattisgarhi
            ? `अंतिम अद्यतन: नवम्बर 2026 • ${appConfig.appName} (Init65 Technologies)`
            : `अंतिम अद्यतन: नवम्बर 2026 • ${appConfig.appName} (Init65 Technologies)`}
        </Typography>
      </ContentWrap>

      <ActionsWrap sx={{ p: 1.8, bgcolor: '#f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.72rem' }}>
          {appConfig.supportEmail}
        </Typography>
        <Button
          onClick={onClose}
          variant="contained"
          size="small"
          sx={{ bgcolor: '#1b5e20', fontWeight: 800, borderRadius: 2, px: 2.5 }}
        >
          {isChhattisgarhi ? 'होम म जावव' : 'होम पर जाएं'}
        </Button>
      </ActionsWrap>
    </InAppModalShell>
  );
};

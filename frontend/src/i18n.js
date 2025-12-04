import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import uz from './locales/uz.json';
import kk from './locales/kk.json';
import ka from './locales/ka.json';
import uk from './locales/uk.json';
import zh from './locales/zh.json';

// Define resources mapping
const resources = {
  en: { translation: en },
  uz: { translation: uz },
  kk: { translation: kk },
  ka: { translation: ka },
  uk: { translation: uk },
  zh: { translation: zh }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en', // default language, will be overridden by AppContext logic
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false // react already safes from xss
    }
  });

export default i18n;







export const REGION_PRICING = {
  UZB: {
    code: 'UZB',
    name: 'Uzbekistan',
    currency: 'UZS',
    locale: 'uz-UZ',
    flag: '🇺🇿',
    vatRate: 0.15,
    priceMultiplier: 12500, // Base price * 12500 = UZS price (Synced with backend)
    discounts: [
      { threshold: 125000, rate: 0.03 }, // 10 USD * 12500
      { threshold: 1250000, rate: 0.15 } // Fallback examples
    ],
    venues: [
      "SteakKhana Tashkent City, 1 Ukchi Street",
      "SteakKhana Chilanzar, 14 Bunyodkor Ave",
      "SteakKhana Yunusabad, 12 Amir Temur Ave",
      "SteakKhana Mirzo Ulugbek, 5 Mustaqillik Ave",
      "SteakKhana Sergeli, 21 Yangi Sergeli Road",
      "SteakKhana Shaikhontohur, 45 Navoi Street",
      "SteakKhana Yakkasaroy, 8 Shota Rustaveli",
      "SteakKhana Uchtepa, 2 Farhad Street",
      "SteakKhana Yashnobod, 15 Parkent Street",
      "SteakKhana Bektemir, 9 Suvsoz Street"
    ]
  },
  KAZ: {
    code: 'KAZ',
    name: 'Kazakhstan',
    currency: 'KZT',
    locale: 'kk-KZ',
    flag: '🇰🇿',
    vatRate: 0.20,
    priceMultiplier: 450, // Base price * 450 = KZT price
    discounts: [
      { threshold: 12000, rate: 0.15 },
      { threshold: 6000, rate: 0.10 },
      { threshold: 3000, rate: 0.07 },
      { threshold: 1500, rate: 0.05 },
      { threshold: 500, rate: 0.03 }
    ],
    venues: [
      "SteakKhana Astana, 10 Dostyk Street",
      "SteakKhana Almaty, 55 Abay Avenue",
      "SteakKhana Shymkent, 12 Tauke Khan Ave",
      "SteakKhana Karaganda, 8 Bukhar-Zhyrau Ave",
      "SteakKhana Aktobe, 44 Abulkhair Khan Ave",
      "SteakKhana Taraz, 21 Tole Bi Street",
      "SteakKhana Pavlodar, 15 Satpayev Street",
      "SteakKhana Oskemen, 9 Kababanbay Batyr",
      "SteakKhana Semey, 5 Shakarim Ave",
      "SteakKhana Atyrau, 3 Azattyk Ave"
    ]
  },
  GEO: {
    code: 'GEO',
    name: 'Georgia',
    currency: 'GEL',
    locale: 'ka-GE',
    flag: '🇬🇪',
    vatRate: 0.12,
    priceMultiplier: 2.7, // Base price * 2.7 = GEL price
    discounts: [
      { threshold: 480, rate: 0.15 },
      { threshold: 240, rate: 0.10 },
      { threshold: 120, rate: 0.07 },
      { threshold: 60, rate: 0.05 },
      { threshold: 20, rate: 0.03 }
    ],
    venues: [
      "SteakKhana Tbilisi, 12 Rustaveli Ave",
      "SteakKhana Batumi, 5 Ninoshvili Street",
      "SteakKhana Kutaisi, 3 Agmashenebeli Sq",
      "SteakKhana Rustavi, 15 Kostava Street",
      "SteakKhana Gori, 8 Stalin Ave",
      "SteakKhana Zugdidi, 2 Rustaveli Street",
      "SteakKhana Poti, 9 Kostava Street",
      "SteakKhana Sokhumi, 10 Peace Ave",
      "SteakKhana Telavi, 4 Erekle II Street",
      "SteakKhana Mtskheta, 1 Arsukidze Street"
    ]
  },
  UKR: {
    code: 'UKR',
    name: 'Ukraine',
    currency: 'UAH',
    locale: 'uk-UA',
    flag: '🇺🇦',
    vatRate: 0.08,
    priceMultiplier: 37, // Base price * 37 = UAH price (Synced with backend)
    discounts: [
      { threshold: 3700, rate: 0.10 } // 100 USD * 37
    ],
    venues: [
      "SteakKhana Kyiv, 22 Khreschatyk St",
      "SteakKhana Kharkiv, 10 Sumska St",
      "SteakKhana Odesa, 5 Derybasivska St",
      "SteakKhana Dnipro, 1 Yavornytsky Ave",
      "SteakKhana Lviv, 3 Svobody Ave",
      "SteakKhana Zaporizhzhia, 8 Sobornyi Ave",
      "SteakKhana Kryvyi Rih, 2 Poshtovyi Ave",
      "SteakKhana Mykolaiv, 9 Soborna St",
      "SteakKhana Mariupol, 4 Myru Ave",
      "SteakKhana Vinnytsia, 7 Soborna St"
    ]
  },
  CHN: {
    code: 'CHN',
    name: 'China',
    currency: 'CNY',
    locale: 'zh-CN',
    flag: '🇨🇳',
    vatRate: 0.18,
    priceMultiplier: 7.2, // Base price * 7.2 = CNY price
    discounts: [
      { threshold: 720, rate: 0.15 },
      { threshold: 360, rate: 0.10 },
      { threshold: 180, rate: 0.07 },
      { threshold: 90, rate: 0.05 },
      { threshold: 30, rate: 0.03 }
    ],
    venues: [
      "SteakKhana Beijing, 1 Wangfujing St",
      "SteakKhana Shanghai, 20 Nanjing Rd",
      "SteakKhana Guangzhou, 10 Beijing Rd",
      "SteakKhana Shenzhen, 5 Shennan Blvd",
      "SteakKhana Chengdu, 8 Chunxi Rd",
      "SteakKhana Hangzhou, 3 West Lake Ave",
      "SteakKhana Wuhan, 2 Jianghan Rd",
      "SteakKhana Xi'an, 1 East St",
      "SteakKhana Nanjing, 4 Zhongshan Rd",
      "SteakKhana Tianjin, 6 Binjiang Rd"
    ]
  },
  USA: {
    code: 'USA',
    name: 'United States',
    currency: 'USD',
    locale: 'en-US',
    flag: '🇺🇸',
    vatRate: 0.10,
    priceMultiplier: 1, // Base price * 1 = USD price
    discounts: [
      { threshold: 100, rate: 0.03 },
      { threshold: 500, rate: 0.05 },
      { threshold: 700, rate: 0.07 },
      { threshold: 1000, rate: 0.10 },
      { threshold: 5000, rate: 0.15 }
    ],
    venues: [
      "SteakKhana New York, 55 5th Avenue",
      "SteakKhana Los Angeles, 12 Sunset Blvd",
      "SteakKhana Chicago, 10 Michigan Ave",
      "SteakKhana Houston, 8 Westheimer Rd",
      "SteakKhana Phoenix, 3 Camelback Rd",
      "SteakKhana Philadelphia, 4 Market St",
      "SteakKhana San Antonio, 2 River Walk",
      "SteakKhana San Diego, 1 Broadway",
      "SteakKhana Dallas, 6 Main St",
      "SteakKhana San Jose, 9 Santa Clara St"
    ]
  }
};

export const DEFAULT_REGION = 'UZB';

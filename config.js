/* ЕДИНСТВЕННЫЙ ФАЙЛ НАСТРОЕК САЙТА
   Меняй только то, что стоит в кавычках. Запятые, скобки и кавычки не трогай.
   Как добавить новый эдит, написано в файле ИНСТРУКЦИЯ.md */
window.SITE = {

  /* Подпись рядом с логотипом: en английский, ru русский */
  role: { en: 'Gacha & Anime Motion Editor', ru: 'Моушн-эдитор по гаче и аниме' },

  /* Какой эдит открывается первым: его номер на киноплёнке */
  first: 4,

  /* ССЫЛКИ. Порядок и номера на сайте такие же, как здесь.
     Чтобы спрятать ссылку, допиши в её строку show: false */
  links: [
    { icon: 'discord',   title: 'Discord',     note: 'StayLate',  url: 'https://discord.gg/staylate' },
    { icon: 'tiktok',    title: 'TikTok',      note: '@dwsy.ae',  url: 'https://www.tiktok.com/@dwsy.ae' },
    { icon: 'telegram',  title: 'Telegram',    note: { en: 'Channel', ru: 'Канал' }, url: 'https://t.me/dwsyn' },
    { icon: 'instagram', title: 'Instagram',   note: '@dwsy.ae',  url: 'https://www.instagram.com/dwsy.ae/' },
    { icon: 'boosty',    title: 'Boosty',      note: { en: 'Support me', ru: 'Поддержать' }, url: 'https://boosty.to/dywess' },
    { icon: 'steam',     title: 'Steam',       note: '', url: 'https://steamcommunity.com/profiles/76561199551051144/' },
    { icon: 'spotify',   title: 'Spotify',     note: '', url: 'https://open.spotify.com/playlist/1ma4ybvNHJD1ze11QepRpy' },
    { icon: 'message',   title: 'Telegram DM', note: { en: 'Message me', ru: 'Написать мне' }, url: 'https://t.me/dywess' },
    { icon: 'email',     title: { en: 'Email', ru: 'Почта' }, note: { en: 'Tap to copy', ru: 'Скопировать' }, copy: 'dywessedits@gmail.com' },
  ],

  /* НИЖНЯЯ СЕКЦИЯ BEHIND THE EDITS
     Подпись с аватаркой и оборудование. Чтобы убрать секцию целиком, поменяй show: true на show: false */
  behind: {
    show: true,
    title: 'Behind the edits',
    avatar: 'assets/avatar.webp',
    name: 'DYWESS',
    lines: [
      { en: 'Motion Designer · Gacha & Anime Editor', ru: 'Моушн-дизайнер · Эдитор по гаче и аниме' },
      { en: 'Tashkent, Uzbekistan', ru: 'Ташкент, Узбекистан' },
      'After Effects / Photoshop',
    ],
    /* Каждая строка: значок, название, мелкая подпись под ним (можно оставить пустой).
       Значки: cpu gpu board ram cooler power monitor mouse keyboard headset mic gamepad drive case fan hub screen cable */
    gear: [
      { title: { en: 'System', ru: 'Система' }, items: [
        ['cpu', 'AMD Ryzen 9 9950X3D', ''],
        ['gpu', 'MSI RTX 5070 Ti 16G Gaming Trio OC', 'Frieren Edition'],
        ['board', 'Gigabyte B850 AORUS ELITE WIFI7 ICE', ''],
        ['ram', 'V-COLOR Manta XSKY', '2×16GB DDR5-6000 CL30'],
        ['cooler', 'TRYX Panorama SE 360', ''],
        ['power', 'AORUS AE1000PM ICE', '1000W'],
      ] },
      { title: { en: 'Displays', ru: 'Мониторы' }, items: [
        ['monitor', 'Gigabyte MO34WQC2', '34" OLED · 3440×1440 · 240Hz'],
        ['monitor', '34" UWQHD VA', '180Hz'],
        ['monitor', 'Redmi 27" IPS', '165Hz'],
      ] },
      { title: { en: 'Peripherals', ru: 'Периферия' }, items: [
        ['mouse', 'Logitech G Pro X Superlight 2', ''],
        ['keyboard', 'GravaStar K1', ''],
        ['headset', 'SteelSeries Arctis Nova Pro', ''],
        ['mic', 'FIFINE AM8', ''],
        ['gamepad', 'Flydigi Apex 5', ''],
      ] },
      { title: { en: 'Storage', ru: 'Накопители' }, items: [
        ['drive', 'Samsung 990 Pro', '1TB'],
        ['drive', 'WD SN7100', '2TB'],
        ['drive', 'Lexar', '500GB'],
      ] },
      { title: { en: 'Build', ru: 'Сборка' }, items: [
        ['case', 'Lian Li O11 Vision Compact White', ''],
        ['fan', '8× Lian Li TL FLEX / TL LCD FLEX', ''],
        ['hub', 'L-Wireless Controller', ''],
        ['screen', 'Lian Li 8.8" Internal Display', ''],
        ['cable', 'Strimer Wireless 24-pin', ''],
        ['cable', 'Strimer Wireless 16-8', '12V-2x6'],
      ] },
    ],
  },

  /* ЭДИТЫ. Порядок на киноплёнке такой же, как здесь, номера ставятся сами. Их может быть сколько угодно.

     Обязательно:
       name     имя персонажа
       video    видео, MP4 H.264
       poster   обложка
     Не менять после публикации:
       id          постоянный номер эдита: по нему считаются лайки и статистика
       slug        короткое имя в прямой ссылке, например dywess.com/?edit=hutao
                   Если этих строк нет, сайт возьмёт имя файла видео
     По желанию (если строки нет или в кавычках пусто, сайт обойдётся без неё):
       game        название игры
       videoPhone  видео полегче для телефона
       videoLite   самое лёгкое, для медленного интернета
       mini        маленькая обложка для киноплёнки
       collage     до трёх картинок: фоторамка, полоска, кружок
       eyes        где глаза на второй картинке коллажа: 0 это верх, 1 это низ
       color       цвет эдита
       size        ширина и высота видео, если оно не квадратное
       views, likes, saves   цифры из TikTok, например '2.8M'. Пусто значит не показывать
       tiktok      ссылка на этот эдит в TikTok */
  works: [
    {
      id: 'yao-guang-1', slug: 'yaoguang-1',
      name: 'Yao Guang I', game: 'Honkai: Star Rail',
      video: 'works/yao-guang-1.mp4', videoPhone: 'works/yao-guang-1-phone.mp4', videoLite: 'works/yao-guang-1-lite.mp4',
      poster: 'works/yao-guang-1.webp', mini: 'works/yao-guang-1-mini.webp',
      collage: ['works/yao-guang-1-1.webp', 'works/yao-guang-1-2.webp', 'works/yao-guang-1-3.webp'], eyes: 0.36,
      color: '#e0a884',
      views: '2.8M', likes: '397K', saves: '96K', tiktok: '',
    },
    {
      id: 'yao-guang-2', slug: 'yaoguang-2',
      name: 'Yao Guang II', game: 'Honkai: Star Rail',
      video: 'works/yao-guang-2.mp4', videoPhone: 'works/yao-guang-2-phone.mp4', videoLite: 'works/yao-guang-2-lite.mp4',
      poster: 'works/yao-guang-2.webp', mini: 'works/yao-guang-2-mini.webp',
      collage: ['works/yao-guang-2-1.webp', 'works/yao-guang-2-2.webp', 'works/yao-guang-2-3.webp'], eyes: 0.47,
      color: '#86d5d6',
      views: '2.7M', likes: '362K', saves: '77K', tiktok: '',
    },
    {
      id: 'yao-guang-3', slug: 'yaoguang-3',
      name: 'Yao Guang III', game: 'Honkai: Star Rail',
      video: 'works/yao-guang-3.mp4', videoPhone: 'works/yao-guang-3-phone.mp4', videoLite: 'works/yao-guang-3-lite.mp4',
      poster: 'works/yao-guang-3.webp', mini: 'works/yao-guang-3-mini.webp',
      collage: ['works/yao-guang-3-1.webp', 'works/yao-guang-3-2.webp', 'works/yao-guang-3-3.webp'], eyes: 0.42,
      color: '#929cf5',
      views: '1.3M', likes: '267K', saves: '74K', tiktok: '',
    },
    {
      id: 'hu-tao', slug: 'hutao',
      name: 'Hu Tao', game: 'Genshin Impact',
      video: 'works/hu-tao.mp4', videoPhone: 'works/hu-tao-phone.mp4', videoLite: 'works/hu-tao-lite.mp4',
      poster: 'works/hu-tao.webp', mini: 'works/hu-tao-mini.webp',
      collage: ['works/hu-tao-1.webp', 'works/hu-tao-2.webp', 'works/hu-tao-3.webp'], eyes: 0.3,
      color: '#d9736c',
      views: '', likes: '', saves: '', tiktok: '',
    },
    {
      id: 'vivian', slug: 'vivian',
      name: 'Vivian', game: 'Zenless Zone Zero',
      video: 'works/vivian.mp4', videoPhone: 'works/vivian-phone.mp4', videoLite: 'works/vivian-lite.mp4',
      poster: 'works/vivian.webp', mini: 'works/vivian-mini.webp',
      collage: ['works/vivian-1.webp', 'works/vivian-2.webp', 'works/vivian-3.webp'], eyes: 0.36,
      color: '#b7a2ea',
      views: '', likes: '', saves: '', tiktok: '',
    },
    {
      id: 'chisa', slug: 'chisa',
      name: 'Chisa', game: 'Wuthering Waves',
      video: 'works/chisa.mp4', videoPhone: 'works/chisa-phone.mp4', videoLite: 'works/chisa-lite.mp4',
      poster: 'works/chisa.webp', mini: 'works/chisa-mini.webp',
      collage: ['works/chisa-1.webp', 'works/chisa-2.webp', 'works/chisa-3.webp'], eyes: 0.38,
      color: '#e0475b',
      views: '', likes: '', saves: '', tiktok: '',
    },
    {
      id: 'cartethyia', slug: 'cartethyia',
      name: 'Cartethyia', game: 'Wuthering Waves',
      video: 'works/cartethyia.mp4', videoPhone: 'works/cartethyia-phone.mp4', videoLite: 'works/cartethyia-lite.mp4',
      poster: 'works/cartethyia.webp', mini: 'works/cartethyia-mini.webp',
      collage: ['works/cartethyia-1.webp', 'works/cartethyia-2.webp', 'works/cartethyia-3.webp'], eyes: 0.5,
      color: '#9dbcf0', size: [720, 888],
      views: '', likes: '', saves: '', tiktok: '',
    },
    {
      id: 'silver-wolf', slug: 'silver-wolf',
      name: 'Silver Wolf', game: 'Honkai: Star Rail',
      video: 'works/silver-wolf.mp4', videoPhone: 'works/silver-wolf-phone.mp4', videoLite: 'works/silver-wolf-lite.mp4',
      poster: 'works/silver-wolf.webp', mini: 'works/silver-wolf-mini.webp',
      collage: ['works/silver-wolf-1.webp', 'works/silver-wolf-2.webp', 'works/silver-wolf-3.webp'], eyes: 0.33,
      color: '#8fb0f7', size: [1080, 1600],
      views: '', likes: '', saves: '', tiktok: '',
    },
    {
      id: 'furina', slug: 'furina',
      name: 'Furina', game: 'Genshin Impact',
      video: 'works/furina.mp4', videoPhone: 'works/furina-phone.mp4', videoLite: 'works/furina-lite.mp4',
      poster: 'works/furina.webp', mini: 'works/furina-mini.webp',
      collage: ['works/furina-1.webp', 'works/furina-2.webp', 'works/furina-3.webp'], eyes: 0.36,
      color: '#6fb8f2', size: [720, 960],
      views: '', likes: '', saves: '', tiktok: '',
    },
    {
      id: 'carlotta', slug: 'carlotta',
      name: 'Carlotta', game: 'Wuthering Waves',
      video: 'works/carlotta.mp4', videoPhone: 'works/carlotta-phone.mp4', videoLite: 'works/carlotta-lite.mp4',
      poster: 'works/carlotta.webp', mini: 'works/carlotta-mini.webp',
      collage: ['works/carlotta-1.webp', 'works/carlotta-2.webp', 'works/carlotta-3.webp'], eyes: 0.31,
      color: '#d9689a',
      views: '', likes: '', saves: '', tiktok: '',
    },
    {
      id: 'dahlia', slug: 'dahlia',
      name: 'Dahlia', game: 'Honkai: Star Rail',
      video: 'works/dahlia.mp4', videoPhone: 'works/dahlia-phone.mp4', videoLite: 'works/dahlia-lite.mp4',
      poster: 'works/dahlia.webp', mini: 'works/dahlia-mini.webp',
      collage: ['works/dahlia-1.webp', 'works/dahlia-2.webp', 'works/dahlia-3.webp'], eyes: 0.46,
      color: '#8f86f5',
      views: '', likes: '', saves: '', tiktok: '',
    },
    {
      id: 'perlica', slug: 'perlica',
      name: 'Perlica', game: 'Arknights: Endfield',
      video: 'works/perlica.mp4', videoPhone: 'works/perlica-phone.mp4', videoLite: 'works/perlica-lite.mp4',
      poster: 'works/perlica.webp', mini: 'works/perlica-mini.webp',
      collage: ['works/perlica-1.webp', 'works/perlica-2.webp', 'works/perlica-3.webp'], eyes: 0.42,
      color: '#dcae45',
      views: '', likes: '', saves: '', tiktok: '',
    },
  ],
};

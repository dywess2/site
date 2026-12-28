/* ВСЕ ССЫЛКИ САЙТА ЛЕЖАТ ЗДЕСЬ

   Чтобы поменять ссылку, вставь адрес между кавычками после url.
   Кавычки и запятые не удаляй. Пустой url: '' значит «скоро».

   url     адрес, например 'https://discord.gg/xxxxx'
   title   название на английском, titleRu на русском (если пусто, берётся title)
   note    маленькая подпись, noteRu по-русски
   icon    discord, tiktok, telegram, instagram, boosty, steam, spotify или link
   charm   подвеска: moon, star, planet, triangle, heart, crown, cube, rings
   show    true показывать, false спрятать

   Порядок на сайте такой же, как в этом файле. Первая ссылка главная:
   она висит в центре и стоит на большой белой кнопке.
   На цепочках помещаются 8 ссылок, остальные появятся списком ниже. */

const LINKS = [
  {
    title: 'StayLate', titleRu: '',
    url: 'https://discord.gg/staylate',
    note: 'Join the Discord', noteRu: 'Залетай в Discord',
    icon: 'discord', charm: 'moon', show: true,
  },
  {
    title: 'TikTok', titleRu: '',
    url: 'https://www.tiktok.com/@dwsy.ae',
    note: '@dwsy.ae', noteRu: '@dwsy.ae',
    icon: 'tiktok', charm: 'star', show: true,
  },
  {
    title: 'Instagram', titleRu: '',
    url: 'https://www.instagram.com/dwsy.ae/',
    note: '@dwsy.ae', noteRu: '@dwsy.ae',
    icon: 'instagram', charm: 'planet', show: true,
  },
  {
    title: 'Telegram', titleRu: '',
    url: 'https://t.me/dwsyn',
    note: 'my channel', noteRu: 'мой канал',
    icon: 'telegram', charm: 'triangle', show: true,
  },
  {
    title: 'DM me', titleRu: 'Личка',
    url: 'https://t.me/dywess',
    note: 'in Telegram', noteRu: 'в Telegram',
    icon: 'telegram', charm: 'heart', show: true,
  },
  {
    title: 'Boosty', titleRu: '',
    url: 'https://boosty.to/dywess',
    note: 'support me', noteRu: 'поддержи',
    icon: 'boosty', charm: 'crown', show: true,
  },
  {
    title: 'Steam', titleRu: '',
    url: 'https://steamcommunity.com/profiles/76561199551051144/',
    note: 'play with me', noteRu: 'поиграем',
    icon: 'steam', charm: 'cube', show: true,
  },
  {
    title: 'Spotify', titleRu: '',
    url: 'https://open.spotify.com/playlist/1ma4ybvNHJD1ze11QepRpy',
    note: 'my playlist', noteRu: 'плейлист',
    icon: 'spotify', charm: 'rings', show: true,
  },
];

/* Кнопка «Портфолио»: пока url пустой, на ней написано «скоро». */
const PORTFOLIO = { url: '', show: true };

// KOROLD 1910 Public Domain; exact seven verses verified against official HTML.
const verses = {
  "야고보서 1:19": {
    "text": "내 사랑하는 형제들아 너희가 알거니와 사람마다 듣기는 속히 하고 말하기는 더디 하며 성내기도 더디하라",
    "sourceUrl": "https://ebible.org/kor/JAS01.htm"
  },
  "골로새서 3:23": {
    "text": "무슨 일을 하든지 마음을 다하여 주께 하듯 하고 사람에게 하듯 하지 말라",
    "sourceUrl": "https://ebible.org/kor/COL03.htm"
  },
  "빌립보서 2:4": {
    "text": "각각 자기 일을 돌아볼 뿐더러 또한 각각 다른 사람들의 일을 돌아보아 나의 기쁨을 충만케 하라",
    "sourceUrl": "https://ebible.org/kor/PHP02.htm"
  },
  "마태복음 6:34": {
    "text": "그러므로 내일 일을 위하여 염려하지 말라 내일 일은 내일 염려할 것이요 한 날 괴로움은 그 날에 족하니라",
    "sourceUrl": "https://ebible.org/kor/MAT06.htm"
  },
  "시편 121:1": {
    "text": "(성전으로 올라가는 노래) 내가 산을 향하여 눈을 들리라 나의 도움이 어디서 올꼬",
    "sourceUrl": "https://ebible.org/kor/PSA121.htm"
  },
  "시편 121:2": {
    "text": "나의 도움이 천지를 지으신 여호와에게서로다",
    "sourceUrl": "https://ebible.org/kor/PSA121.htm"
  },
  "잠언 29:5": {
    "text": "이웃에게 아첨하는 것은 그의 발 앞에 그물을 치는 것이니라",
    "sourceUrl": "https://ebible.org/kor/PRO29.htm"
  }
};
export function originalPassage(reference) {
  const m = String(reference || '').trim().match(/^([가-힣]+)\s*(\d+):(\d+)(?:\s*[-~–]\s*(\d+))?$/);
  if (!m) return null;
  const [, book, chapter, first, last = first] = m;
  const lo = Number(first), hi = Number(last);
  if (lo < 1 || hi < lo || hi - lo > 176) return null;
  const items = [];
  for (let v = lo; v <= hi; v++) {
    const row = verses[book + ' ' + Number(chapter) + ':' + v];
    if (!row) return null;
    items.push({verse:v,text:row.text,sourceUrl:row.sourceUrl});
  }
  return {version:'1910년 한국어 성경',notice:'Public Domain',items,sourceUrl:items[0].sourceUrl};
}

type Store=Pick<Storage,'getItem'|'setItem'>;
export const languages=[['KO','한국어','ko-KR'],['EN','English','en-US'],['JP','日本語','ja-JP'],['CN','中文','zh-CN'],['ES','Español','es-ES'],['DE','Deutsch','de-DE'],['HI','हिन्दी','hi-IN'],['HE','עברית','he-IL']] as const;
export type Language=typeof languages[number][0];
export type ReadingSize='normal'|'large'|'larger';
const langKey='app_lang',sizeKey='b365_reading_size_v1';
const safeGet=(s:Store,k:string)=>{try{return s.getItem(k)}catch{return null}};
export function readLanguage(s:Store):Language{const x=(safeGet(s,langKey)||'KO').toUpperCase();return languages.find(l=>l[0]===x)?.[0]||'KO'}
export function readLocale(s:Store){return languages.find(l=>l[0]===readLanguage(s))?.[2]||'ko-KR'}
export function readSize(s:Store):ReadingSize{const x=safeGet(s,sizeKey);return x==='large'||x==='larger'?x:'normal'}
export function saveLanguage(s:Store,value:string){if(!languages.some(l=>l[0]===value))throw Error('INVALID_LANG');s.setItem(langKey,value)}
export function saveSize(s:Store,value:string){if(!['normal','large','larger'].includes(value))throw Error('INVALID_SIZE');s.setItem(sizeKey,value)}

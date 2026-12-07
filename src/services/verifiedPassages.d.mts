export type OriginalPassage = {version:string;notice:string;items:{chapter?:number;verse:number;text:string;sourceUrl:string}[];sourceUrl:string};
export function originalPassage(reference:string):OriginalPassage|null;
export function loadOriginalPassage(reference:string,fetcher?:typeof fetch):Promise<OriginalPassage|null>;

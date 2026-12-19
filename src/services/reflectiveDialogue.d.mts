export type ReflectionResult = {kind:'safety'} | {kind:'clarify'} | {kind:'topic';topicId:string};
export const reflectionSteps: Record<string,string>;
export function classifyReflection(input: string, previous?: string): ReflectionResult;

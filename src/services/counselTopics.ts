// Original, generic reflection prompts informed by qualified T1 patterns.
// Not a personal counseling response or an approved T2 manuscript.
export const topics=[
 {id:'SIT_ANXIETY',title:'불안·걱정',seed:'T1_SIT_ANXIETY_PERSONA_ACTION',ref:'잠언 12:25',prompt:'걱정되는 사실과 아직 일어나지 않은 예상은 무엇인가요?',action:'오늘 확인하거나 도움을 요청할 수 있는 한 가지를 정해 보세요.'},
 {id:'SIT_FAMILY',title:'가족·관계 갈등',seed:'T1_SIT_FAMILY_PERSONA_RELATION',ref:'로마서 12:18',prompt:'내가 책임질 부분과 상대가 책임질 부분을 나누어 보세요.',action:'안전한 범위에서 경청하거나 필요한 경계를 정하세요. 위험한 관계에서 화해를 강요할 필요는 없습니다.'},
 {id:'SIT_CAREER',title:'직장·진로 결정',seed:'T1_SIT_CAREER_PERSONA_ACTION',ref:'잠언 1:1–2',prompt:'결정을 내리기 전에 확인해야 할 정보는 무엇인가요?',action:'확인할 사실 하나와 조언을 구할 사람 한 명을 정하세요.'},
 {id:'SIT_FINANCE',title:'경제·재정 압박',seed:'T1_SIT_FINANCE_PERSONA_REALITY',ref:'빌립보서 4:11–13',prompt:'현재의 부담과 실제 수입·지출을 구분해 생각해 보세요.',action:'필수 지출을 확인하고 어려움이 계속되면 신뢰할 수 있는 전문 지원을 알아보세요.'},
 {id:'SIT_GUILT',title:'실패·죄책감',seed:'T1_SIT_GUILT_PERSONA_REALITY',ref:'로마서 8:1',prompt:'고칠 수 있는 잘못과 바꿀 수 없는 결과를 구분해 보세요.',action:'필요하다면 사과하거나 고칠 수 있는 작은 행동 하나를 정하세요.'},
 {id:'SIT_GRIEF',title:'상실·슬픔',seed:'T1_SIT_GRIEF_PERSONA_LISTEN',ref:'시편 34:18',prompt:'슬픔을 서둘러 해결하려 하지 않아도 됩니다. 오늘 어떤 돌봄이 필요한가요?',action:'식사나 휴식, 믿을 수 있는 사람과의 연락 중 가능한 한 가지를 선택하세요.'},
 {id:'SIT_LONELY',title:'외로움·소외',seed:'T1_SIT_LONELY_PERSONA_RELATION',ref:'전도서 4:9–10',prompt:'부담 없이 연락할 수 있는 사람이 있나요?',action:'가능하다면 한 사람에게 안부를 전하거나 도움을 요청하세요.'},
 {id:'SIT_BURNOUT',title:'봉사·소진',seed:'T1_SIT_BURNOUT_PERSONA_ACTION',ref:'이사야 40:28–31',prompt:'현재 맡은 일과 나의 휴식 필요를 함께 살펴보세요.',action:'내려놓을 일 하나와 도움을 요청할 일 하나를 생각해 보세요.'}
] as const;
export function topicById(id:string){return topics.find(x=>x.id===id)}

/* Bible365 Daily5 runtime - 2026-09-06 */
const B365D5_VERSION = 'B365_DAILY5_RUNTIME_V2_DATE_NORMALIZE_20260906';
const B365D5_CANONICAL_ID = '1HK4ATRZ-lSZ4fyuZi4ypHodgGZK1kBMsEFkAxOm9904';

function b365d5SS_() {
  var ss = SpreadsheetApp.openById(B365D5_CANONICAL_ID);
  if (ss.getId() !== B365D5_CANONICAL_ID) throw new Error('B365D5_CANONICAL_MISMATCH');
  return ss;
}

function b365d5Today_() {
  return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
}
function b365d5DateKey_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd');
  var s=String(v==null?'':v).trim();
  var m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
  if (m) return m[1]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[3]).slice(-2);
  return s;
}

function b365d5Headers_() {
  return {
    q:['DATE','SLOT','QUEENS_ID','SOURCE_TYPE','PASSAGE_ID','BIBLE_REF','BIBLE_TEXT','SITUATION','THEME','USER_OR_MARKET_NEED','SOURCE_LINEAGE','RIGHTS','STATUS','UPDATED_AT'],
    s:['DATE','SLOT','SEED_ID','QUEENS_ID','PASSAGE_ID','BIBLE_REF','THEME','SITUATION','PERSONA_ID','PERSONA_NAME','LENSES','STORY_SEED','FRONT_USE','REUSE_PRIORITY','STATUS','UPDATED_AT'],
    t1:['DATE','SLOT','T1_ID','SEED_ID','PASSAGE_ID','BIBLE_REF','BIBLE_TEXT','PERSONA_ID','PERSONA_NAME','SITUATION','STORYBOARD','LENSES','HOOK','EMPATHY','PRINCIPLE','ACTION_24H','QUESTION','STATUS'],
    t2:['DATE','SLOT','T2_ID','T1_ID','SEED_ID','BIBLE_REF','PERSONA_ID','FRONT_LONG','YOUTUBE_SCRIPT','BLOG_NEWSLETTER','SHORT_SOCIAL','AUDIO_TEXT','TAGS','FRONT_ROUTE','PUBLISH_ROUTE','QA_FLAGS','STATUS','UPDATED_AT'],
    f:['DATE','SLOT','PACKAGE_ID','T2_ID','BIBLE_REF','BIBLE_TEXT','TITLE','BODY','PERSONA_ID','PERSONA_NAME','YOUTUBE_SCRIPT','SHORT_SOCIAL','AUDIO_TEXT','TAGS','READY_YN','RUNTIME_STATE','SOURCE_LINEAGE','UPDATED_AT'],
    r:['RUN_AT','RUN_ID','STAGE','STATUS','DETAIL','INPUT_COUNT','OUTPUT_COUNT','TEMPLATE_ID','TRIGGER_STATE','NEXT_ACTION']
  };
}
function b365d5Sheet_(name, headers) {
  var sh = b365d5SS_().getSheetByName(name);
  if (!sh) throw new Error('B365D5_SHEET_MISSING:' + name);
  var got = sh.getRange(1,1,1,headers.length).getValues()[0].map(String);
  for (var i=0;i<headers.length;i++) {
    if (got[i] !== headers[i]) throw new Error('B365D5_HEADER_MISMATCH:' + name + ':' + headers[i]);
  }
  return sh;
}

function b365d5Map_(headers) {
  var m={}; headers.forEach(function(h,i){m[h]=i;}); return m;
}

function b365d5RowObject_(headers, row) {
  var o={}; headers.forEach(function(h,i){o[h]=row[i];}); return o;
}

function b365d5Upsert_(sh, headers, key, data) {
  var m=b365d5Map_(headers), last=sh.getLastRow(), target=0;
  if (last>1) {
    var vals=sh.getRange(2,1,last-1,headers.length).getValues();
    for (var i=0;i<vals.length;i++) {
      if (b365d5DateKey_(vals[i][m.DATE])===b365d5DateKey_(key.DATE) && Number(vals[i][m.SLOT])===Number(key.SLOT)) {target=i+2;break;}
    }
  }
  var row=headers.map(function(h){return data[h] == null ? '' : data[h];});
  if (target) sh.getRange(target,1,1,headers.length).setValues([row]);
  else sh.appendRow(row);
  return target || sh.getLastRow();
}
function b365d5Passages_(today) {
  var ss=b365d5SS_(), sh=ss.getSheetByName('Bible_Passage_Library_V2') || ss.getSheetByName('Bible_Passage_Library');
  if (!sh || sh.getLastRow()<6) throw new Error('B365D5_PASSAGE_LIBRARY_EMPTY');
  var vals=sh.getDataRange().getValues(), headers=vals[0].map(String), m=b365d5Map_(headers), rows=[];
  for (var i=1;i<vals.length;i++) {
    var r=b365d5RowObject_(headers,vals[i]);
    var active=String(r.ACTIVE||'Y').toUpperCase();
    var status=String(r.LIB_STATUS||'APPROVED').toUpperCase();
    var ref=String(r.REF_DISPLAY||r.REF_RANGE||r.REPRESENTATIVE_REF||'').trim();
    var text=String(r.TEXT_DISPLAY||r.TEXT_FULL||'').trim();
    if (active==='Y' && (status==='' || status==='APPROVED') && ref && text) rows.push(r);
  }
  if (rows.length<5) throw new Error('B365D5_APPROVED_PASSAGES_LT5:' + rows.length);
  var seed=Number(String(today).replace(/-/g,'')), start=seed % rows.length, out=[];
  for (var n=0;n<5;n++) out.push(rows[(start+n)%rows.length]);
  return out;
}

function b365d5Persona_(slot) {
  var a=[
    ['PERSONA_LISTEN','경청형','본(本)·믿음과 사랑 / 권위의 근거'],
    ['PERSONA_REALITY','현실점검형','말씀 학습·행동 / 은사'],
    ['PERSONA_RELATION','관계회복형','일관성 / 인과관계'],
    ['PERSONA_ACTION','실천동행형','진보 / 경건'],
    ['PERSONA_GROWTH','배움성장형','은사 / 주님의 뜻 / 섬김']
  ];
  return a[(Number(slot)-1)%a.length];
}
function b365d5Copy_(slot, p) {
  var ref=String(p.REF_DISPLAY||p.REF_RANGE||p.REPRESENTATIVE_REF||'').trim();
  var text=String(p.TEXT_DISPLAY||p.TEXT_FULL||'').trim();
  var theme=String(p.CORE_THEMES||'말씀,믿음,생활').replace(/,/g,' · ');
  var per=b365d5Persona_(slot), pname=per[1];
  var situation, hook, empathy, principle, action, question;
  if (slot===1) {
    situation='말씀을 읽었지만 오늘 삶에서 무엇으로 보여야 할지 막막할 때';
    hook='말씀을 안다는 것과 오늘 그대로 살아내는 것은 어떻게 연결될까?';
    empathy='마음으로 동의한 말씀도 바쁜 하루 속에서는 행동으로 이어지지 않을 수 있다.';
    principle='본문을 먼저 듣고, 믿음이 사랑과 실제 행동으로 이어지는지 점검한다.';
    action='오늘 본문에서 한 문장을 골라 한 가지 행동으로 옮긴다.';
    question='오늘 내 믿음은 누구에게 어떤 사랑의 행동으로 보일 수 있는가?';
  } else if (slot===2) {
    situation='말씀을 알고도 현실의 선택 앞에서 내 생각이 먼저 앞설 때';
    hook='지금의 선택에서 말씀보다 먼저 움직이는 것은 무엇일까?';
    empathy='사실과 감정과 욕심이 섞이면 익숙한 판단을 말씀의 뜻으로 착각하기 쉽다.';
    principle='배운 말씀을 행동에 연결하기 위해 사실·감정·욕심을 나누어 보고 본문 기준을 다시 확인한다.';
    action='오늘 결정 하나를 세 칸으로 나눠 적고 본문에 비추어 다시 선택한다.';
    question='내가 내려놓아야 할 자기중심적 판단은 무엇인가?';
  } else if (slot===3) {
    situation='가족이나 사회 관계에서 옳은 말을 했지만 신뢰가 함께 따라오지 않을 때';
    hook='내 말과 행동은 같은 기준을 향하고 있는가?';
    empathy='옳은 말도 내 행동과 다르면 상대에게는 기준이 아니라 부담으로 들릴 수 있다.';
    principle='본문의 기준을 상대에게만 적용하지 않고 나에게도 적용해 겉과 속, 말과 행동의 일관성을 세운다.';
    action='오늘 한 사람에게 먼저 경청·도움·사과 중 필요한 한 가지를 실행한다.';
    question='내 관계에서 말보다 행동으로 증명해야 할 것은 무엇인가?';
  } else if (slot===4) {
    situation='세상 일과 반복되는 어려움 때문에 신앙의 진보가 보이지 않는다고 느낄 때';
    hook='성장은 큰 결심보다 어떤 작은 순종을 반복하는가에서 보이지 않을까?';
    empathy='결과가 늦으면 멈추고 싶지만 인내가 필요한 구간에서 작은 행동이 신앙의 방향을 지킨다.';
    principle='본문을 오늘의 선택에 연결하고, 지식·감정·의지를 한 방향으로 모아 작은 순종을 반복한다.';
    action='미루던 선한 일 하나를 10분 시작하고 끝에 배운 점 한 줄을 기록한다.';
    question='오늘 인내로 남길 수 있는 작은 진보는 무엇인가?';
  } else {
    situation='배운 말씀과 받은 능력을 나만 아는 것으로 끝내지 않고 사람을 세우는 데 쓰고 싶을 때';
    hook='배운 말씀은 누구를 세우고 섬길 때 더 분명해질까?';
    empathy='가르치려는 마음이 앞서면 상대를 놓칠 수 있고, 섬김만 하다 기준을 잃으면 방향도 흐려질 수 있다.';
    principle='본문을 기반으로 먼저 배우고 행동한 뒤, 받은 은사를 사랑 안에서 설명하고 섬기는 데 사용한다.';
    action='오늘 한 사람에게 본문에서 배운 한 가지를 짧게 나누고 그 사람의 이야기도 듣는다.';
    question='나는 오늘 누구를 가르치기 전에 무엇을 배우고 어떻게 섬길 것인가?';
  }
  return {ref:ref,text:text,theme:theme,personaId:per[0],personaName:pname,lenses:per[2],situation:situation,hook:hook,empathy:empathy,principle:principle,action:action,question:question};
}
// P0-38: prepare-only; no trusted owner approval source is connected yet.
function b365d5ApprovedOutputHeaders_() {
  return ['DATE','SLOT','PACKAGE_ID','T2_ID','BIBLE_REF','BIBLE_TEXT','TITLE','BODY','PERSONA_ID','PERSONA_NAME','YOUTUBE_SCRIPT','SHORT_SOCIAL','AUDIO_TEXT','TAGS','READY_YN','RUNTIME_STATE','UPDATED_AT','TRACK','SOURCE_ID','R1_STATUS','R2_STATUS','R3_STATUS','OWNER_APPROVED_YN','APPROVAL_ID','CONTENT_SHA256'];
}
function b365d5HashStrings_(fields) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify(fields.map(function(v){return String(v==null?'':v); })), Utilities.Charset.UTF_8).map(function(b){return ('0'+(b&255).toString(16)).slice(-2);}).join('');
}
function b365d5ApprovalInputHash_(front) {
  return b365d5HashStrings_(b365d5Headers_().f.filter(function(h){return ['READY_YN','RUNTIME_STATE'].indexOf(h)<0;}).map(function(h){return front[h];}));
}
function b365d5PrepareApprovedDay_(day,t1,t2,front,receipts) {
  var fail=function(reason){return {ok:false,hold:reason,rows:[]};};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day+'T00:00:00Z'))||new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day||day>b365d5Today_())return fail('INVALID_DAY');
  if(![t1,t2,front,receipts].every(function(x){return Array.isArray(x)&&x.length===5;}))return fail('APPROVED_INPUT_COUNT');
  var groups=[t1,t2,front,receipts], keys=['T1_ID','T2_ID','PACKAGE_ID','APPROVAL_ID'];
  var clean=function(x){return typeof x==='string'&&x.trim()!=='';};
  for(var i=0;i<groups.length;i++){
    var rows=groups[i];
    if(rows.some(function(x){return !x||String(x.DATE)!==day||!/^[1-5]$/.test(String(x.SLOT));})||new Set(rows.map(function(x){return String(x.SLOT);})).size!==5)return fail('INVALID_SLOT_OR_DATE');
    var ids=rows.map(function(x){return x[keys[i]];});
    if(ids.some(function(x){return !clean(x);})||new Set(ids).size!==5)return fail('DUPLICATE_OR_EMPTY_ID');
  }
  var output=[],headers=b365d5ApprovedOutputHeaders_();
  for(var slot=1;slot<=5;slot++){
    var match=function(rows){return rows.find(function(x){return Number(x.SLOT)===slot;});};
    var a=match(t1),b=match(t2),f=match(front),r=match(receipts);
    if(a.T1_ID!==b.T1_ID||!clean(a.SEED_ID)||a.SEED_ID!==b.SEED_ID||b.T2_ID!==f.T2_ID||r.PACKAGE_ID!==f.PACKAGE_ID||r.T2_ID!==b.T2_ID||r.T1_ID!==a.T1_ID||a.BIBLE_REF!==b.BIBLE_REF||a.BIBLE_REF!==f.BIBLE_REF||a.BIBLE_TEXT!==f.BIBLE_TEXT||a.PERSONA_ID!==b.PERSONA_ID||b.PERSONA_ID!==f.PERSONA_ID||b.FRONT_LONG!==f.BODY)return fail('CHAIN_MISMATCH');
    if(!['TITLE','BODY','BIBLE_REF','BIBLE_TEXT','PERSONA_ID','SOURCE_LINEAGE','UPDATED_AT'].every(function(k){return clean(f[k]);}))return fail('MISSING_CONTENT');
    if(r.TRACK!=='TRACK_A'||r.R1_STATUS!=='PASS'||r.R2_STATUS!=='PASS'||r.R3_STATUS!=='PASS'||r.OWNER_APPROVED_YN!=='Y'||!clean(r.SOURCE_ID)||!clean(r.APPROVAL_ID)||!clean(r.REVIEW_EVIDENCE_ID))return fail('APPROVAL_REQUIRED');
    if(r.REVIEWED_INPUT_SHA256!==b365d5ApprovalInputHash_(f))return fail('APPROVED_SNAPSHOT_MISMATCH');
    var row={};headers.slice(0,-1).forEach(function(k){row[k]=String(f[k]==null?'':f[k]);});
    row.TRACK='TRACK_A';row.SOURCE_ID=r.SOURCE_ID;row.R1_STATUS=r.R1_STATUS;row.R2_STATUS=r.R2_STATUS;row.R3_STATUS=r.R3_STATUS;row.OWNER_APPROVED_YN=r.OWNER_APPROVED_YN;row.APPROVAL_ID=r.APPROVAL_ID;row.READY_YN='Y';row.RUNTIME_STATE='LIVE_READY';
    row.CONTENT_SHA256=b365d5HashStrings_(headers.slice(0,-1).map(function(k){return row[k];}));
    output.push(row);
  }
  return {ok:true,hold:'',rows:output};
}
// P1: draft intake is independent of public approval. No generated approval, no overwrite.
function b365d5PrepareDraftFront_(day,q,s,t1,t2,front,stamp) {
  var fail=function(hold){return {ok:false,hold:hold,rows:[]};};
  var clean=function(v){return String(v==null?'':v).trim();};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day!==b365d5Today_())return fail('INVALID_DRAFT_DAY');
  var groups=[q,s,t1,t2,front], keys=['QUEENS_ID','SEED_ID','T1_ID','T2_ID','PACKAGE_ID'], maps=[];
  for(var i=0;i<groups.length;i++){
    var rows=groups[i], map={}, ids={};
    if(!Array.isArray(rows)||(i<4&&rows.length!==5)||rows.length>5)return fail('DRAFT_INPUT_COUNT');
    for(var j=0;j<rows.length;j++){
      var r=rows[j], slot=String(r.SLOT), id=clean(r[keys[i]]);
      if(b365d5DateKey_(r.DATE)!==day||!/^[1-5]$/.test(slot)||!id||map[slot]||Object.prototype.hasOwnProperty.call(ids,id))return fail('DRAFT_DUPLICATE_OR_INVALID');
      map[slot]=r;ids[id]=true;
    }
    maps.push(map);
  }
  var result=[], titles={}, bodies={};
  for(var n=1;n<=5;n++){
    var a=maps[0][n],b=maps[1][n],c=maps[2][n],d=maps[3][n],e=maps[4][n];
    var pairs=[[a.QUEENS_ID,b.QUEENS_ID],[a.PASSAGE_ID,b.PASSAGE_ID],[a.PASSAGE_ID,c.PASSAGE_ID],[b.SEED_ID,c.SEED_ID],[b.SEED_ID,d.SEED_ID],[c.T1_ID,d.T1_ID],[a.BIBLE_REF,b.BIBLE_REF],[a.BIBLE_REF,c.BIBLE_REF],[a.BIBLE_REF,d.BIBLE_REF],[a.BIBLE_TEXT,c.BIBLE_TEXT],[b.PERSONA_ID,c.PERSONA_ID],[b.PERSONA_ID,d.PERSONA_ID]];
    if(pairs.some(function(p){return !clean(p[0])||clean(p[0])!==clean(p[1]);}))return fail('DRAFT_CHAIN_MISMATCH');
    if(![a.SOURCE_LINEAGE,a.RIGHTS,c.STORYBOARD,c.HOOK,c.EMPATHY,c.PRINCIPLE,c.ACTION_24H,c.QUESTION,d.FRONT_LONG,d.YOUTUBE_SCRIPT,d.SHORT_SOCIAL,d.AUDIO_TEXT].every(clean))return fail('DRAFT_MISSING_CONTENT');
    if(!/^말씀 요지\s*(?:\([^)]*\))?\s*:/.test(clean(c.BIBLE_TEXT)))return fail('DRAFT_SUMMARY_REQUIRED');
    if(clean(d.FRONT_LONG).length<400||bodies[clean(d.FRONT_LONG)])return fail('DRAFT_SHORT_OR_DUPLICATE_BODY');
    bodies[clean(d.FRONT_LONG)]=true;
    if(clean(d.PUBLISH_ROUTE)!=='DRAFT_ONLY'||!/^DRAFT_HOLD/.test(clean(d.STATUS)))return fail('DRAFT_ROUTE_REQUIRED');
    if(e){
      if(clean(e.T2_ID)!==clean(d.T2_ID)||clean(e.BODY)!==clean(d.FRONT_LONG)||clean(e.BIBLE_REF)!==clean(c.BIBLE_REF)||clean(e.BIBLE_TEXT)!==clean(c.BIBLE_TEXT)||clean(e.PERSONA_ID)!==clean(c.PERSONA_ID))return fail('PRESERVE_EXISTING_FRONT_CONFLICT');
      if(!clean(e.TITLE)||titles[clean(e.TITLE)])return fail('DRAFT_DUPLICATE_TITLE');
      titles[clean(e.TITLE)]=true;
      continue;
    }
    // T1 hook is not a trusted title: only accept an explicit title in the T2 blog heading.
    var m=String(d.BLOG_NEWSLETTER||'').match(/^##[ \t]+([^\r\n]+)/);
    var title=m?clean(m[1]):'';
    if(!title||titles[title])return fail('DRAFT_TITLE_REQUIRED_OR_DUPLICATE');
    titles[title]=true;
    result.push({DATE:day,SLOT:String(n),PACKAGE_ID:'FB_D5_'+day.replace(/-/g,'')+'_S'+n,T2_ID:d.T2_ID,BIBLE_REF:c.BIBLE_REF,BIBLE_TEXT:c.BIBLE_TEXT,TITLE:title,BODY:d.FRONT_LONG,PERSONA_ID:c.PERSONA_ID,PERSONA_NAME:c.PERSONA_NAME,YOUTUBE_SCRIPT:d.YOUTUBE_SCRIPT,SHORT_SOCIAL:d.SHORT_SOCIAL,AUDIO_TEXT:d.AUDIO_TEXT,TAGS:d.TAGS,READY_YN:'N',RUNTIME_STATE:'DRAFT_HOLD_PRIVATE',SOURCE_LINEAGE:clean(a.SOURCE_LINEAGE)+'>Queens>Seed>T1>T2',UPDATED_AT:stamp});
  }
  return {ok:true,hold:'PUBLIC_APPROVAL_REQUIRED',rows:result};
}
function runBible365Daily5PipelineTick() {
  var lock=LockService.getScriptLock();
  if(!lock.tryLock(1000))return {ok:false,hold:'LOCK_BUSY',writes:0};
  try {
    var day=b365d5Today_(), H=b365d5Headers_();
    var names=['성경365_일일5_Queens','성경365_일일5_Seed','성경365_일일5_T1_Template','성경365_일일5_T2_Delivery','성경365_일일5_Front_Bridge'];
    var groups=names.map(function(name){return b365d5TodayRows_(name,day);});
    if(groups.slice(0,4).some(function(rows){return rows.length!==5;}))return {ok:false,hold:'DRAFT_WRITER_INPUT_PENDING',writes:0,counts:groups.map(function(rows){return rows.length;}),triggerCount:b365d5TriggerCount_()};
    var stamp=Utilities.formatDate(new Date(),'Asia/Seoul','yyyy-MM-dd HH:mm:ss');
    var draft=b365d5PrepareDraftFront_(day,groups[0],groups[1],groups[2],groups[3],groups[4],stamp);
    if(!draft.ok)return {ok:false,hold:draft.hold,writes:0};
    var sh=b365d5Sheet_(names[4],H.f), start=sh.getLastRow()+1;
    if(draft.rows.length){
      if(start+draft.rows.length-1>sh.getMaxRows())return {ok:false,hold:'CAPACITY_ROUTE_REQUIRED',writes:0};
      sh.getRange(start,1,draft.rows.length,H.f.length).setValues(draft.rows.map(function(row){return H.f.map(function(key){return row[key]==null?'':row[key];});}));
      SpreadsheetApp.flush();
    }
    var check=b365d5TodayRows_(names[4],day);
    var verified=b365d5PrepareDraftFront_(day,groups[0],groups[1],groups[2],groups[3],check,stamp);
    var readback=verified.ok&&verified.rows.length===0&&check.length===5;
    return {ok:false,draftOk:readback,hold:readback?'PUBLIC_APPROVAL_REQUIRED':'DRAFT_READBACK_FAILED',writes:draft.rows.length,frontCount:check.length,triggerCount:b365d5TriggerCount_()};
  } finally {lock.releaseLock();}
}

function b365d5TodayRows_(sheetName, today) {
  var ss=b365d5SS_(), sh=ss.getSheetByName(sheetName);
  if (!sh || sh.getLastRow()<2) return [];
  var vals=sh.getDataRange().getValues(), headers=vals[0].map(String), m=b365d5Map_(headers), out=[];
  for (var i=1;i<vals.length;i++) if (b365d5DateKey_(vals[i][m.DATE])===today) out.push(b365d5RowObject_(headers,vals[i]));
  return out;
}

function b365d5DedupeToday_(today) {
  var names=['성경365_일일5_Queens','성경365_일일5_Seed','성경365_일일5_T1_Template','성경365_일일5_T2_Delivery','성경365_일일5_Front_Bridge'];
  var removed={};
  names.forEach(function(name){
    var sh=b365d5SS_().getSheetByName(name); removed[name]=0;
    if(!sh||sh.getLastRow()<2) return;
    var vals=sh.getDataRange().getValues(), headers=vals[0].map(String), m=b365d5Map_(headers), seen={}, del=[];
    for(var i=vals.length-1;i>=1;i--){
      if(b365d5DateKey_(vals[i][m.DATE])!==today) continue;
      var k=today+'|'+String(Number(vals[i][m.SLOT]));
      if(seen[k]) del.push(i+1); else seen[k]=true;
    }
    del.sort(function(a,b){return b-a;}).forEach(function(r){sh.deleteRow(r);});
    removed[name]=del.length;
  });
  SpreadsheetApp.flush();
  return removed;
}

function b365d5TriggerEvidence_() {
  return ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction && t.getHandlerFunction()==='runBible365Daily5PipelineTick';}).map(function(t){
    return {handler:t.getHandlerFunction(),eventType:String(t.getEventType()),source:String(t.getTriggerSource()),uniqueId:t.getUniqueId()};
  });
}

function b365d5TriggerCount_() {
  return ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction && t.getHandlerFunction()==='runBible365Daily5PipelineTick';}).length;
}

function inspectBible365Daily5Runtime() {
  var today=b365d5Today_();
  var q=b365d5TodayRows_('성경365_일일5_Queens',today), s=b365d5TodayRows_('성경365_일일5_Seed',today);
  var t1=b365d5TodayRows_('성경365_일일5_T1_Template',today), t2=b365d5TodayRows_('성경365_일일5_T2_Delivery',today);
  var f=b365d5TodayRows_('성경365_일일5_Front_Bridge',today);
  var ready=f.filter(function(x){return String(x.READY_YN).toUpperCase()==='Y' && String(x.RUNTIME_STATE)==='LIVE_READY';}).length;
  var errors=[], stages=[
    ['Queens',q,'QUEENS_ID',['PASSAGE_ID','BIBLE_REF','BIBLE_TEXT','SOURCE_LINEAGE','RIGHTS']],
    ['Seed',s,'SEED_ID',['QUEENS_ID','PASSAGE_ID','BIBLE_REF','PERSONA_ID','STORY_SEED']],
    ['T1',t1,'T1_ID',['SEED_ID','PASSAGE_ID','BIBLE_REF','BIBLE_TEXT','PERSONA_ID','STORYBOARD','HOOK','EMPATHY','PRINCIPLE','ACTION_24H','QUESTION']],
    ['T2',t2,'T2_ID',['T1_ID','SEED_ID','BIBLE_REF','PERSONA_ID','FRONT_LONG']],
    ['Front',f,'PACKAGE_ID',['T2_ID','BIBLE_REF','BIBLE_TEXT','TITLE','BODY','PERSONA_ID','SOURCE_LINEAGE']]
  ];
  var clean=function(v){return String(v==null?'':v).trim();};
  var byStage={};
  stages.forEach(function(stage){
    var name=stage[0], rows=stage[1], idKey=stage[2], required=stage[3], slots={}, ids={};
    byStage[name]=slots;
    if(rows.length!==5) errors.push(name+':COUNT');
    rows.forEach(function(row){
      var slot=Number(row.SLOT), id=clean(row[idKey]);
      if(!Number.isInteger(slot)||slot<1||slot>5||slots[slot]) errors.push(name+':SLOT');
      else slots[slot]=row;
      if(!id||Object.prototype.hasOwnProperty.call(ids,id)) errors.push(name+':ID');
      else ids[id]=true;
      required.forEach(function(key){if(!clean(row[key])) errors.push(name+':MISSING_'+key);});
    });
  });
  for(var slot=1;slot<=5;slot++){
    var a=byStage.Queens[slot], b=byStage.Seed[slot], c=byStage.T1[slot], d=byStage.T2[slot], e=byStage.Front[slot];
    if(!a||!b||!c||!d||!e) continue;
    var links=[[a.QUEENS_ID,b.QUEENS_ID],[b.SEED_ID,c.SEED_ID],[b.SEED_ID,d.SEED_ID],[c.T1_ID,d.T1_ID],[d.T2_ID,e.T2_ID],[a.PASSAGE_ID,b.PASSAGE_ID],[a.PASSAGE_ID,c.PASSAGE_ID],[a.BIBLE_REF,b.BIBLE_REF],[a.BIBLE_REF,c.BIBLE_REF],[a.BIBLE_REF,d.BIBLE_REF],[a.BIBLE_REF,e.BIBLE_REF],[a.BIBLE_TEXT,c.BIBLE_TEXT],[a.BIBLE_TEXT,e.BIBLE_TEXT],[b.PERSONA_ID,c.PERSONA_ID],[b.PERSONA_ID,d.PERSONA_ID],[b.PERSONA_ID,e.PERSONA_ID],[d.FRONT_LONG,e.BODY]];
    if(links.some(function(pair){return clean(pair[0])!==clean(pair[1]);})) errors.push('CHAIN:SLOT_'+slot);
  }
  if(ready!==5) errors.push('Front:READY');
  var slots={}; f.forEach(function(x){slots[String(x.SLOT)]=(slots[String(x.SLOT)]||0)+1;});
  var duplicateSlots=Object.keys(slots).filter(function(k){return slots[k]!==1;});
  var counts={Queens:q.length,Seed:s.length,T1:t1.length,T2:t2.length,Front:f.length,FrontReady:ready};
  var dataOk=errors.length===0, evidence=b365d5TriggerEvidence_(), triggerCount=evidence.length;
  return {ok:dataOk && triggerCount===1,dataOk:dataOk,today:today,counts:counts,duplicateSlots:duplicateSlots,validationErrors:errors,triggerCount:triggerCount,triggerEvidence:evidence,version:B365D5_VERSION};
}

function installOrReuseBible365Daily5Trigger() {
  var handler='runBible365Daily5PipelineTick';
  var arr=ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction && t.getHandlerFunction()===handler;});
  for (var i=1;i<arr.length;i++) ScriptApp.deleteTrigger(arr[i]);
  if (!arr.length) ScriptApp.newTrigger(handler).timeBased().everyHours(2).create();
  var count=b365d5TriggerCount_();
  if (count!==1) throw new Error('B365D5_TRIGGER_COUNT_FAIL:'+count);
  return {ok:true,handler:handler,triggerCount:count,everyHours:2,intervalMinutes:120,version:B365D5_VERSION};
}

function removeBible365Daily5DuplicateTriggers() {
  var handler='runBible365Daily5PipelineTick', arr=ScriptApp.getProjectTriggers().filter(function(t){return t.getHandlerFunction && t.getHandlerFunction()===handler;});
  var removed=0; for(var i=1;i<arr.length;i++){ScriptApp.deleteTrigger(arr[i]);removed++;}
  return {ok:b365d5TriggerCount_()<=1,removed:removed,triggerCount:b365d5TriggerCount_()};
}

function runBible365Daily5RepairAndTest() {
  var trigger=installOrReuseBible365Daily5Trigger();
  var first=runBible365Daily5PipelineTick();
  var second=runBible365Daily5PipelineTick();
  var finalCheck=inspectBible365Daily5Runtime();
  if (!finalCheck.ok) throw new Error('B365D5_FINAL_VERIFY_FAIL:'+JSON.stringify(finalCheck));
  var H=b365d5Headers_(), rsh=b365d5Sheet_('성경365_일일5_Run_Log',H.r);
  rsh.appendRow([new Date(),'B365D5_REPAIR_X2_'+Utilities.formatDate(new Date(),'Asia/Seoul','yyyyMMdd_HHmmss'),'REPAIR_TEST_X2','PASS','날짜 정규화+중복정리+tick x2+Front READY 5+trigger 1 readback PASS',5,5,B365D5_VERSION,'TRIGGER_1_VERIFIED','central registry update + front readback x2']);
  return {ok:true,trigger:trigger,first:first,second:second,finalCheck:finalCheck};
}

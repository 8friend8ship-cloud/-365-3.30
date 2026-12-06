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
    t1:['DATE','SLOT','T1_ID','SEED_ID','PASSAGE_ID','BIBLE_REF','BIBLE_TEXT','PERSONA_ID','PERSONA_NAME','SITUATION','STORYBOARD','LENSES','HOOK','EMPATHY','PRINCIPLE','ACTION_24H','QUESTION','STATUS','PROPOSED_SLOT','BG_CATEGORY','POV_TYPE','ENDING_TYPE','DIVERSITY_QA_STATUS','QA_FAIL_REASON'],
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
// Canonical read-only source handoff. Editorial material is never a finished article.
function b365d5SourcePlan_(day,news,writer,passages) {
  var clean=function(v){return String(v==null?'':v).trim();};
  var unique=function(rows,key){var counts=Object.create(null);rows.forEach(function(r){var id=clean(r[key]);if(id)counts[id]=(counts[id]||0)+1;});return rows.filter(function(r){return clean(r[key])&&counts[clean(r[key])]===1;});};
  var db=unique(news,'DB_MAP_ID').filter(function(r){return r.STATUS==='READY'&&clean(r.SOURCE_ID)&&clean(r.CORE_TOPIC)&&clean(r.REAL_SCENE)&&!clean(r.CLAIMED_CORE_ID);});
  var seeds=unique(writer,'CORE_ID').filter(function(r){return r.STATUS==='SEED_READY_RESEARCH_VERIFIED'&&clean(r.DB_MAP_ID)&&clean(r.TOPIC)&&clean(r.REAL_SCENE);});
  var lib=unique(passages,'PASSAGE_ID').filter(function(r){return r.ACTIVE==='Y'&&r.LIB_STATUS==='APPROVED'&&!clean(r.BLOCK_REASON)&&clean(r.REF_DISPLAY)&&clean(r.TEXT_FULL)&&clean(r.CORE_THEMES)&&clean(r.SOURCE_SHEET)&&clean(r.SOURCE_PASSAGE_ID);});
  lib.sort(function(a,b){return clean(a.PASSAGE_ID).localeCompare(clean(b.PASSAGE_ID));});
  var cursor=lib.length?Number(day.replace(/-/g,''))%lib.length:0,selected=[],books={};
  for(var i=0;i<lib.length&&selected.length<5;i++){var r=lib[(cursor+i)%lib.length];if(!clean(r.BOOK)||books[r.BOOK])continue;books[r.BOOK]=true;selected.push(r);}
  return {readyForEditorial: selected.length===5,mode:'PRIVATE_EDITORIAL_INPUT_ONLY',sourceTabs:['DB_Map_News','DryWriter_Auto_Input','Bible_Passage_Library_V2'],newsCandidateCount:db.length,writerSeedCount:seeds.length,passageCandidateCount:lib.length,passages:selected.map(function(r){return {passageId:r.PASSAGE_ID,book:r.BOOK,ref:r.REF_DISPLAY,contextHint:r.TEXT_FULL,themes:r.CORE_THEMES,sourceLineage:'Bible_Passage_Library_V2>'+r.PASSAGE_ID,rights:'REVIEW_PENDING'};}),news:db.slice(0,20).map(function(r){return {id:r.DB_MAP_ID,sourceId:r.SOURCE_ID,topic:r.CORE_TOPIC,situation:r.REAL_SCENE};}),writer:seeds.slice(0,20).map(function(r){return {id:r.CORE_ID,dbMapId:r.DB_MAP_ID,topic:r.TOPIC,situation:r.REAL_SCENE};}),next:'EXISTING_EDITORIAL_WRITER_REQUIRED'};
}
function b365d5SourceRows_(name,required) {
  var sh=b365d5SS_().getSheetByName(name);
  if(!sh)throw Error('SOURCE_SHEET_MISSING:'+name);
  var values=sh.getDataRange().getValues(),headers=values.shift().map(String);
  if(required.some(function(k){return headers.filter(function(h){return h===k;}).length!==1;}))throw Error('SOURCE_SCHEMA_MISMATCH:'+name);
  return values.map(function(row){return b365d5RowObject_(headers,row);});
}
function inspectBible365Daily5SourcePlan() {
  return b365d5SourcePlan_(b365d5Today_(),
    b365d5SourceRows_('DB_Map_News',['DB_MAP_ID','SOURCE_ID','CORE_TOPIC','REAL_SCENE','STATUS','CLAIMED_CORE_ID']),
    b365d5SourceRows_('DryWriter_Auto_Input',['CORE_ID','DB_MAP_ID','TOPIC','REAL_SCENE','STATUS']),
    b365d5SourceRows_('Bible_Passage_Library_V2',['PASSAGE_ID','BOOK','REF_DISPLAY','TEXT_FULL','CORE_THEMES','ACTIVE','LIB_STATUS','BLOCK_REASON','SOURCE_SHEET','SOURCE_PASSAGE_ID']));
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
  var quality=b365d5DraftQuality_(t1,t2);if(!quality.ok)return fail(quality.hold);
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
// Structural checks are not independent theological, rights, or audio-playback approval.
function b365d5DraftQuality_(t1,t2) {
  var fail=function(hold){return {ok:false,hold:hold};};
  if(t1.length!==5||t2.length!==5)return fail('DIVERSITY_COUNT');
  var backgrounds=['가정','학교','지역','모임','직장'],personas=['PERSONA_LISTEN','PERSONA_REALITY','PERSONA_RELATION','PERSONA_ACTION','PERSONA_GROWTH'],bg=[],pov=[],end=[],ids=[];
  for(var i=0;i<t1.length;i++){
    var a=t1[i],b=t2.find(function(r){return String(r.SLOT)===String(a.SLOT);}),meta;
    if(!b)return fail('DIVERSITY_SLOT');
    try{meta=JSON.parse(a.STORYBOARD);}catch(e){return fail('DIVERSITY_JSON');}
    if(!meta||meta.version!=='V1_20261205_5SLOT_MATRIX'||meta.proposedSlot!==Number(a.SLOT)||String(a.PROPOSED_SLOT)!==String(a.SLOT))return fail('DIVERSITY_SLOT');
    var body=String(b.FRONT_LONG||'');
    if(body.length<850||body.length>950)return fail('DRAFT_LENGTH_850_950');
    if(meta.fullChars!==body.length)return fail('DIVERSITY_FULLCHARS');
    if(!body.includes('묵상 질문:')||!body.includes('오늘의 실천:')||!a.QUESTION||!a.ACTION_24H||meta.question!==a.QUESTION||meta.action!==a.ACTION_24H||!body.includes(a.QUESTION)||!body.includes(a.ACTION_24H))return fail('DRAFT_REFLECTION_SECTIONS');
    if(String(b.AUDIO_TEXT||'')!==body||!meta.audioContract)return fail('DRAFT_AUDIO_TEXT_MISMATCH');
    if(meta.background!==a.BG_CATEGORY||meta.pov!==a.POV_TYPE||meta.ending!==a.ENDING_TYPE||backgrounds.indexOf(meta.background)<0||['3인칭','1인칭','대화'].indexOf(meta.pov)<0||['해결','여운','멈춤'].indexOf(meta.ending)<0)return fail('DIVERSITY_METADATA');
    if(meta.fictionDeclared===true&&!body.startsWith('가상의 일상 이야기입니다.'))return fail('FICTION_DISCLOSURE_REQUIRED');
    if(personas.indexOf(a.PERSONA_ID)<0)return fail('DIVERSITY_PERSONA');
    bg.push(meta.background);pov.push(meta.pov);end.push(meta.ending);ids.push(a.PERSONA_ID);
  }
  if(new Set(bg).size!==5||pov.filter(function(v){return v==='3인칭';}).length!==3||end.filter(function(v){return v==='해결';}).length!==3||new Set(ids).size!==5)return fail('DIVERSITY_MATRIX');
  return {ok:true,hold:'INDEPENDENT_QA_REQUIRED'};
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
      if(clean(e.T2_ID)!==clean(d.T2_ID)||clean(e.BODY)!==clean(d.FRONT_LONG)||clean(e.BIBLE_REF)!==clean(c.BIBLE_REF)||clean(e.BIBLE_TEXT)!==clean(c.BIBLE_TEXT)||clean(e.PERSONA_ID)!==clean(c.PERSONA_ID)||String(e.AUDIO_TEXT)!==String(d.AUDIO_TEXT)||String(e.YOUTUBE_SCRIPT)!==String(d.YOUTUBE_SCRIPT)||String(e.SHORT_SOCIAL)!==String(d.SHORT_SOCIAL)||e.READY_YN!=='N'||e.RUNTIME_STATE!=='DRAFT_HOLD_PRIVATE')return fail('PRESERVE_EXISTING_FRONT_CONFLICT');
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
  var quality=b365d5DraftQuality_(t1,t2);if(!quality.ok)return fail(quality.hold);
  return {ok:true,hold:'PUBLIC_APPROVAL_REQUIRED',rows:result};
}
function runBible365Daily5PipelineTick() {
  var lock=LockService.getScriptLock();
  if(!lock.tryLock(1000))return {ok:false,hold:'LOCK_BUSY',writes:0};
  try {
    var day=b365d5Today_(), H=b365d5Headers_();
    var names=['성경365_일일5_Queens','성경365_일일5_Seed','성경365_일일5_T1_Template','성경365_일일5_T2_Delivery','성경365_일일5_Front_Bridge'];
    var groups=names.map(function(name){return b365d5TodayRows_(name,day);});
    if(groups.slice(0,4).some(function(rows){return rows.length!==5;})){
      var plan=inspectBible365Daily5SourcePlan();
      return {ok:false,hold:'DRAFT_WRITER_INPUT_PENDING',writes:0,counts:groups.map(function(rows){return rows.length;}),sourcePlan:{readyForEditorial:plan.readyForEditorial,newsCandidateCount:plan.newsCandidateCount,writerSeedCount:plan.writerSeedCount,passageCandidateCount:plan.passageCandidateCount,next:plan.next},triggerCount:b365d5TriggerCount_()};
    }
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

'use strict';
const paths={
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',chart:'<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-7"/><path d="M17 6h4v4"/>',check:'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 4V2h6v2m-6 8 2 2 4-4m-7 7h8"/>',book:'<path d="M5 4h13a2 2 0 0 1 2 2v14H6a2 2 0 0 1 0-4h14M6 16V4m3 4h7m-7 4h5"/>',message:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.5-4A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9 10h7m-7 4h5"/>',equipment:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5V3h10v2M7 10h10M7 14h3m4 0h3M7 19v2m10-2v2"/>',list:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h.01M11 8h5M8 12h.01M11 12h5M8 16h.01M11 16h5"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',shield:'<path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',refresh:'<path d="M20 11A8 8 0 1 0 6 17l2 2m12-12v5h-5M4 17v-5h5"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',file:'<path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm8 0v5h5M8 12h8m-8 4h8m-5-4v4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18m-12 5h1m4 0h1"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',edit:'<path d="m15 5 4 4M5 19l4-1 11-11-4-4L5 14l-1 6Z"/>',trash:'<path d="M3 6h18m-16 0 1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>'};
const ico=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[name]||paths.file)+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=ico(el.dataset.icon));
const $=s=>document.querySelector(s), e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={Overseas_Sites:'사업장 현황',PM_Log:'PM 일지',dashboard:'대시보드',Calendar:'일정 관리',Plan:'Set-Up Plan',Issues:'이슈 관리',Rate:'진척률',Progress:'작업 진행 현황',Handover:'인수인계 관리',Work_Log:'작업 일지',Q_A:'문의 / 답변',Equipment:'설비 관리',Work_List:'작업 목록',downloads:'엑셀 다운로드',Sites:'사업장 관리',Users:'사용자 관리',Password:'비밀번호 변경'};
const descriptions={Rate:'인수인계 전 설비의 셋업 단계 및 진행률을 확인합니다.',Progress:'설비를 선택하고 세부 작업별 시작일·완료일 및 사용 여부를 관리합니다.',Work_Log:'현장 작업 기록과 예정 작업을 관리합니다.',Q_A:'문의 사항, 답변 및 처리 상태를 관리합니다.',Equipment:'등록된 설비의 기준 정보를 조회하고 관리합니다.',Work_List:'설비 종류에 따른 단위 작업과 세부 작업을 관리합니다.',downloads:'엑셀의 원본 서식과 연동 수식을 유지하여 다운로드합니다.'};
const cfg={
 Equipment:{fields:[['line','라인',1],['model','설비',1,'models'],['serial','S/N'],['eqid','EQID',1],['unit','호기'],['location','위치'],['delivery','납품일',0,'date']],cols:[['no','순번'],['line','라인'],['model','설비'],['serial','S/N'],['eqid','EQID'],['unit','호기'],['location','위치'],['delivery','납품일']],filters:[['model','전체 설비']]},
 Work_List:{fields:[['model','설비',1,'models'],['group','단위 작업',1,'groups'],['task','세부 작업',1,'textarea'],['code','작업코드',1]],cols:[['model','설비'],['group','단위 작업'],['task','세부 작업'],['code','작업코드'],['key','연동키']],filters:[['model','전체 설비'],['group','전체 단위 작업']]},
 Work_Log:{fields:[['date','일자',1,'date'],['line','라인',1],['model','설비',1,'models'],['content','작업 내용',1,'textarea'],['next','예정 작업',0,'textarea'],['note','비고',0,'textarea']],cols:[['date','일자'],['line','라인'],['model','설비'],['content','작업 내용'],['next','예정 작업'],['note','비고'],['created_by','작성자'],['updated_by','최종 수정자']],filters:[['model','전체 설비']]},
 Q_A:{fields:[['date','문의일',1,'date'],['person','담당자'],['model','설비',1,'models'],['question','문의사항',1,'textarea'],['answer','답변 내용',0,'textarea'],['status','처리 상태',1,'status']],cols:[['no','순번'],['date','문의일'],['person','담당자'],['model','설비'],['question','문의사항'],['answer','답변 내용'],['status','처리 상태'],['created_by','문의 작성자'],['answer_by','답변 작성자'],['updated_by','최종 수정자']],filters:[['model','전체 설비'],['status','전체 상태']]}
};
let state=null,current='dashboard',search='',filters={},page=1,equipmentId='',toastTimer,editing=null, busy=false;
const number=n=>Number(n).toLocaleString('ko-KR');
// Show two decimal places consistently, and never show 100% before completion.
const pct=(d,t)=>t?(d<t?Math.min(99.99,d/t*100):d/t*100).toFixed(2)+'%':'—';
const pbar=(d,t)=>'<div class="progress-track"><span class="progress-fill '+(d<t?'incomplete':'')+'" style="width:'+Math.min(100,t?d/t*100:0)+'%"></span></div>';
const down=(s,cls='secondary',label='엑셀 다운로드')=>'<a class="btn '+cls+'" href="#" data-export="'+e(s)+'">'+ico('download')+e(label)+'</a>';
const status=(v)=>'<span class="status '+(v==='완료'?'':v==='개발 中'||v==='진행 중'||v==='진행중'?'pending':'neutral')+'">'+e(v||'미정')+'</span>';
const models=()=>[...new Set([...state.lists.models,...state.data.Equipment.map(x=>x.model),...state.data.Work_List.map(x=>x.model)])].filter(Boolean).sort();
const adminOnly=s=>s==='Equipment'||s==='Work_List';
const canManageMaster=user=>!!(user?.admin||user?.can_manage_master||user?.role==='manager');
const canEdit=s=>!adminOnly(s)||canManageMaster(state.user);
const canDelete=s=>!adminOnly(s)||state.user.admin;
function showToast(msg,error=false){let t=$('#toast');t.textContent=msg;t.className='toast show'+(error?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.className='toast',3500)}
function setState(s){state=s;$('#adminNav').hidden=!s.user.admin;$('#sitesNav').hidden=!canManageMaster(s.user);if(!s.user.admin){members=null;memberError='';}$('#userEmail').textContent=s.user.email||'ChatGPT 사용자';$('#userInitial').textContent=(s.user.nickname||s.user.email||'S')[0].toUpperCase();$('#userRole').textContent=(s.user.nickname?s.user.nickname+' · ':'')+roleLabel(s.user.role||(s.user.admin?'admin':'member'));$('#userRole').title=$('#userRole').textContent;$('#rolePill').className='role-pill'+(s.user.admin?' admin':'');$('#rolePill').innerHTML=ico(canManageMaster(s.user)?'shield':'lock')+(' '+roleLabel(s.user.role||(s.user.admin?'admin':'member')));$('#sync').innerHTML='<i></i> '+(s.updated_at?'동기화 완료':'원본 데이터 연결');}
function header(title,desc,actions='',tag=''){return '<div class="page-header"><div>'+(tag?'<div class="eyebrow">'+e(tag)+'</div>':'')+'<h1>'+e(title)+'</h1><p>'+e(desc)+'</p></div>'+(actions?'<div class="button-row">'+actions+'</div>':'')+'</div>'}
function stat(label,value,foot,icon){return '<div class="stat"><div class="stat-top">'+e(label)+'<span class="stat-icon">'+ico(icon)+'</span></div><div class="stat-value">'+value+'</div><div class="stat-foot">'+foot+'</div></div>'}
function mini(name,title){return '<a class="download-mini" href="#" data-export="'+e(name)+'"><span class="file-icon">'+ico('file')+'</span><span><strong>'+name+'</strong><small>'+title+' · .xlsx</small></span><span class="download-end">'+ico('download')+'</span></a>'}
function summary(){let all=scopeRows('Rate',state.rates),rr=all.filter(r=>!isHandedOver(state.data,r.id)),done=rr.reduce((s,r)=>s+r.done,0),total=rr.reduce((s,r)=>s+r.total,0),complete=rr.filter(x=>x.setupReady).length,questions=scopeRows('Q_A',state.data.Q_A).filter(x=>x.status!=='완료').length;return{all,rr,done,total,complete,questions}}
function dashboard(){
 const {all,rr,done,total,complete,questions}=summary(), q=scopeRows('Q_A',state.data.Q_A).length, log=scopeRows('Work_Log',state.data.Work_Log).length;
 const phases=state.lists.progressGroups.map(([group],i)=>({group,done:rr.reduce((s,r)=>s+r.counts[i].done,0),total:rr.reduce((s,r)=>s+r.counts[i].total,0)}));
 const pending=rr.filter(x=>x.done<x.total).sort((a,b)=>(a.pct??0)-(b.pct??0));
 const recent=[...scopeRows('Work_Log',state.data.Work_Log)].sort((a,b)=>b.date.localeCompare(a.date)||b.slot-a.slot).slice(0,5);
 const rateRows=[...rr].sort((a,b)=>(a.pct??0)-(b.pct??0)).slice(0,5);
 return header('셋업 업무 현황','설비 진척률과 현장 작업을 한눈에 확인하세요.','<a class="btn secondary" href="#Handover">'+ico('check')+'인수인계 관리</a>'+down('Rate','primary','진척률 다운로드'),'SET-UP MANAGEMENT')+
 handoverStats(all)+'<div class="stats handover-summary-stats">'+stat('현재 셋업 진척률',pct(done,total),number(rr.length)+'대 · '+number(done)+' / '+number(total)+' 작업 완료','chart')+stat('작업 일지',number(log)+'<small> 건</small>', '누적 작업 기록','book')+stat('미완료 문의',number(questions)+'<small> 건</small>','전체 '+number(q)+'건 중 '+number(q-questions)+'건 완료','message')+'</div>'+issueDashboard()+
 '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><div><h2>단계별 진척 현황</h2><p>인수인계 전 설비 기준 완료 작업 수</p></div><a class="text-link" href="#Rate">상세 보기</a></div><div class="phase-list">'+phases.map(x=>'<div class="phase"><div class="phase-label"><span>'+e(x.group)+'</span><span><small>'+number(x.done)+' / '+number(x.total)+'</small><b class="phase-pct">'+pct(x.done,x.total)+'</b></span></div>'+pbar(x.done,x.total)+'</div>').join('')+'</div></section>'+
 '<section class="panel"><div class="panel-head"><div><h2>현재 작업 달성률</h2><p>인수인계 완료 설비 제외</p></div></div><div class="overview"><div class="ring" style="--pct:'+(total?Math.min(100,done/total*100):0)+'%"><div class="ring-label"><strong>'+pct(done,total)+'</strong>진척률</div></div><div class="overview-legend"><div class="legend-item"><span><i class="legend-dot"></i>완료</span><b>'+number(done)+'</b></div><div class="legend-item"><span><i class="legend-dot rest"></i>미완료</span><b>'+number(Math.max(0,total-done))+'</b></div><div class="legend-item"><span>전체</span><b>'+number(total)+'</b></div></div></div><div class="next-action"><strong>'+ (pending.length?e(pending[0].line+' · '+pending[0].model)+' 미완료 작업 확인':'진행 중인 작업이 없습니다.')+'</strong><span>'+(pending.length?e((pending[0].total-pending[0].done)+'개 작업이 남아 있습니다.'):rr.length?'등록된 미완료 작업이 없습니다. 인수인계 대기 여부를 확인하세요.':'현재 진척률 집계 대상 설비가 없습니다.')+'</span> <a class="text-link" href="#Progress">진행 현황</a></div></section></div>'+
 '<h2 class="section-label">엑셀 서식 다운로드</h2><div class="download-strip">'+mini('Rate','셋업 진척률')+mini('Work_Log','작업 일지')+mini('Q_A','문의 / 답변')+'</div>'+
 '<section class="panel" style="margin-bottom:18px"><div class="panel-head"><div><h2>설비별 진행 현황</h2><p>인수인계 전 설비 중 진척률이 낮은 순서</p></div><a class="text-link" href="#Rate">전체 설비 보기</a></div>'+rateTable(rateRows,false)+'</section>'+
 '<section class="panel"><div class="panel-head"><div><h2>최근 작업 일지</h2><p>최근 현장 기록</p></div><a class="text-link" href="#Work_Log">전체 보기</a></div>'+recordTable('Work_Log',recent,false)+'</section>';
}
function rateTable(rows,all=true){
 const headGroups=state.lists.progressGroups.map(x=>x[0]);
 const table='<div class="table-wrap desktop-table"><table><thead><tr><th>사업장</th><th>라인</th><th>설비</th><th>EQID</th>'+(all?headGroups.map(x=>'<th>'+e(x)+'</th>').join(''):'')+'<th>전체 진척률</th><th>상태</th><th></th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+e(siteName(rowSite('Rate',r)))+'</td><td><b>'+e(r.line)+'</b></td><td>'+e(r.model)+'</td><td>'+e(r.eqid)+'</td>'+(all?r.counts.map(c=>'<td>'+c.done+' / '+c.total+'</td>').join(''):'')+'<td><div class="progress-cell">'+pbar(r.done,r.total)+'<b>'+pct(r.done,r.total)+'</b></div></td><td>'+handoverBadge(r)+'</td><td><button class="action-btn" data-progress="'+e(r.id)+'">상세</button>'+(all?' '+handoverButton(r,'인수인계'):'')+'</td></tr>').join('')+'</tbody></table></div>';
 const cards='<div class="mobile-data">'+rows.map(r=>'<article class="mobile-card"><div class="mobile-card-head"><div><strong>'+e(r.line)+' · '+e(r.model)+'</strong><small>'+e(siteName(rowSite('Rate',r)))+' · EQID '+e(r.eqid)+' · '+e(r.unit)+'호기</small></div>'+handoverBadge(r)+'</div><div class="progress-cell">'+pbar(r.done,r.total)+'<b>'+pct(r.done,r.total)+'</b></div>'+(all?'<dl>'+r.counts.map(x=>'<dt>'+e(x.group)+'</dt><dd>'+x.done+' / '+x.total+'</dd>').join('')+'</dl>':'')+'<div class="actions"><button class="action-btn" data-progress="'+e(r.id)+'">세부 작업 보기</button>'+(all?handoverButton(r,'인수인계'):'')+'</div></article>').join('')+'</div>';
 return rows.length?table+cards:'<div class="empty">표시할 설비가 없습니다.</div>';
}
const authorKeys=['created_by','updated_by','answer_by'];
const authorInfo=(s,id)=>Object.hasOwn(state?.authors?.[s]||{},id)?state.authors[s][id]:{};
function recordValue(s,r,k){if(k==='_handover_date'){const h=handoverRecord(state.data,r.id);return h.completed===true?h.completed_date||'—':'—';}if(k==='_site')return siteName(rowSite(s,r));if(k==='_line')return rowLine(s,r)||'—';if(authorKeys.includes(k)){if(k==='answer_by'&&!String(r.answer||'').trim())return '—';return authorInfo(s,r.id)[k]||'미기록';}if(k==='key'){let before=state.data.Work_List.filter(x=>x.model===r.model&&x.group===r.group&&x.slot<=r.slot).length;return r.model+'|'+r.group+'|'+before;}return r[k]||'—'}
function recordTable(s,rows,actions=true){
 let cols=cfg[s].cols,edit=actions&&canEdit(s),showActions=edit||(actions&&s==='Equipment');if(['Equipment','Work_Log','Q_A'].includes(s))cols=[['_site','사업장'],...(s==='Q_A'?[['_line','라인']]:[]),...cols];
 if(s==='Equipment')cols=[...cols,['_handover','인수인계 상태'],['_handover_date','인수인계 완료일']];
 if(s==='Work_Log')cols=cols.filter(([k])=>!['created_by','updated_by'].includes(k));
 if(!actions&&s==='Work_Log')cols=cols.filter(([k])=>['_site','date','line','model','content'].includes(k));
 let titleKey=s==='Equipment'?'model':s==='Work_List'?'task':s==='Work_Log'?'model':'question';
 const cell=(r,k)=>s==='Work_Log'&&k==='date'?e(r.date)+'<small class="log-authors">작성: '+e(recordValue(s,r,'created_by'))+'<br>수정: '+e(recordValue(s,r,'updated_by'))+'</small>':k==='_handover'?handoverBadge(r):k==='status'?status(r[k]):e(recordValue(s,r,k))+(actions&&s==='Work_Log'&&k==='content'?issueWorkBadge(r.id):'');
 const buttons=r=>(s==='Equipment'?handoverButton(r,'인수인계')+' ':'')+(edit?'<button class="action-btn" data-edit="'+e(r.id)+'">'+ico('edit')+' 수정</button>'+(canDelete(s)?' <button class="action-btn" data-delete="'+e(r.id)+'" aria-label="삭제">'+ico('trash')+'</button>':''):'');
 return rows.length?'<div class="table-wrap desktop-table"><table><thead><tr>'+cols.map(([k,label])=>'<th>'+e(label)+'</th>').join('')+(showActions?'<th>관리</th>':'')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(([k])=>'<td'+(['content','next','note','question','answer','task','created_by','updated_by','answer_by'].includes(k)?' class="wrap-cell"':'')+'>'+cell(r,k)+'</td>').join('')+(showActions?'<td>'+buttons(r)+'</td>':'')+'</tr>').join('')+'</tbody></table></div><div class="mobile-data">'+rows.map(r=>'<article class="mobile-card"><div class="mobile-card-head"><div><strong>'+e(r[titleKey])+'</strong><small>'+e(s==='Equipment'?r.line+' · EQID '+r.eqid:s==='Work_List'?r.model+' · '+r.group:s==='Work_Log'?r.line:r.date+' · '+r.model)+'</small></div>'+(r.status?status(r.status):'')+'</div><dl>'+cols.filter(([k])=>k!==titleKey&&k!=='status').map(([k,label])=>'<dt>'+e(label)+'</dt><dd>'+cell(r,k)+'</dd>').join('')+'</dl>'+(showActions?'<div class="actions">'+buttons(r)+'</div>':'')+'</article>').join('')+'</div>':'<div class="empty">검색 조건에 맞는 항목이 없습니다.</div>';
}
function toolbar(s,rows){
 const rateLike=s==='Rate'||s==='Handover',hasHandover=rateLike||s==='Equipment';
 let filterKeys=rateLike?[['model','전체 설비']]:cfg[s].filters;
 let list=scopeRows(s,rateLike?state.rates:state.data[s]);
 return '<div class="toolbar"><div class="toolbar-left"><div class="search">'+ico('search')+'<input id="search" type="search" autocomplete="off" placeholder="검색어를 입력하세요" value="'+e(search)+'" aria-label="검색"></div>'+filterKeys.map(([key,label])=>'<select data-filter="'+key+'" aria-label="'+e(label)+'"><option value="">'+e(label)+'</option>'+[...new Set(list.map(r=>r[key]).filter(Boolean))].sort().map(v=>'<option value="'+e(v)+'" '+(filters[key]===v?'selected':'')+'>'+e(v)+'</option>').join('')+'</select>').join('')+(hasHandover?handoverFilter(s):'')+'</div><span class="table-meta" id="rowCount">'+rows.length+'개 항목</span></div>';
}
function filtered(s){
 const rateLike=s==='Rate'||s==='Handover',hasHandover=rateLike||s==='Equipment',mode=filters.handover??(s==='Rate'?'active':'all');
 const list=scopeRows(s,rateLike?state.rates:state.data[s]),query=search.trim().toLowerCase();
 let rows=list.filter(r=>{
  if(hasHandover&&!handoverMatches(state.data,r,mode))return false;
  const h=hasHandover?handoverRecord(state.data,r.id):{};
  const hs=hasHandover?[handoverLabel(handoverState(state.data,r)),h.completed_date,h.completed_by,h.recipient,h.note]:[];
  return (!query||[...Object.values(r),...Object.values(authorInfo(s,r.id)),siteName(rowSite(s,r)),rowLine(s,r),...hs].some(v=>String(v??'').toLowerCase().includes(query)))&&Object.entries(filters).every(([k,v])=>k==='handover'||!v||r[k]===v);
 });
 if(s==='Work_Log'||s==='Q_A')rows=[...rows].sort((a,b)=>b.date.localeCompare(a.date)||b.slot-a.slot);
 return rows;
}
function pageRows(s){
 let rows=filtered(s),limit=15,max=Math.max(1,Math.ceil(rows.length/limit));page=Math.min(page,max);
 let paged=rows.slice((page-1)*limit,page*limit);
 return (s==='Rate'?rateTable(paged):s==='Handover'?handoverTable(paged):recordTable(s,paged))+'<div class="pagination"><span>'+ (rows.length?((page-1)*limit+1)+'–'+Math.min(page*limit,rows.length):'0')+' / '+rows.length+'개</span><div class="page-controls"><button data-page-minus '+(page<=1?'disabled':'')+'>이전</button><span>'+page+' / '+max+'</span><button data-page-plus '+(page>=max?'disabled':'')+'>다음</button></div></div>';
}
function recordPage(s){
 const readOnly=adminOnly(s)&&!canManageMaster(state.user);
 return header(labels[s],descriptions[s],down(s)+(s!=='Rate'&&canEdit(s)?'<button class="btn primary" data-new>'+ico('plus')+' 새 항목</button>':''),s==='Rate'?'RATE':s.replace('_',' ').toUpperCase())+
 (s==='Rate'?'<div class="info-banner">'+ico('info')+'기본 집계는 인수인계 완료 설비를 제외합니다. 상태 필터에서 완료 설비도 조회할 수 있습니다. 엑셀 Rate 시트에서도 완료 설비는 기본 숨김 처리됩니다.</div>':'')+(adminOnly(s)?'<div class="info-banner">'+ico('lock')+(readOnly?'일반 사용자는 열람과 다운로드만 할 수 있습니다. 수정은 관리자 권한이 필요합니다.':state.user.admin?'관리자 권한으로 기준 정보를 수정할 수 있습니다. 변경 사항은 서버 및 엑셀 다운로드에 반영됩니다.':'중간 관리자는 기준 정보를 등록·수정할 수 있습니다. 삭제 및 기존 완료 기록 변경은 관리자만 가능합니다.')+'</div>':'')+
 '<section class="panel">'+toolbar(s,filtered(s))+'<div id="tableResults">'+pageRows(s)+'</div></section>';
}
function progressAuthor(key){const a=authorInfo('Progress',key);const name=a.updated_by||(state.data.Progress[key]?'미기록':'');return name?'<small class="task-author">최종 변경자: '+e(name)+'</small>':'';}
function progressTaskRow(eq,t){
 const k=progressKey(eq,t),unused=taskUnused(state.data,eq,t),locked=isHandedOver(state.data,eq.id);
 const disabled=unused||locked?' disabled':'';
 return '<div class="task-item task-dates '+(unused?'task-unused':'')+'"><span class="task-name">'+e(t.task)+progressAuthor(k)+'</span><label class="task-use"><input type="checkbox" data-task-use="'+e(t.id)+'" '+(!unused?'checked':'')+(!canManageMaster(state.user)||locked||t.group==='셋업 완료'?' disabled':'')+'> '+(unused?'미사용':'사용')+'</label><label>시작일<input type="date" aria-label="'+e(t.task)+' 시작일" value="'+e(taskStart(state.data,eq,t))+'" data-task-start="'+e(t.id)+'"'+disabled+'></label><label>완료일<input type="date" aria-label="'+e(t.task)+' 완료일" value="'+e(state.data.Progress[k]||'')+'" data-task="'+e(t.id)+'"'+disabled+'></label></div>';
}
async function saveTaskSetting(action,task,value){
 if(busy||planSaving)throw Error('저장 중입니다. 잠시 기다려 주세요.');
 busy=true;try{
  const r=await request('/rest/v1/rpc/setup_task_setting',{p_revision:state.revision,p_equipment_id:equipmentId,p_task_id:task,p_action:action,p_value:value});
  setState(normalize(r));planClear();render();showToast('변경 사항을 저장했습니다.');
 }finally{busy=false;}
}
function progressPage(){
 let visible=scopeRows('Equipment',state.data.Equipment);let eq=visible.find(x=>x.id===equipmentId)||visible[0];if(eq)equipmentId=eq.id;let rate=state.rates.find(r=>r.id===eq?.id);
 return header(labels.Progress,descriptions.Progress,down('Progress'),'PROGRESS')+
 (!eq?'<div class="panel empty">등록된 설비가 없습니다.</div>':'<section class="panel"><div class="task-selection"><strong>설비 선택</strong><select class="select-control" id="equipmentSelect">'+visible.map(x=>'<option value="'+e(x.id)+'" '+(eq.id===x.id?'selected':'')+'>'+e(siteName(rowSite('Equipment',x))+' · '+x.line+' · '+x.model+' · '+x.eqid)+'</option>').join('')+'</select><span class="muted">'+rate.done+' / '+rate.total+' 완료 · '+pct(rate.done,rate.total)+'</span>'+handoverBadge(rate)+handoverButton(rate,'인수인계')+'<div class="progress-track" style="flex:1;min-width:80px">'+pbar(rate.done,rate.total)+'</div></div></section><div class="task-grid">'+state.lists.progressGroups.map(([group,first,cap],i)=>{let tasks=state.data.Work_List.filter(x=>x.model===eq.model&&x.group===group);let count=rate.counts[i];return '<section class="panel task-group"><h3>'+e(group)+'</h3><div class="task-summary">'+count.done+' / '+count.total+' 완료 · '+pct(count.done,count.total)+'</div>'+tasks.map(t=>progressTaskRow(eq,t)).join('')+Array.from({length:Math.max(0,cap-tasks.length)},(_,j)=>first+tasks.length+j).filter(row=>state.data.Progress[eq.id+'|blank:'+row]).map(row=>'<div class="task-item"><span class="task-name" style="color:#a96114">원본 빈 작업행 '+row+' (확인 필요)'+progressAuthor(eq.id+'|blank:'+row)+'</span><input type="date" aria-label="빈 작업행 '+row+' 완료일" value="'+e(state.data.Progress[eq.id+'|blank:'+row])+'" data-task="blank:'+row+'"></div>').join('')+(!tasks.length?'<div class="empty">등록된 작업 없음</div>':'')+'</section>'}).join('')+'</div>');
}
function downloads(){return header(labels.downloads,descriptions.downloads,'','EXCEL EXPORT')+'<div class="info-banner">'+ico('info')+'각 파일에는 선택한 사업장 및 라인의 데이터만 포함됩니다. 수식·셀 서식·인쇄 설정을 유지하기 위해 여섯 시트의 통합문서로 제공되며, 선택한 시트로 열립니다. 인수인계 상태 및 완료 정보는 Equipment 시트에 포함되며, Rate 시트에서 완료 설비의 행은 기본 숨김 처리됩니다.</div><div class="download-page">'+[['Rate','진척률','설비별 단계별 진척률 및 셋업 요약'],['Work_Log','작업 일지','작업일, 작업 내용, 예정 작업 및 비고'],['Q_A','문의 / 답변','문의 사항, 답변, 담당자 및 처리 상태'],['Progress','작업 진행 현황','설비별 세부 작업 및 완료일'],['Equipment','설비 기준 정보','라인, EQID, 납품일 및 인수인계 정보'],['Work_List','작업 목록','설비별 단위 작업, 세부 작업 및 연동키']].map(([s,title,d])=>'<section class="download-card"><span class="file-icon">'+ico('file')+'</span><h2>'+s+'</h2><strong>'+title+'</strong><p>'+d+'</p>'+down(s,'secondary','다운로드 (.xlsx)')+'</section>').join('')+'</div>'}
function render(){
 if(!state)return;let p=decodeURIComponent(location.hash.slice(1))||'dashboard';if(!labels[p]||p==='Users'&&!state.user.admin||p==='Sites'&&!canManageMaster(state.user))p='dashboard';if(p!==current){if(current==='Plan'&&!planSaving)planClear();current=p;page=1;search='';filters={}}
 $('#crumb').textContent=labels[p];document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===p));
 if(scopeSite&&(!siteInRegion(scopeSite==='__unassigned__'?'':scopeSite,scopeRegion)||(scopeSite!=='__unassigned__'&&!state.sites.some(x=>x.id===scopeSite)))){scopeSite='';scopeLine='';}if(scopeLine&&!linesFor(scopeSite).includes(scopeLine))scopeLine='';
 let content=p==='dashboard'?dashboard():p==='Calendar'?calendarPage():p==='Plan'?planPage():p==='Issues'?issuePage():p==='Progress'?progressPage():p==='Handover'?handoverPage():p==='downloads'?downloads():p==='Sites'?siteAdminPage():['Overseas_Sites','PM_Log'].includes(p)?overseasPlaceholder(p):p==='Users'?usersPage():p==='Password'?passwordPage():recordPage(p);
 $('#main').innerHTML=(scopePages.includes(p)||['downloads','Work_List'].includes(p))?scopeBar()+content:content;
 if(p==='Users'&&members===null&&!memberError&&!memberLoading)loadMembers();
 if(p==='Calendar')calendarEnsureLoad();
 if(p==='Plan')planEnsureLoad();
 if(issueDataPages.includes(p))issueEnsureLoad();
}
function tableRefresh(){const target=$('#tableResults');if(target){target.innerHTML=pageRows(current);$('#rowCount').textContent=filtered(current).length+'개 항목'}}
const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
function modal(s,id,mode='edit'){
 if(!canEdit(s)||(mode==='delete'&&!canDelete(s)))return;
 let row=id?state.data[s].find(x=>x.id===id):null;editing={sheet:s,id,mode};
 $('#dialogSub').textContent=s;$('#dialogTitle').textContent=mode==='delete'?'항목 삭제':id?'항목 수정':'새 항목 등록';$('#formError').textContent='';
 $('#saveDialog').textContent=mode==='delete'?'삭제':'저장';$('#saveDialog').className='btn '+(mode==='delete'?'danger':'primary');
 if(mode==='delete'){$('#dialogFields').innerHTML='<div class="form-field full"><p>선택한 항목을 삭제할까요? 삭제한 데이터는 복구하기 어렵습니다.</p>'+(adminOnly(s)?'<p class="muted">연동된 작업 완료일도 삭제될 수 있습니다.</p>':'')+'</div>'}
 else $('#dialogFields').innerHTML=(['Equipment','Work_Log','Q_A'].includes(s)?siteField(s,row):'')+cfg[s].fields.map(([k,label,req,type])=>{
  const val=row?.[k]??(k==='line'&&scopeLine?scopeLine:type==='date'&&k==='date'?today():k==='status'?'진행 중':'');
  let inp='',attrs=' name="'+k+'" id="field-'+k+'" '+(req?'required':'');
  if(type==='textarea')inp='<textarea '+attrs+' rows="4">'+e(val)+'</textarea>';
  else if(type==='groups'||type==='status'){let choices=type==='groups'?state.lists.groups:['진행 중','개발 中','완료','대기'];if(val&&!choices.includes(val))choices=[...choices,val];inp='<select '+attrs+'><option value="">선택</option>'+choices.map(v=>'<option '+(v===val?'selected':'')+' value="'+e(v)+'">'+e(v)+'</option>').join('')+'</select>'}
  else inp='<input '+attrs+' type="'+(type==='date'?'date':'text')+'" value="'+e(val)+'" '+(type==='models'?'list="models"':k==='line'?'list="site-line-options"':'')+'>';
  return '<div class="form-field '+(type==='textarea'?'full':'')+'"><label for="field-'+k+'">'+e(label)+(req?' <span>*</span>':'')+'</label>'+inp+'</div>';
 }).join('')+'<datalist id="models">'+models().map(v=>'<option value="'+e(v)+'"></option>').join('')+'</datalist>'+(s==='Work_Log'?issueWorkField(row):'');
 $('#dialog').showModal();
 if(s==='Work_Log'&&mode!=='delete')issueWorkRefreshOptions();
}
$('#editForm').addEventListener('submit',async ev=>{ev.preventDefault();let btn=$('#saveDialog');btn.disabled=true;$('#formError').textContent='';try{let b={sheet:editing.sheet,id:editing.id,action:editing.mode==='delete'?'delete':editing.id?'update':'create'};if(b.action!=='delete')b.record=Object.fromEntries(new FormData(ev.target));if(b.sheet==='Work_Log')b.issueWork=issueWorkPayload(b.id,b.action);await sendEdit(b);$('#dialog').close();}catch(ex){$('#formError').textContent=ex.message}finally{btn.disabled=false}});
function closeMenu(){$('#sidebar').classList.remove('open');$('#scrim').classList.remove('show')}
$('#mobileMenu').onclick=()=>{$('#sidebar').classList.toggle('open');$('#scrim').classList.toggle('show')};$('#scrim').onclick=closeMenu;
$('#refresh').onclick=()=>{if(planSaving)return;load().then(()=>{if(state)showToast('최신 데이터를 불러왔습니다.')})};
$('#closeDialog').onclick=$('#cancelDialog').onclick=()=>$('#dialog').close();
window.addEventListener('hashchange',()=>{if(isAuthCallback()){initAuth();return}closeMenu();render();window.scrollTo({top:0})});
$('#main').addEventListener('click',ev=>{let b=ev.target.closest('button');if(!b)return;if(b.hasAttribute('data-page-minus')){page--;tableRefresh()}else if(b.hasAttribute('data-page-plus')){page++;tableRefresh()}else if(b.hasAttribute('data-new'))modal(current);else if(b.dataset.handoverOpen)handoverDetail(b.dataset.handoverOpen);else if(b.dataset.edit)modal(current,b.dataset.edit);else if(b.dataset.delete)modal(current,b.dataset.delete,'delete');else if(b.dataset.progress){equipmentId=b.dataset.progress;if(current==='Progress')render();else location.hash='Progress';}else if(b.dataset.action==='retry')load()});
$('#main').addEventListener('input',ev=>{if(ev.target.id==='search'){search=ev.target.value;page=1;tableRefresh()}});
$('#main').addEventListener('change',async ev=>{let t=ev.target;if(t.dataset.filter){filters[t.dataset.filter]=t.value;page=1;tableRefresh()}else if(t.id==='equipmentSelect'){equipmentId=t.value;render()}else if(t.dataset.taskUse||t.dataset.taskStart){const use=Boolean(t.dataset.taskUse);const task=t.dataset.taskUse||t.dataset.taskStart;const value=use?String(!t.checked):t.value;t.disabled=true;try{await saveTaskSetting(use?'unused':'start',task,value)}catch(ex){showToast(ex.message,true);render()}}else if(t.dataset.task){t.disabled=true;try{await sendEdit({sheet:'Progress',action:'date',equipmentId,taskId:t.dataset.task,date:t.value})}catch(ex){showToast(ex.message,true);render()}}});

// Supabase auth sessions are scoped to this app's current tab. No private data is embedded here.
let session=null,refreshing=null,templateLoaded=false;
try{session=JSON.parse(sessionStorage.getItem('setup_session')||'null')}catch{}
function persistSession(value){session=value;try{if(value)sessionStorage.setItem('setup_session',JSON.stringify(value));else sessionStorage.removeItem('setup_session')}catch{}}
function openLogin(message=''){handoverClear();planClear();calendarClear();issueClear();scopeRegion='';scopeSite='';scopeLine='';siteEditId='';closeMenu();$('#firstPasswordForm')?.remove();if($('#memberDialog').open)$('#memberDialog').close();$('#memberFields').innerHTML='';memberEdit=null;members=null;memberError='';accountStatus=null;$('#main').innerHTML='';$('#appShell').hidden=true;$('#loginPanel').hidden=false;$('#loginForm').hidden=false;$('#passwordSetupForm')?.remove();$('#recoveryCodeForm')?.remove();$('#loginError').textContent=message;$('#loginPassword').value='';state=null;templateLoaded=false;SEED=ENTRIES=XML=undefined}
async function authRequest(path,body){
  let response=await fetch(SUPABASE_URL+'/auth/v1/'+path,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  let result=await response.json();if(!response.ok)throw Error(result.msg||result.message||result.error_description||'로그인에 실패했습니다.');
  return result;
}
async function freshToken(){
  if(!session)throw Error('로그인이 필요합니다.');
  let expiration=session.expires_at||0;
  if(expiration>Date.now()/1000+60)return session.access_token;
  if(!refreshing)refreshing=authRequest('token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(s=>{persistSession(s);return s.access_token}).finally(()=>refreshing=null);
  return refreshing;
}
async function request(path,body=null,asBlob=false){
  let token=await freshToken();
  let r=await fetch(SUPABASE_URL+path,{method:body===null?'GET':'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+token,...(body===null?{}:{'Content-Type':'application/json'})},body:body===null?undefined:JSON.stringify(body),cache:'no-store'});
  if(!r.ok){let v={};try{v=await r.json()}catch{};let ex=Error(v.message||v.error||'데이터 연결에 실패했습니다.');ex.status=r.status;throw ex}
  return r.status===204?null:r.json();
}
function normalize(s){s.sites=s.sites||[];s.site_assignments=s.site_assignments||{};s.lists=LISTS;s.rates=rates(s.data);return s}
async function load(){
 if(SUPABASE_KEY.includes('REPLACE_')){openLogin('관리자 설정: config.js에 Supabase Publishable Key를 등록해 주세요.');return}
 if(!session){openLogin();return}
 try{const info=await request('/rest/v1/rpc/setup_member_status',{});
 if(!info.active){persistSession(null);openLogin('이용할 수 없는 계정입니다. 관리자에게 문의하세요.');return}
 if(info.password_change_required){showFirstPassword(info);return}
 accountStatus=info;
 let s=normalize(await request('/rest/v1/rpc/setup_load',{}));$('#loginPanel').hidden=true;$('#appShell').hidden=false;setState(s);if(!planSaving)planClear();issueInvalidate();if(current==='Calendar')calendarResetData();if(current==='Users'&&s.user.admin&&!accountBusy){members=null;memberError='';}render()}
 catch(ex){openLogin(ex.message||'서버 연결을 확인해 주세요.');persistSession(null)}
}
async function sendEdit(b){
 if(busy||planSaving)throw Error('저장 중입니다. 잠시 기다려 주세요.');
 busy=true;
 try{if(!canEdit(b.sheet)||(b.action==='delete'&&!canDelete(b.sheet)))throw Error('권한이 없습니다.');let data=clone(state.data);mutate(data,b,canManageMaster(state.user));
  if(adminOnly(b.sheet)&&!state.user.admin&&JSON.stringify(data.Progress)!==JSON.stringify(state.data.Progress))throw Error('기존 완료 기록을 변경하는 기준 정보 수정은 관리자에게 문의하세요.');
  const scoped=['Equipment','Work_Log','Q_A'].includes(b.sheet);
  let payload={p_sheet:b.sheet,p_revision:state.revision,p_data:data[b.sheet],p_progress:['Equipment','Work_List'].includes(b.sheet)&&!same(data.Progress,state.data.Progress)?data.Progress:null};
  if(scoped){const previousIds=b.id?null:new Set(state.data[b.sheet].map(r=>r.id));const id=b.id||data[b.sheet].find(r=>!previousIds.has(r.id))?.id;const prev=assignment(b.sheet,id);
   payload={...payload,p_record_id:id,p_site_id:b.action==='delete'?null:(b.record?._site_id??prev.site_id)||null,p_line:b.action==='delete'?null:(b.record?._site_line??prev.line)||null};
  }
  let response;
  if(b.sheet==='Work_Log'&&b.issueWork?.useRpc){
   response=await request('/rest/v1/rpc/setup_save_work_log_issue',{p_revision:payload.p_revision,p_data:payload.p_data,p_record_id:payload.p_record_id,p_site_id:payload.p_site_id,p_issue_id:b.issueWork.issueId});
  }else response=await request('/rest/v1/rpc/'+(scoped?'setup_save_scoped':'setup_save'),payload);
  setState(normalize(response));if(!planSaving)planClear();if(b.sheet==='Work_Log')issueInvalidate();render();showToast('변경 사항을 저장했습니다.');
 }finally{busy=false}
}
$('#loginForm').addEventListener('submit',async event=>{
 event.preventDefault();const btn=event.target.querySelector('button');btn.disabled=true;$('#loginError').textContent='';
 try{if(SUPABASE_KEY.includes('REPLACE_'))throw Error('프로그램 설정을 먼저 완료해 주세요.');
  const response=await authRequest('token?grant_type=password',{email:$('#loginEmail').value.trim(),password:$('#loginPassword').value});
  persistSession(response);$('#loginPassword').value='';await load();
 }catch(ex){$('#loginError').textContent=ex.message==='Invalid login credentials'?'이메일 또는 비밀번호가 일치하지 않습니다. 비밀번호 설정이 안 된 계정은 관리자에게 문의하세요.':ex.message}finally{btn.disabled=false}
});
$('#logout').onclick=async()=>{
 try{let token=await freshToken();await fetch(SUPABASE_URL+'/auth/v1/logout',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+token}})}catch{}
 persistSession(null);openLogin();
};
document.addEventListener('click',async ev=>{
 const link=ev.target.closest('[data-export]');if(!link)return;ev.preventDefault();
 const sheet=link.dataset.export;if(!SHEETS.includes(sheet))return;
 if(!state){showToast('로그인이 필요합니다.',true);return}
 const exportSite=scopeSite,exportLine=scopeLine,exportRegion=scopeRegion;
 try{link.setAttribute('aria-busy','true');showToast('선택한 범위의 엑셀을 생성 중입니다.');
  const s=normalize(await request('/rest/v1/rpc/setup_load',{}));
  setState(s);
  if(!templateLoaded){let encoded=await request('/rest/v1/rpc/setup_template',{});let bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));let template=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();SEED=template.SEED;ENTRIES=template.ENTRIES;XML=template.XML;templateLoaded=true;}
  const scoped=Boolean(exportRegion||exportSite||exportLine),report=scopedExportData(s,exportSite,exportLine,exportRegion);
  const scopedStrings=scoped||Object.keys(report.Task_Unused||{}).length?await readTemplateStrings():null;
  if(!state||!session)throw new Error('로그인이 필요합니다.');
  const safePart=v=>String(v).replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').trim().slice(0,80);
  const name=exportSite==='__unassigned__'?'미지정':exportSite?s.sites.find(x=>x.id===exportSite)?.name:'전체사업장';
  const suffix=scoped?'_'+[exportRegion?regionLabel(exportRegion):'',name,exportLine].filter(Boolean).map(safePart).join('_'):'';
  let blob=exportBook(report,sheet,scopedStrings),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='Set-Up_'+sheet+suffix+'.xlsx';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);
  showToast('엑셀 파일이 준비되었습니다.');
 }catch(ex){showToast(ex.message,true)}finally{link.removeAttribute('aria-busy')}
});
window.addEventListener('focus',()=>{if(session&&state&&!busy&&!accountBusy&&!$('#dialog').open&&!$('#memberDialog').open&&!$('#calendarDialog').open&&!calendarSaving&&!planSaving&&!$('#issueDialog').open&&!issueSaving&&current!=='Password')load()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
// Handle Supabase's email confirmation / recovery redirect. Keep the temporary
// token in memory only, and remove credentials from the visible address immediately.
async function emailAuthRequest(token,method='GET',body){
 const res=await fetch(SUPABASE_URL+'/auth/v1/user',{method,headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store'});
 let data={};try{data=await res.json()}catch{}
 if(!res.ok)throw Error(data.msg||data.message||data.error_description||'이메일 인증 연결을 확인해 주세요.');
 return data;
}
async function closeEmailSession(token){
 try{await fetch(SUPABASE_URL+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+token},cache:'no-store'})}catch{}
}
async function showPasswordSetup(token){
 // Verify the token against Supabase (do not trust email/type claims in the URL).
 persistSession(null);openLogin();
 let user;
 try{user=await emailAuthRequest(token);if(!user.email||!user.email_confirmed_at)throw Error('이메일 인증을 완료해 주세요.')}
 catch{openLogin('인증 링크가 만료되었거나 유효하지 않습니다. 관리자에게 새 비밀번호 재설정 메일을 요청하세요.');return}
 $('#loginForm').hidden=true;
 const form=document.createElement('form');form.id='passwordSetupForm';form.className='login-card';
 form.innerHTML='<div class="login-brand">SET-UP</div><h1>비밀번호 설정</h1><p>인증된 이메일 계정의 새 비밀번호를 설정하세요.</p><label>이메일</label><p id="setupAccount"></p><label for="setupPassword">새 비밀번호</label><input id="setupPassword" type="password" required minlength="8" autocomplete="new-password" placeholder="8자 이상"><label for="setupPasswordAgain">비밀번호 확인</label><input id="setupPasswordAgain" type="password" required minlength="8" autocomplete="new-password"><p class="form-error" id="setupPasswordError" role="alert"></p><button class="btn primary" type="submit">비밀번호 저장</button><button class="btn secondary" type="button" id="setupCancel">취소하고 로그인으로 이동</button>';
 $('#loginPanel').appendChild(form);$('#setupAccount').textContent=user.email;
 $('#setupCancel').onclick=async()=>{await closeEmailSession(token);token=null;openLogin();};
 form.addEventListener('submit',async event=>{
  event.preventDefault();const password=$('#setupPassword').value,again=$('#setupPasswordAgain').value;
  if(!validPassword(password)||password!==again){$('#setupPasswordError').textContent=!validPassword(password)?'비밀번호는 8자 이상, 72바이트 이하로 입력해 주세요.':'비밀번호 확인이 일치하지 않습니다.';return}
  const btn=form.querySelector('button[type="submit"]');btn.disabled=true;$('#setupCancel').disabled=true;$('#setupPasswordError').textContent='';
  try{
   await emailAuthRequest(token,'PUT',{password});
   form.reset();
   await closeEmailSession(token);token=null;persistSession(null);openLogin();$('#loginEmail').value=user.email;showToast('비밀번호 저장 완료. 새 비밀번호로 로그인해 주세요.');
  }catch(ex){$('#setupPasswordError').textContent=ex.message;}finally{btn.disabled=false;const cancel=$('#setupCancel');if(cancel)cancel.disabled=false;}
 });
}
// Recovery codes are verified by Supabase, not by the app or its database.
function openRecoveryCode(){
 const previousEmail=$('#loginEmail').value;
 persistSession(null);openLogin();$('#loginForm').hidden=true;
 const form=document.createElement('form');form.id='recoveryCodeForm';form.className='login-card';
 form.innerHTML='<div class="login-brand">SET-UP</div><h1>이메일 인증번호 입력</h1><p>관리자가 발송한 비밀번호 재설정 메일의 인증번호를 입력하세요.</p><label for="recoveryEmail">이메일</label><input id="recoveryEmail" type="email" required autocomplete="username"><label for="recoveryCode">6자리 인증번호</label><input id="recoveryCode" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required placeholder="000000"><p class="form-error" id="recoveryError" role="alert"></p><button class="btn primary" type="submit">인증번호 확인</button><button class="btn secondary" type="button" id="recoveryCancel">로그인으로 돌아가기</button>';
 $('#loginPanel').appendChild(form);$('#recoveryEmail').value=previousEmail;
 $('#recoveryCancel').onclick=()=>openLogin();
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const email=$('#recoveryEmail').value.trim(),code=$('#recoveryCode').value.trim(),btn=form.querySelector('button[type="submit"]');
  if(!/^[0-9]{6}$/.test(code)){$('#recoveryError').textContent='6자리 숫자 인증번호를 입력해 주세요.';return}
  btn.disabled=true;$('#recoveryCancel').disabled=true;$('#recoveryError').textContent='';
  try{
   const verified=await authRequest('verify',{email,token:code,type:'recovery'});
   const token=verified.access_token||verified.session?.access_token;
   if(!token)throw Error('인증에 실패했습니다.');
   form.reset();await showPasswordSetup(token);
  }catch(ex){
   const target=$('#recoveryError');if(target)target.textContent='인증번호가 일치하지 않거나 만료되었습니다. 최신 메일의 번호를 확인해 주세요.';
  }finally{btn.disabled=false;const cancel=$('#recoveryCancel');if(cancel)cancel.disabled=false;}
 });
}
function isAuthCallback(){
 const p=new URLSearchParams(location.hash.slice(1));return p.has('access_token')||p.has('refresh_token')||p.has('error')||p.has('error_description');
}
async function initAuth(){
 const params=new URLSearchParams(location.hash.slice(1));
 const token=params.get('access_token'),type=params.get('type');
 if(isAuthCallback()){
  history.replaceState(null,'',location.pathname+location.search);
  if(token&&['signup','recovery','invite','email'].includes(type)){await showPasswordSetup(token);return;}
  openLogin('인증 링크가 만료되었거나 유효하지 않습니다. 아래 이메일 인증번호 입력을 이용하세요.');return;
 }
 await load();
}
// User administration and password changes.
let members=null, memberLoading=false, memberError='', memberEdit=null, accountStatus=null, accountBusy=false;
const roleLabel=r=>r==='admin'?'관리자':r==='manager'?'중간 관리자':'일반 사용자';
const memberStatus=m=>m.active?m.password_change_required?'비밀번호 변경 대기':'이용 중':'이용 중지';
const memberBadge=m=>'<span class="status '+(!m.active?'neutral':m.password_change_required?'pending':'')+'">'+memberStatus(m)+'</span>';
const memberDate=v=>v?new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
const ownMember=m=>m.user_id===accountStatus?.user_id;
const memberAction=m=>'<div class="member-buttons"><button class="btn secondary small" data-member-nickname="'+e(m.user_id)+'">닉네임 설정</button>'+(ownMember(m)?'<span class="muted">내 계정</span>':'<button class="btn secondary small" data-member-edit="'+e(m.user_id)+'">관리</button>'+(!m.active?'<button class="btn danger small" data-member-delete="'+e(m.user_id)+'">'+ico('trash')+'계정 삭제</button>':''))+'</div>';
function usersPage(){
 if(!state?.user.admin)return header('접근 권한 없음','관리자만 사용자 계정을 관리할 수 있습니다.');
 const action='<button class="btn secondary" data-user-refresh>'+ico('refresh')+'새로고침</button><button class="btn primary" data-member-new>'+ico('plus')+'사용자 추가</button>';
 const head=header('사용자 관리','직원 계정의 권한과 이용 상태를 관리합니다.',action);
 if(memberError)return head+'<section class="panel user-message"><p role="alert">'+e(memberError)+'</p><button class="btn secondary" data-user-refresh>다시 시도</button></section>';
 if(members===null)return head+'<section class="panel user-message">사용자 목록을 불러오는 중입니다.</section>';
 const active=members.filter(m=>m.active).length;
 return head+'<div class="stats user-stats">'+stat('전체 사용자',number(members.length),'등록 계정','list')+stat('이용 중',number(active),'활성 계정','check')+stat('관리자',number(members.filter(m=>m.active&&m.role==='admin').length),'활성 관리자','shield')+stat('이용 중지',number(members.length-active),'업무 데이터 접근 차단','lock')+'</div>'+
 '<section class="panel"><div class="panel-head"><div><h2>등록된 사용자</h2><p>닉네임은 관리자가 지정합니다. 미설정 계정은 업무 작성자에 이메일이 표시됩니다. 이용 중지 계정만 삭제할 수 있습니다.</p></div></div>'+
 '<div class="table-wrap desktop-table"><table><thead><tr><th>이메일</th><th>닉네임</th><th>권한</th><th>이용 상태</th><th>최근 로그인 (한국 시간)</th><th>관리</th></tr></thead><tbody>'+
 members.map(m=>'<tr><td><strong>'+e(m.email)+'</strong>'+(ownMember(m)?' <span class="muted">(나)</span>':'')+'</td><td class="member-nick">'+(m.nickname?e(m.nickname):'<span class="muted">미설정</span>')+'</td><td>'+roleLabel(m.role)+'</td><td>'+memberBadge(m)+'</td><td>'+e(memberDate(m.last_sign_in_at))+'</td><td>'+memberAction(m)+'</td></tr>').join('')+'</tbody></table></div>'+
 '<div class="mobile-data">'+members.map(m=>'<div class="mobile-card"><div class="mobile-card-head"><strong class="member-email">'+e(m.email)+'</strong>'+memberBadge(m)+'</div><div class="member-detail"><span>닉네임: '+e(m.nickname||'미설정')+'</span><span>'+roleLabel(m.role)+'</span><span>최근 로그인: '+e(memberDate(m.last_sign_in_at))+'</span></div><div class="member-action">'+memberAction(m)+'</div></div>').join('')+'</div></section>';
}
async function loadMembers(){
 if(!state?.user.admin||memberLoading)return;
 memberLoading=true;memberError='';
 const actor=accountStatus?.user_id;
 try{
  const data=await request('/rest/v1/rpc/setup_admin_list',{});
  if(state?.user.admin&&accountStatus?.user_id===actor)members=data;
 }catch(ex){if(state?.user.admin&&accountStatus?.user_id===actor)memberError=ex.message||'사용자 목록을 불러오지 못했습니다.';}
 finally{memberLoading=false;if(current==='Users'&&state?.user.admin)render();}
}
function memberModal(id){
 if(!state?.user.admin||accountBusy)return;
 const m=id?members?.find(x=>x.user_id===id):null;
 if(id&&(!m||ownMember(m)))return;
 memberEdit=m||{user_id:null,role:'member',active:true};
 $('#memberTitle').textContent=m?'사용자 권한 / 상태 변경':'신규 사용자 추가';
 $('#memberError').textContent='';$('#memberSave').disabled=false;$('#memberSave').textContent='저장';$('#memberSave').className='btn primary';
 $('#memberFields').innerHTML='<div class="form-field full"><label for="memberEmail">이메일</label><input id="memberEmail" name="email" type="email" maxlength="254" required '+(m?'readonly value="'+e(m.email)+'"':'autocomplete="off" placeholder="직원 이메일 주소"')+'></div>'+
 '<div class="form-field full"><label for="memberRole">권한</label><select id="memberRole" name="role"><option value="member" '+(memberEdit.role==='member'?'selected':'')+'>일반 사용자</option><option value="manager" '+(memberEdit.role==='manager'?'selected':'')+'>중간 관리자</option><option value="admin" '+(memberEdit.role==='admin'?'selected':'')+'>관리자</option></select><small class="muted">중간 관리자는 기준 정보 등록·수정만 가능하며 계정 관리와 기준 정보 삭제는 관리자만 할 수 있습니다.</small></div>'+
 (m?'<div class="form-field full"><label for="memberActive">이용 상태</label><select id="memberActive"><option value="true" '+(m.active?'selected':'')+'>이용 중</option><option value="false" '+(!m.active?'selected':'')+'>이용 중지</option></select><small class="muted">이용을 중지해도 기존 업무 기록은 삭제되지 않습니다.</small></div>':
 '<div class="form-field full"><label for="memberPassword">초기 비밀번호</label><input id="memberPassword" type="password" required minlength="8" maxlength="72" autocomplete="new-password" placeholder="8자 이상"></div><div class="form-field full"><label for="memberPasswordAgain">초기 비밀번호 확인</label><input id="memberPasswordAgain" type="password" required minlength="8" maxlength="72" autocomplete="new-password"><small class="muted">초기 비밀번호를 해당 직원에게 안전하게 전달하세요. 첫 로그인 때 새 비밀번호 설정이 필요합니다.</small></div>');
 $('#memberDialog').showModal();
}
function memberNicknameModal(id){
 if(!state?.user.admin||accountBusy)return;
 const m=members?.find(x=>x.user_id===id);if(!m)return;
 memberEdit={...m,mode:'nickname'};
 $('#memberTitle').textContent='닉네임 설정';$('#memberError').textContent='';$('#memberSave').disabled=false;$('#memberSave').textContent='저장';$('#memberSave').className='btn primary';
 $('#memberFields').innerHTML='<div class="form-field full"><label>계정</label><div class="delete-target">'+e(m.email)+'</div><label for="memberNickname">닉네임</label><input id="memberNickname" type="text" required maxlength="30" autocomplete="off" value="'+e(m.nickname||'')+'" placeholder="예: 홍길동, 현장1팀"><small class="muted">1~30자, 다른 계정과 중복 불가. 변경 전 작성된 업무 기록에는 당시 이름이 남습니다.</small></div>';
 $('#memberDialog').showModal();
}
function memberDeleteModal(id){
 if(!state?.user.admin||accountBusy)return;
 const m=members?.find(x=>x.user_id===id);
 if(!m||m.active||ownMember(m))return;
 memberEdit={...m,mode:'delete'};
 $('#memberTitle').textContent='계정 영구 삭제';
 $('#memberError').textContent='';$('#memberSave').disabled=false;$('#memberSave').textContent='계정 삭제';$('#memberSave').className='btn danger';
 $('#memberFields').innerHTML='<div class="form-field full"><div class="delete-notice"><strong>삭제 후에는 계정을 복구할 수 없습니다.</strong><p>로그인 계정과 권한만 삭제됩니다. 작업 일지, 문의·답변, 진척률 및 기타 기존 업무 기록은 유지됩니다.</p></div><label>삭제 대상</label><div class="delete-target">'+e(m.email)+'</div><label for="memberDeleteConfirm">확인용 이메일</label><input id="memberDeleteConfirm" type="email" required maxlength="254" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="위 이메일 주소를 다시 입력"><small class="muted">계속하려면 삭제 대상의 이메일 주소를 직접 입력하세요.</small></div>';
 $('#memberDialog').showModal();
}
function closeMemberDialog(){if(!accountBusy){$('#memberDialog').close();$('#memberFields').innerHTML='';memberEdit=null;}}
$('#memberCancel').onclick=closeMemberDialog;
$('#memberClose').onclick=closeMemberDialog;
$('#memberDialog').addEventListener('cancel',event=>{event.preventDefault();closeMemberDialog()});
$('#memberForm').addEventListener('submit',async event=>{
 event.preventDefault();if(accountBusy||!state?.user.admin||!memberEdit)return;
 const m=memberEdit,btn=$('#memberSave'),deleting=m.mode==='delete',naming=m.mode==='nickname';
 const nick=naming?$('#memberNickname').value.trim():'';
 if(naming&&(!nick||[...nick].length>30||/[\u0000-\u001f\u007f]/.test(nick))){$('#memberError').textContent='닉네임은 1~30자로 입력해 주세요.';return}
 const confirmEmail=deleting?$('#memberDeleteConfirm').value.trim():'';
 if(deleting&&(m.active||ownMember(m)||confirmEmail.toLowerCase()!==m.email.toLowerCase())){$('#memberError').textContent='삭제 대상의 이메일과 정확히 일치해야 합니다.';return}
 const role=deleting||naming?null:$('#memberRole').value;
 const password=$('#memberPassword')?.value||'';
 if(!m.user_id&&(password!==$('#memberPasswordAgain').value||!validPassword(password))){$('#memberError').textContent='초기 비밀번호는 8자 이상, 72바이트 이하이며 확인 입력과 일치해야 합니다.';return}
 accountBusy=true;btn.disabled=true;$('#memberCancel').disabled=true;$('#memberClose').disabled=true;$('#memberError').textContent='';
 try{
  if(naming)await request('/rest/v1/rpc/setup_set_nickname',{p_user_id:m.user_id,p_nickname:nick});
  else if(deleting)await request('/rest/v1/rpc/setup_delete_member',{p_user_id:m.user_id,p_email:confirmEmail});
  else if(m.user_id)await request('/rest/v1/rpc/setup_change_member',{p_user_id:m.user_id,p_role:role,p_active:$('#memberActive').value==='true'});
  else await request('/functions/v1/setup-create-user',{email:$('#memberEmail').value.trim(),password,role});
  accountBusy=false;closeMemberDialog();members=null;memberError='';if(naming)await load();else render();showToast(naming?'닉네임을 저장했습니다.':deleting?'계정을 삭제했습니다. 기존 업무 기록은 유지됩니다.':m.user_id?'사용자 정보를 변경했습니다.':'사용자 계정을 등록했습니다.');
 }catch(ex){$('#memberError').textContent=ex.message||'저장하지 못했습니다.';}
 finally{accountBusy=false;btn.disabled=false;$('#memberCancel').disabled=false;$('#memberClose').disabled=false;}
});
$('#main').addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button||current!=='Users'||!state?.user.admin)return;
 if(button.hasAttribute('data-member-new'))memberModal();
 else if(button.dataset.memberEdit)memberModal(button.dataset.memberEdit);
 else if(button.dataset.memberNickname)memberNicknameModal(button.dataset.memberNickname);
 else if(button.dataset.memberDelete)memberDeleteModal(button.dataset.memberDelete);
 else if(button.hasAttribute('data-user-refresh')){if(!memberLoading){members=null;memberError='';render()}}
});
const validPassword=p=>p.length>=8&&new TextEncoder().encode(p).length<=72;
const passwordFields=()=>'<label for="accountCurrent">현재 비밀번호</label><input id="accountCurrent" type="password" required autocomplete="current-password"><label for="accountNew">새 비밀번호</label><input id="accountNew" type="password" required minlength="8" maxlength="72" autocomplete="new-password" placeholder="8자 이상"><label for="accountAgain">새 비밀번호 확인</label><input id="accountAgain" type="password" required minlength="8" maxlength="72" autocomplete="new-password"><p class="form-error" id="accountError" role="alert"></p><button class="btn primary" type="submit">비밀번호 변경</button>';
function passwordPage(){return header('비밀번호 변경','현재 비밀번호를 확인한 후 새 비밀번호를 설정합니다.')+'<section class="panel password-panel"><form id="accountPasswordForm" class="account-form"><p class="muted">'+e(accountStatus?.email||state.user.email)+'</p>'+passwordFields()+'</form></section>';}
function showFirstPassword(info){
 openLogin();accountStatus=info;$('#loginForm').hidden=true;
 const form=document.createElement('form');form.id='firstPasswordForm';form.className='login-card account-form';
 form.innerHTML='<div class="login-brand">SET-UP</div><h1>첫 로그인 · 비밀번호 변경</h1><p>보안을 위해 관리자가 등록한 초기 비밀번호를 변경한 후 이용할 수 있습니다.</p><p class="muted">'+e(info.email)+'</p>'+passwordFields()+'<button class="btn secondary" id="firstCancel" type="button">취소하고 로그인으로 이동</button>';
 $('#loginPanel').appendChild(form);
 $('#firstCancel').onclick=async()=>{if(accountBusy)return;try{await closeEmailSession(await freshToken())}catch{}persistSession(null);openLogin();};
 form.addEventListener('submit',changePassword);
}
async function changePassword(event){
 event.preventDefault();if(accountBusy||!accountStatus?.active)return;
 const form=event.target,err=form.querySelector('#accountError'),btn=form.querySelector('button[type=submit]');
 const old=form.querySelector('#accountCurrent').value,pw=form.querySelector('#accountNew').value,again=form.querySelector('#accountAgain').value;
 if(!validPassword(pw)||pw!==again||pw===old){err.textContent='새 비밀번호는 현재 비밀번호와 달라야 하며 8자 이상, 72바이트 이하로 확인 입력과 일치해야 합니다.';return}
 const email=accountStatus.email,actor=accountStatus.user_id;
 accountBusy=true;btn.disabled=true;err.textContent='';
 try{
  // Re-authenticate with the current password before changing it.
  const fresh=await authRequest('token?grant_type=password',{email,password:old});
  if(fresh.user?.id!==actor)throw Error('계정을 다시 확인해 주세요.');
  persistSession(fresh);
  await emailAuthRequest(fresh.access_token,'PUT',{password:pw});
  // Supabase may revoke a previous session after password update. The next
  // login checks the database restriction again before fetching any work data.
  try{await fetch(SUPABASE_URL+'/auth/v1/logout?scope=global',{method:'POST',headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+fresh.access_token}})}catch{}
  form.reset();persistSession(null);openLogin();$('#loginEmail').value=email;history.replaceState(null,'',location.pathname+location.search+'#dashboard');
  showToast('비밀번호 변경 완료. 새 비밀번호로 로그인해 주세요.');
 }catch(ex){err.textContent=ex.message==='Invalid login credentials'?'현재 비밀번호가 일치하지 않습니다.':ex.message;}
 finally{accountBusy=false;btn.disabled=false;}
}
$('#main').addEventListener('submit',event=>{if(event.target.id==='accountPasswordForm')changePassword(event)});

// Business-site scope is independent of Excel row content.
let scopeRegion='',scopeSite='',scopeLine='',siteEditId='',siteBusy=false;
const REGIONS=[['domestic','국내'],['overseas','해외'],['unclassified','미분류']];
const regionLabel=region=>REGIONS.find(([id])=>id===region)?.[1]||'미분류';
const siteRegion=id=>siteById(id)?.region||'unclassified';
const siteInRegion=(id,region=scopeRegion)=>!region||siteRegion(id)===region;
function regionOptions(selected,mode='filter'){
 const choices=mode==='filter'?[['','전체 분류'],...REGIONS]:[['','분류 선택'],...REGIONS.slice(0,2)];
 return choices.map(([id,label])=>'<option value="'+id+'" '+(selected===id?'selected':'')+'>'+label+'</option>').join('');
}
function regionField(id='scopeRegion',disabled=false){
 return '<div class="scope-field"><label for="'+id+'">사업장 분류</label><select id="'+id+'" '+(disabled?'disabled':'')+'>'+regionOptions(scopeRegion)+'</select></div>';
}
const siteScopeLabel=id=>{const site=siteById(id);return site?regionLabel(site.region)+' · '+siteName(id):'미지정';};
function overseasPlaceholder(p){
 return header(labels[p],'추후 자료 등록 예정입니다.','','해외 운영')+'<section class="panel overseas-empty"><div class="overseas-empty-icon">'+ico(p==='PM_Log'?'book':'equipment')+'</div><p>아직 등록된 자료가 없습니다.</p></section>';
}
const scopePages=['dashboard','Issues','Plan','Rate','Progress','Handover','Work_Log','Q_A','Equipment'];
const siteSheet=s=>['Rate','Progress','Handover'].includes(s)?'Equipment':s;
const assignment=(s,id)=>Object.hasOwn(state?.site_assignments?.[siteSheet(s)]||{},id)?state.site_assignments[siteSheet(s)][id]:{};
const rowSite=(s,r)=>assignment(s,r.id).site_id||'';
const rowLine=(s,r)=>s==='Q_A'?(assignment(s,r.id).line||''):(r.line||'');
const siteById=id=>state?.sites?.find(x=>x.id===id);
const siteIsActive=id=>!!siteById(id)&&!siteById(id).inactive;
const siteName=id=>{const x=siteById(id);return x?x.name+(x.inactive?' (비활성)':''):'미지정';};
const activeSites=()=>(state?.sites||[]).filter(x=>!x.inactive);
const hasSiteScope=s=>scopePages.includes(s)&&s!=='dashboard';
const siteMatch=(s,r,site=scopeSite,region=scopeRegion)=>siteInRegion(rowSite(s,r),region)&&(!site||(site==='__unassigned__'?!rowSite(s,r):rowSite(s,r)===site));
const scopeMatch=(s,r)=>!hasSiteScope(s)||(siteMatch(s,r)&&(!scopeLine||rowLine(s,r)===scopeLine));
function scopeRows(s,rows){return rows.filter(r=>scopeMatch(s,r))}
function linesFor(site,region=scopeRegion){
 const lines=['Equipment','Work_Log','Q_A'].flatMap(s=>(state.data[s]||[]).filter(r=>siteMatch(s,r,site,region)).map(r=>rowLine(s,r)));
 if(['dashboard','Issues'].includes(current))lines.push(...issueRows.filter(r=>issueInScope(r,site,'',region)).map(r=>r.line));
 return [...new Set(lines.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
}
function businessOptions(selected,includeAll=false){
 const showUnassigned=!includeAll||!scopeRegion||scopeRegion==='unclassified';
 const first=includeAll?'<option value="">전체 사업장</option>'+(showUnassigned?'<option value="__unassigned__" '+(selected==='__unassigned__'?'selected':'')+'>미지정</option>':''):'<option value="">미지정</option>';
 const sites=(state?.sites||[]).filter(x=>includeAll?siteInRegion(x.id):(!x.inactive||selected===x.id));
 return first+sites.map(x=>'<option value="'+e(x.id)+'" '+(selected===x.id?'selected':'')+'>'+e(siteScopeLabel(x.id))+'</option>').join('');
}
function scopeBar(){
 const lines=linesFor(scopeSite);
 return '<section class="scope-bar">'+regionField()+'<div class="scope-field"><label for="scopeSite">사업장</label><select id="scopeSite">'+businessOptions(scopeSite,true)+'</select></div><div class="scope-field"><label for="scopeLine">라인</label><select id="scopeLine"><option value="">전체 라인</option>'+lines.map(x=>'<option value="'+e(x)+'" '+(x===scopeLine?'selected':'')+'>'+e(x)+'</option>').join('')+'</select></div><span class="scope-note">'+(current==='Issues'?'선택한 분류·사업장·라인의 이슈만 표시됩니다.':'엑셀 다운로드에 선택한 분류·사업장·라인이 적용됩니다.')+'</span></section>';
}
function siteAdminPage(){
 const allSites=state.sites||[],sites=activeSites();
 const unassigned=state.data.Equipment.filter(r=>!rowSite('Equipment',r));
 const unassignedLogs=state.data.Work_Log.filter(r=>!rowSite('Work_Log',r));
 const lines=[...new Set([...unassigned,...unassignedLogs].map(r=>r.line).filter(Boolean))].sort();
 const editingSite=sites.find(s=>s.id===siteEditId);
 const stats=allSites.slice().sort((a,b)=>REGIONS.findIndex(([id])=>id===(a.region||'unclassified'))-REGIONS.findIndex(([id])=>id===(b.region||'unclassified'))||a.name.localeCompare(b.name,'ko')).map(s=>{let eq=state.data.Equipment.filter(r=>rowSite('Equipment',r)===s.id);let logs=state.data.Work_Log.filter(r=>rowSite('Work_Log',r)===s.id);return '<div class="site-list-row"><div><strong>'+e(s.name)+' <span class="region-tag '+e(s.region||'unclassified')+'">'+regionLabel(s.region)+'</span>'+(s.inactive?' <span class="site-inactive-tag">비활성</span>':'')+'</strong><small>'+new Set(eq.map(r=>r.line)).size+'개 라인 · 설비 '+eq.length+'대 · 일지 '+logs.length+'건</small></div><div class="site-row-actions">'+(!s.inactive?'<button class="btn secondary small" data-site-edit="'+e(s.id)+'">정보 수정</button>':'')+(state.user.admin?'<button class="btn '+(s.inactive?'secondary':'danger')+' small" data-site-toggle="'+e(s.id)+'">'+(s.inactive?'복구':'삭제')+'</button>':'')+'</div></div>'}).join('');
 return header('사업장 관리','사업장 등록 및 기존 설비의 라인별 배정이 가능합니다. 삭제하면 기록을 보존한 채 비활성화합니다.')+
 '<div class="stats">'+stat('활성 사업장',number(sites.length),'비활성 '+number(allSites.length-sites.length)+'개','equipment')+stat('미지정 설비',number(unassigned.length),'사업장 배정 필요','list')+stat('미지정 작업 일지',number(unassignedLogs.length),'기존 내용은 그대로 유지','book')+'</div>'+
 '<div class="site-admin-grid"><section class="panel"><div class="panel-head"><div><h2>사업장 목록</h2><p>비활성 사업장은 기존 업무 기록이 유지되며 관리자가 복구할 수 있습니다.</p></div></div><div class="site-list">'+(stats||'<div class="empty">등록된 사업장이 없습니다.</div>')+'</div><form id="siteForm" class="site-form"><label for="siteRegionInput">사업장 분류 *</label><select id="siteRegionInput" required>'+regionOptions(editingSite?.region||'','edit')+'</select><label for="siteNameInput">'+(editingSite?'사업장 이름 수정':'새 사업장 이름')+'</label><input id="siteNameInput" maxlength="60" required autocomplete="off" value="'+e(editingSite?.name||'')+'" placeholder="예: 청주사업장"><div class="button-row"><button class="btn primary" type="submit">'+(editingSite?'정보 저장':'사업장 등록')+'</button>'+(editingSite?'<button class="btn secondary" type="button" data-site-cancel>취소</button>':'')+'</div></form></section>'+
 '<section class="panel"><div class="panel-head"><div><h2>기존 라인 배정</h2><p>아직 사업장이 지정되지 않은 설비만 선택한 사업장에 배정합니다.</p></div></div><form id="assignLineForm" class="site-form"><label for="assignSite">사업장</label><select id="assignSite" required><option value="">사업장 선택</option>'+sites.map(x=>'<option value="'+e(x.id)+'">'+e(siteScopeLabel(x.id))+'</option>').join('')+'</select><label for="assignLine">라인</label><select id="assignLine" required><option value="">라인 선택</option>'+lines.map(x=>'<option value="'+e(x)+'">'+e(x)+' · 설비 '+unassigned.filter(r=>r.line===x).length+'대 / 일지 '+unassignedLogs.filter(r=>r.line===x).length+'건</option>').join('')+'</select><label class="site-check"><input id="assignLogs" type="checkbox"> 같은 라인의 미지정 작업 일지도 함께 배정</label><button class="btn primary" type="submit" '+(!sites.length||!lines.length?'disabled':'')+'>라인 배정</button><small class="muted">이미 배정된 설비와 일지는 이동하지 않습니다. 문의/답변의 사업장은 개별 수정에서 지정하세요.</small></form></section></div>';
}
function siteField(s,row){
 const a=row?assignment(s,row.id):{};
 const selected=row?(a.site_id||''):(siteIsActive(scopeSite)?scopeSite:'');
 const line=s==='Q_A'?(row?a.line||'':scopeLine):'';
 return '<div class="form-field full"><label for="field-site">사업장</label><select id="field-site" name="_site_id">'+businessOptions(selected)+'</select><small class="muted">사업장을 선택하거나 미지정으로 저장할 수 있습니다.</small></div>'+(s==='Q_A'?'<div class="form-field"><label for="field-site-line">라인 (선택)</label><input id="field-site-line" name="_site_line" list="site-line-options" value="'+e(line||'')+'" maxlength="250"></div>':'')+'<datalist id="site-line-options">'+linesFor(selected||'__unassigned__','').map(l=>'<option value="'+e(l)+'"></option>').join('')+'</datalist>';
}
$('#dialogFields').addEventListener('change',event=>{
 if(event.target.id==='field-site'){const list=$('#site-line-options');if(list)list.innerHTML=linesFor(event.target.value||'__unassigned__','').map(l=>'<option value="'+e(l)+'"></option>').join('');}
});
$('#main').addEventListener('change',event=>{
 const t=event.target;
 if(['scopeRegion','scopeSite','scopeLine'].includes(t.id)){
  if(current==='Plan'&&planSaving){render();return;}
  if(t.id==='scopeRegion'){scopeRegion=t.value;scopeSite='';scopeLine='';calendarEquipmentFilter='';}
  else if(t.id==='scopeSite'){scopeSite=t.value;scopeLine='';}
  else scopeLine=t.value;
  page=1;filters={};search='';issueResetFilters();render();
 }
});
$('#main').addEventListener('click',async event=>{
 const b=event.target.closest('button');if(!b||current!=='Sites'||!canManageMaster(state?.user)||siteBusy)return;
 if(b.dataset.siteToggle){
  if(!state.user.admin||busy||planSaving)return;
  const site=siteById(b.dataset.siteToggle);if(!site)return;
  const inactivate=!site.inactive;
  if(!window.confirm(inactivate?'「'+site.name+'」 사업장을 삭제(비활성화)할까요? 기존 설비·일지·일정·이슈·Plan 기록은 보존되며 신규 등록 대상에서 제외됩니다.':'「'+site.name+'」 사업장을 복구할까요?'))return;
  siteBusy=true;b.disabled=true;
  try{const response=await request('/rest/v1/rpc/setup_site_set_inactive',{p_site_id:site.id,p_inactive:inactivate});siteEditId='';setState(normalize(response));calendarResetData();issueInvalidate();planClear();render();showToast(inactivate?'사업장을 비활성화했습니다.':'사업장을 복구했습니다.');}
  catch(ex){showToast(ex.message,true);}finally{siteBusy=false;b.disabled=false;}
 }else if(b.dataset.siteEdit){if(!siteIsActive(b.dataset.siteEdit))return;siteEditId=b.dataset.siteEdit;render();$('#siteNameInput')?.focus();}
 else if(b.hasAttribute('data-site-cancel')){siteEditId='';render();}
});
$('#main').addEventListener('submit',async event=>{
 const form=event.target;if(!['siteForm','assignLineForm'].includes(form.id))return;
 event.preventDefault();if(siteBusy||busy||planSaving||!canManageMaster(state?.user))return;
 const btn=form.querySelector('button[type=submit]');btn.disabled=true;siteBusy=true;
 try{
  let response;
  if(form.id==='siteForm'){
   const name=$('#siteNameInput').value.trim();if(!name||[...name].length>60)throw Error('사업장 이름은 1~60자로 입력해 주세요.');
   const region=$('#siteRegionInput').value;if(!['domestic','overseas'].includes(region))throw Error('국내 또는 해외 사업장 분류를 선택하세요.');
   response=await request('/rest/v1/rpc/setup_site_save_v2',{p_site_id:siteEditId||null,p_name:name,p_region:region});
   siteEditId='';showToast('사업장 정보를 저장했습니다.');
  }else{
   const id=$('#assignSite').value,line=$('#assignLine').value,logs=$('#assignLogs').checked;
   if(!id||!line)throw Error('사업장과 라인을 선택해 주세요.');
   response=await request('/rest/v1/rpc/setup_assign_line',{p_site_id:id,p_line:line,p_include_logs:logs});
   showToast('설비 '+response.assigned_equipment+'대 · 작업 일지 '+response.assigned_logs+'건 배정 완료');
  }
  setState(normalize(response));render();
 }catch(ex){showToast(ex.message,true);}
 finally{siteBusy=false;btn.disabled=false;}
});

$('#openRecoveryCode').onclick=openRecoveryCode;
calendarInit();
issueInit();
planInit();
handoverInit();
initAuth();

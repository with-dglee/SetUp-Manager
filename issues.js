// Issue records are separate from the workbook and the existing progress data.
'use strict';
let issueRows=[],issueLoaded=false,issueLoading=false,issueError='',issueEpoch=0,issueSaving=false,issueEdit=null;
let issueStatus='',issueEquipment='',issuePageIndex=1;
const issueInScope=(r,site=scopeSite,line=scopeLine)=>(!site||(site==='__unassigned__'?!r.site_id:r.site_id===site))&&(!line||r.line===line);
const issueScopeRows=()=>issueRows.filter(r=>issueInScope(r));
const issueSiteName=r=>state?.sites?.find(s=>s.id===r.site_id)?.name||r.site_name||'미지정';
const issueDeviceName=r=>[r.model,r.eqid].filter(Boolean).join(' · ');
const issueDate=v=>String(v||'').slice(0,10);
const issueClosed=r=>r.status==='closed';
function issueDays(r,day=today()){
 const start=Date.parse(issueDate(r.registered_date)+'T00:00:00Z');
 const finish=Date.parse(issueDate(issueClosed(r)?r.resolved_date:day)+'T00:00:00Z');
 return Number.isFinite(start)&&Number.isFinite(finish)?Math.max(0,Math.round((finish-start)/86400000)):null;
}
const issueDaysLabel=r=>issueDays(r)===null?'—':issueDays(r)+'일';
function issueSort(rows){
 return [...rows].sort((a,b)=>Number(issueClosed(a))-Number(issueClosed(b))||
  (issueClosed(a)?String(b.resolved_date).localeCompare(String(a.resolved_date)):String(a.created_at).localeCompare(String(b.created_at)))||
  String(a.id).localeCompare(String(b.id)));
}
function issueStats(rows){
 const closed=rows.filter(issueClosed),days=closed.map(r=>issueDays(r)).filter(d=>d!==null);
 return {total:rows.length,closed:closed.length,open:rows.length-closed.length,
  average:days.length?(days.reduce((a,b)=>a+b,0)/days.length).toFixed(1)+'일':'—',
  rate:rows.length?(closed.length/rows.length*100).toFixed(2)+'%':'—'};
}
function issueInvalidate(clear=false){
 issueEpoch++;issueLoaded=false;issueLoading=false;issueError='';
 if(clear)issueRows=[];
}
function issueClear(){
 issueInvalidate(true);issueSaving=false;issueEdit=null;issueStatus='';issueEquipment='';issuePageIndex=1;
 const d=$('#issueDialog');if(d?.open)d.close();
}
function issueResetFilters(){issueStatus='';issueEquipment='';issuePageIndex=1;}
async function issueEnsureLoad(){
 if(!state||!['dashboard','Issues'].includes(current)||issueLoaded||issueLoading||issueError)return;
 const epoch=++issueEpoch;issueLoading=true;
 try{
  const rows=await request('/rest/v1/rpc/setup_issue_list',{});
  if(epoch!==issueEpoch||!state)return;
  if(!Array.isArray(rows))throw Error('이슈 응답을 확인할 수 없습니다.');
  issueRows=rows;issueLoaded=true;
 }catch(ex){
  if(epoch!==issueEpoch||!state)return;
  issueError=ex.status===404?'이슈 관리 DB 초기 설정이 필요합니다. 관리자에게 문의해 주세요.':ex.message||'이슈를 불러오지 못했습니다.';
 }finally{
  if(epoch===issueEpoch){issueLoading=false;if(state&&['dashboard','Issues'].includes(current))render();}
 }
}
function issueFeedback(){
 if(issueError)return '<div class="issue-feedback" role="alert"><span>'+e(issueError)+'</span><button type="button" class="btn secondary small" data-issue-retry>다시 불러오기</button></div>';
 if(!issueLoaded)return '<div class="empty" role="status">이슈를 불러오는 중입니다.</div>';
 return '';
}
function issueMetrics(rows){
 const s=issueStats(rows);
 return '<div class="issue-metrics">'+
  '<div><span>전체 이슈</span><strong>'+number(s.total)+'<small>건</small></strong></div>'+
  '<div><span>조치 진행 중</span><strong class="issue-open-text">'+number(s.open)+'<small>건</small></strong></div>'+
  '<div><span>조치 완료</span><strong class="good">'+number(s.closed)+'<small>건</small></strong></div>'+
  '<div><span>평균 해결 소요 기간</span><strong>'+e(s.average)+'</strong></div></div>'+
  '<div class="issue-rate"><span>이슈 해결률</span><b>'+s.rate+'</b></div><div class="progress-track"><span class="progress-fill" style="width:'+(s.total?s.closed/s.total*100:0)+'%"></span></div>';
}
function issueDashboard(){
 const rows=issueScopeRows(),open=issueSort(rows.filter(r=>!issueClosed(r)));
 return '<section class="panel issue-dashboard"><div class="panel-head"><div><h2>이슈 현황</h2><p>선택한 사업장·라인 기준 · 오래된 미해결 이슈 우선</p></div><a class="text-link" href="#Issues" data-issue-all>전체 이슈 보기</a></div>'+
 (issueFeedback()||'<div class="issue-panel-body">'+issueMetrics(rows)+'<h3 class="issue-list-heading">조치 진행 중인 이슈</h3>'+
 (open.length?'<div class="issue-dashboard-list">'+open.slice(0,5).map(r=>'<button type="button" class="issue-dashboard-row" data-issue-view="'+e(r.id)+'"><span class="issue-dashboard-info"><strong>'+e(r.content)+'</strong><small>'+e([issueSiteName(r),r.line,issueDeviceName(r)].join(' · '))+'</small></span><span class="issue-days issue-open-text">'+e(issueDaysLabel(r))+'<small>경과</small></span></button>').join('')+'</div>'+
 (open.length>5?'<p class="muted issue-more">외 '+number(open.length-5)+'건의 진행 중인 이슈가 있습니다.</p>':''):'<div class="empty">조치 진행 중인 이슈가 없습니다.</div>')+'</div>')+'</section>';
}
function issueStatusBadge(r){return '<span class="status '+(issueClosed(r)?'':'pending')+'">'+(issueClosed(r)?'조치 완료':'조치 진행 중')+'</span>';}
function issueDeviceOptions(rows){return [...new Map(rows.map(r=>[r.equipment_id,issueDeviceName(r)])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'ko'));}
function issueCard(r){
 return '<article class="issue-card"><div class="issue-card-top"><div class="issue-card-copy"><div class="issue-location">'+e([issueSiteName(r),r.line,issueDeviceName(r)].join(' · '))+'</div><div class="issue-content">'+e(r.content)+'</div></div>'+issueStatusBadge(r)+'</div>'+
 '<div class="issue-card-meta"><div><small>등록자</small><span>'+e(r.created_by||'미기록')+'</span><small>등록일</small><span>'+e(r.registered_date)+'</span></div><div class="issue-days '+(issueClosed(r)?'good':'issue-open-text')+'">'+e(issueDaysLabel(r))+'<small>'+(issueClosed(r)?'해결 소요 기간':'경과 기간')+'</small></div></div>'+
 (issueClosed(r)?'<div class="issue-resolution"><small>조치 사항</small><p>'+e(r.resolution)+'</p><div class="issue-resolved-meta"><span>조치자: '+e(r.resolved_by||'미기록')+'</span><span>조치일: '+e(r.resolved_date)+'</span></div></div>':'')+
 '<div class="issue-card-actions"><button type="button" class="btn secondary small" data-issue-view="'+e(r.id)+'">상세</button>'+
 (!issueClosed(r)?'<button type="button" class="btn primary small" data-issue-complete="'+e(r.id)+'">조치 완료</button>':'')+
 (r.can_edit?'<button type="button" class="btn secondary small" data-issue-edit="'+e(r.id)+'">수정</button>':'')+
 (state.user.admin?'<button type="button" class="btn secondary small issue-delete" data-issue-delete="'+e(r.id)+'">삭제</button>':'')+'</div></article>';
}
function issuePage(){
 const head=header('이슈 관리','사업장·라인·설비별 이슈와 조치 결과를 관리합니다.','<button type="button" class="btn primary" data-issue-new '+(!issueLoaded||issueSaving?'disabled':'')+'>'+ico('plus')+'이슈 등록</button>');
 const feedback=issueFeedback();if(feedback)return head+'<section class="panel">'+feedback+'</section>';
 const rows=issueScopeRows(),devices=issueDeviceOptions(rows);
 if(issueEquipment&&!devices.some(([id])=>id===issueEquipment))issueEquipment='';
 const filtered=issueSort(rows.filter(r=>(!issueStatus||r.status===issueStatus)&&(!issueEquipment||r.equipment_id===issueEquipment)));
 const count=filtered.length,max=Math.max(1,Math.ceil(count/15));issuePageIndex=Math.min(max,Math.max(1,issuePageIndex));
 return head+'<section class="panel issue-summary"><div class="issue-panel-body">'+issueMetrics(rows)+'</div></section>'+
 '<section class="panel issue-list-panel"><div class="toolbar"><div class="toolbar-left"><select id="issueEquipmentFilter" aria-label="설비 필터"><option value="">전체 설비</option>'+devices.map(([id,label])=>'<option value="'+e(id)+'" '+(id===issueEquipment?'selected':'')+'>'+e(label)+'</option>').join('')+'</select><select id="issueStatusFilter" aria-label="상태 필터"><option value="">전체 상태</option><option value="open" '+(issueStatus==='open'?'selected':'')+'>조치 진행 중</option><option value="closed" '+(issueStatus==='closed'?'selected':'')+'>조치 완료</option></select></div><span class="table-meta">'+number(count)+'개 항목</span></div>'+
 '<div class="issue-cards">'+(count?filtered.slice((issuePageIndex-1)*15,issuePageIndex*15).map(issueCard).join(''):'<div class="empty">등록된 이슈가 없습니다.</div>')+'</div>'+
 (count>15?'<div class="pagination"><span>'+((issuePageIndex-1)*15+1)+'–'+Math.min(issuePageIndex*15,count)+' / '+count+'개</span><div class="page-controls"><button type="button" data-issue-prev '+(issuePageIndex===1?'disabled':'')+'>이전</button><span>'+issuePageIndex+' / '+max+'</span><button type="button" data-issue-next '+(issuePageIndex===max?'disabled':'')+'>다음</button></div></div>':'')+'</section>';
}
const issueOptions=(items,selected,prompt)=>'<option value="">'+e(prompt)+'</option>'+items.map(([id,label])=>'<option value="'+e(id)+'" '+(id===selected?'selected':'')+'>'+e(label)+'</option>').join('');
const issueEquipmentAt=(site,line)=>state.data.Equipment.filter(r=>site&&rowSite('Equipment',r)===site&&r.line&&(!line||r.line===line));
function issueLineOptions(site,selected=''){return issueOptions([...new Set(issueEquipmentAt(site,'').map(r=>r.line))].sort((a,b)=>a.localeCompare(b,'ko')).map(v=>[v,v]),selected,site?'라인을 선택하세요':'사업장을 먼저 선택하세요');}
function issueEquipmentInput(site,line){return issueOptions(line?issueEquipmentAt(site,line).map(r=>[r.id,issueDeviceName(r)]):[], '',line?'설비를 선택하세요':'라인을 먼저 선택하세요');}
function issueDetails(r){
 return '<div class="form-field full issue-dialog-details"><div>'+issueStatusBadge(r)+'</div><small class="muted">'+e([issueSiteName(r),r.line,issueDeviceName(r)].join(' · '))+'</small><p class="issue-content">'+e(r.content)+'</p><p class="muted">등록자: '+e(r.created_by)+' · 등록일: '+e(r.registered_date)+' · '+e(issueDaysLabel(r))+'</p>'+
 (issueClosed(r)?'<strong>조치 사항</strong><p class="issue-content">'+e(r.resolution)+'</p><p class="muted">조치자: '+e(r.resolved_by)+' · 조치일: '+e(r.resolved_date)+'</p>':'')+'</div>';
}
function issueModal(mode,r=null){
 if(!state||!issueLoaded||issueSaving)return;
 if(mode==='complete'&&(!r||issueClosed(r))||mode==='edit'&&!r?.can_edit||mode==='delete'&&!state.user.admin)return;
 issueEdit={mode,row:r};
 const dialog=$('#issueDialog'),submit=$('#issueSubmit'),fields=$('#issueFields');
 $('#issueDialogError').textContent='';
 $('#issueTitle').textContent={create:'신규 이슈 등록',view:'이슈 상세',complete:'이슈 조치 완료',edit:'이슈 내용 수정',delete:'이슈 삭제'}[mode];
 submit.textContent=mode==='complete'?'조치 완료':mode==='delete'?'삭제':'저장';
 submit.className='btn '+(mode==='delete'?'danger':'primary');submit.hidden=mode==='view';submit.disabled=false;
 $('#issueCancel').textContent=mode==='view'?'닫기':'취소';
 if(mode==='create'){
  const site=scopeSite==='__unassigned__'?'':scopeSite,line=issueEquipmentAt(site,scopeLine).length?scopeLine:'';
  fields.innerHTML='<div class="form-field full"><label for="issueFieldSite">사업장 *</label><select name="site_id" id="issueFieldSite" required>'+issueOptions(state.sites.map(s=>[s.id,s.name]),site,'사업장을 선택하세요')+'</select></div>'+
  '<div class="form-field full"><label for="issueFieldLine">라인 *</label><select name="line" id="issueFieldLine" required>'+issueLineOptions(site,line)+'</select></div>'+
  '<div class="form-field full"><label for="issueFieldEquipment">설비 *</label><select name="equipment_id" id="issueFieldEquipment" required>'+issueEquipmentInput(site,line)+'</select></div>'+
  '<div class="form-field full"><label for="issueFieldContent">이슈 내용 *</label><textarea name="content" id="issueFieldContent" rows="5" maxlength="4000" required placeholder="발생한 이슈를 입력하세요."></textarea></div>'+
  '<div class="form-field full"><small class="muted">등록자와 등록일(KST)은 저장 시 자동 기록됩니다. 등록 상태는 조치 진행 중입니다.</small></div>';
 }else if(mode==='complete'){
  fields.innerHTML=issueDetails(r)+'<div class="form-field full"><label for="issueFieldResolution">조치 사항 *</label><textarea name="resolution" id="issueFieldResolution" rows="5" maxlength="4000" required placeholder="해결한 조치 사항을 입력하세요."></textarea><small class="muted">완료 처리 시 조치자와 조치일(KST)이 자동 기록됩니다.</small></div>';
 }else if(mode==='edit'){
  fields.innerHTML='<div class="form-field full"><small class="muted">'+e([issueSiteName(r),r.line,issueDeviceName(r)].join(' · '))+'</small><label for="issueFieldContent">이슈 내용 *</label><textarea name="content" id="issueFieldContent" rows="5" maxlength="4000" required>'+e(r.content)+'</textarea><small class="muted">등록자·등록일 및 완료 기록은 변경되지 않습니다.</small></div>';
 }else if(mode==='delete')fields.innerHTML=issueDetails(r)+'<div class="form-field full"><p>이 이슈를 목록에서 숨기시겠습니까? 기존 기록은 데이터베이스에 보존됩니다.</p></div>';
 else fields.innerHTML=issueDetails(r);
 dialog.showModal();
}
function issueClose(){if(!issueSaving){const d=$('#issueDialog');if(d.open)d.close();issueEdit=null;}}
function issueInit(){
 $('#main').addEventListener('click',event=>{
  if(!state||!['dashboard','Issues'].includes(current))return;
  const all=event.target.closest('[data-issue-all]');if(all){issueResetFilters();return;}
  const b=event.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-issue-retry')){issueInvalidate();render();return;}
  if(b.hasAttribute('data-issue-new')){issueModal('create');return;}
  if(b.hasAttribute('data-issue-prev')||b.hasAttribute('data-issue-next')){issuePageIndex+=b.hasAttribute('data-issue-prev')?-1:1;render();return;}
  for(const [key,mode] of [['issueView','view'],['issueComplete','complete'],['issueEdit','edit'],['issueDelete','delete']]){
   if(b.dataset[key]){const r=issueRows.find(r=>r.id===b.dataset[key]);if(r)issueModal(mode,r);return;}
  }
 });
 $('#main').addEventListener('change',event=>{
  if(current!=='Issues')return;
  if(event.target.id==='issueStatusFilter'){issueStatus=event.target.value;issuePageIndex=1;render();}
  if(event.target.id==='issueEquipmentFilter'){issueEquipment=event.target.value;issuePageIndex=1;render();}
 });
 $('#issueFields').addEventListener('change',event=>{
  if(event.target.id==='issueFieldSite'){$('#issueFieldLine').innerHTML=issueLineOptions(event.target.value);$('#issueFieldEquipment').innerHTML=issueEquipmentInput(event.target.value,'');}
  if(event.target.id==='issueFieldLine')$('#issueFieldEquipment').innerHTML=issueEquipmentInput($('#issueFieldSite').value,event.target.value);
 });
 $('#issueClose').onclick=$('#issueCancel').onclick=issueClose;
 $('#issueDialog').addEventListener('cancel',event=>{if(issueSaving)event.preventDefault();else issueEdit=null;});
 $('#issueForm').addEventListener('submit',async event=>{
  event.preventDefault();if(!state||!issueEdit||issueSaving||issueEdit.mode==='view')return;
  const edit=issueEdit,mode=edit.mode,r=edit.row;
  let payload=mode==='delete'?null:Object.fromEntries(new FormData(event.target));
  if(payload){
   for(const key of ['content','resolution'])if(key in payload){payload[key]=payload[key].trim();if(!payload[key]){$('#issueDialogError').textContent=key==='content'?'이슈 내용을 입력해 주세요.':'조치 사항을 입력해 주세요.';return;}}
  }
  issueSaving=true;$('#issueSubmit').disabled=true;$('#issueDialogError').textContent='';
  try{
   await request('/rest/v1/rpc/setup_issue_save',{p_action:mode,p_id:r?.id||null,p_version:r?.version||null,p_issue:payload});
   if(!state||issueEdit!==edit)return;
   issueSaving=false;issueClose();
   if(mode==='create'){scopeSite=payload.site_id;scopeLine=payload.line;issueResetFilters();}
   issueInvalidate();render();showToast(mode==='complete'?'조치 완료했습니다.':mode==='delete'?'이슈를 삭제했습니다.':'이슈를 저장했습니다.');
  }catch(ex){if(issueEdit===edit)$('#issueDialogError').textContent=ex.message||'저장하지 못했습니다.';}
  finally{if(issueEdit===edit||!issueEdit){issueSaving=false;$('#issueSubmit').disabled=false;}}
 });
}

'use strict';
let handoverEditor=null;
function handoverBadge(eq){
 const value=handoverState(state.data,eq),css=value==='completed'?'':value==='waiting'?'pending':'neutral';
 return '<span class="status '+css+'">'+e(handoverLabel(value))+'</span>';
}
function handoverButton(eq,label=''){
 const h=handoverState(state.data,eq),manage=canManageMaster(state.user);
 return '<button type="button" class="action-btn" data-handover-open="'+e(eq.id)+'">'+e(label||(h==='waiting'&&manage?'인수인계 완료':h==='completed'&&manage?'상세 / 취소':'인수인계 상세'))+'</button>';
}
function handoverFilter(s){
 const choices=s==='Rate'?[['active','미인계 설비 (집계 대상)'],['all','전체 상태'],['progress','셋업 진행 중'],['waiting','인수인계 대기'],['completed','인수인계 완료 (집계 제외)']]:[['all','전체 상태'],['progress','셋업 진행 중'],['waiting','인수인계 대기'],['completed','인수인계 완료']];
 const value=filters.handover??(s==='Rate'?'active':'all');
 return '<select data-filter="handover" aria-label="인수인계 상태">'+choices.map(([v,l])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+e(l)+'</option>').join('')+'</select>';
}
function handoverStats(rows){
 const c=handoverCounts(state.data,rows);
 return '<div class="stats handover-stats">'+stat('전체 등록 설비',number(c.total)+'<small> 대</small>','현재 선택 범위','equipment')+stat('셋업 진행 중',number(c.progress)+'<small> 대</small>','인수인계 전','clock')+stat('인수인계 대기',number(c.waiting)+'<small> 대</small>','셋업 완료 · 인계 확인 필요','list')+stat('인수인계 완료',number(c.completed)+'<small> 대</small>','<span class="good">'+(c.total?pct(c.completed,c.total):'—')+'</span> 인수인계율 · 진척률 제외','check')+'</div>';
}
function handoverTable(rows){
 const cell=(eq,k)=>{const h=handoverRecord(state.data,eq.id);return h.completed===true?e(h[k]||'—'):'—'};
 const action=eq=>handoverButton(eq);
 const desktop='<div class="table-wrap desktop-table"><table><thead><tr><th>사업장</th><th>라인</th><th>설비</th><th>EQID</th><th>셋업 진척률</th><th>인수인계 상태</th><th>완료일</th><th>처리자</th><th>인수자</th><th>특이사항</th><th>관리 / 이력</th></tr></thead><tbody>'+rows.map(eq=>'<tr><td>'+e(siteName(rowSite('Equipment',eq)))+'</td><td>'+e(eq.line)+'</td><td>'+e(eq.model)+'</td><td><b>'+e(eq.eqid)+'</b></td><td><div class="progress-cell">'+pbar(eq.done,eq.total)+'<b>'+pct(eq.done,eq.total)+'</b></div></td><td>'+handoverBadge(eq)+'</td><td>'+cell(eq,'completed_date')+'</td><td>'+cell(eq,'completed_by')+'</td><td>'+cell(eq,'recipient')+'</td><td class="wrap-cell handover-note-cell">'+cell(eq,'note')+'</td><td>'+action(eq)+'</td></tr>').join('')+'</tbody></table></div>';
 const mobile='<div class="mobile-data">'+rows.map(eq=>'<article class="mobile-card"><div class="mobile-card-head"><div><strong>'+e(eq.line+' · '+eq.model)+'</strong><small>'+e(siteName(rowSite('Equipment',eq))+' · EQID '+eq.eqid)+'</small></div>'+handoverBadge(eq)+'</div><div class="progress-cell">'+pbar(eq.done,eq.total)+'<b>'+pct(eq.done,eq.total)+'</b></div><dl><dt>완료일</dt><dd>'+cell(eq,'completed_date')+'</dd><dt>처리자</dt><dd>'+cell(eq,'completed_by')+'</dd><dt>인수자</dt><dd>'+cell(eq,'recipient')+'</dd><dt>특이사항</dt><dd class="handover-note-cell">'+cell(eq,'note')+'</dd></dl><div class="actions">'+action(eq)+'<button class="action-btn" data-progress="'+e(eq.id)+'">작업 현황</button></div></article>').join('')+'</div>';
 return rows.length?desktop+mobile:'<div class="empty">조건에 맞는 설비가 없습니다.</div>';
}
function handoverPage(){
 const rows=scopeRows('Handover',state.rates);
 return header('인수인계 관리','셋업 완료 설비의 운영부서 인수인계와 변경 이력을 관리합니다.',down('Equipment','secondary','인수인계 정보 다운로드'))+handoverStats(rows)+
 '<div class="info-banner">'+ico('info')+'셋업 완료 단계와 모든 등록 작업을 완료한 설비만 인수인계할 수 있습니다. 완료된 설비는 현재 진척률 집계에서 제외되고, 기존 작업 및 Plan 기록은 유지됩니다.'+(canManageMaster(state.user)?' 완료 취소 시 사유를 기록합니다.':' 일반 사용자는 열람과 다운로드만 할 수 있습니다.')+'</div>'+
 '<section class="panel">'+toolbar('Handover',filtered('Handover'))+'<div id="tableResults">'+pageRows('Handover')+'</div></section>';
}
function handoverDetail(id){
 if(!state||busy||planSaving)return;
 const eq=state.rates.find(x=>x.id===id);if(!eq)return;
 const h=handoverRecord(state.data,id),statusValue=handoverState(state.data,eq);
 const action=canManageMaster(state.user)?statusValue==='waiting'?'complete':statusValue==='completed'?'cancel':null:null;
 handoverEditor={id,revision:state.revision,action};
 $('#handoverTitle').textContent=action==='complete'?'인수인계 완료 처리':action==='cancel'?'인수인계 완료 상세':'인수인계 상세';
 $('#handoverError').textContent='';
 $('#handoverSubmit').hidden=!action;$('#handoverSubmit').disabled=false;
 $('#handoverSubmit').textContent=action==='cancel'?'완료 취소':action==='complete'?'인수인계 완료':'';
 $('#handoverSubmit').className='btn '+(action==='cancel'?'danger':'primary');
 $('#handoverCloseBtn').textContent='닫기';
 const history=Array.isArray(h.history)?h.history.slice().reverse():[];
 const eventHistory=history.length?'<div class="handover-history">'+history.map(item=>'<div class="handover-history-item"><div><b>'+e(item.action==='complete'?'인수인계 완료':'완료 취소')+'</b><span>'+e(item.date||'—')+' · '+e(item.by||'—')+'</span></div>'+(item.action==='complete'&&item.recipient?'<div>인수자: '+e(item.recipient)+'</div>':'')+(item.note?'<div class="handover-note-cell">'+e(item.action==='cancel'?'취소 사유: ':'특이사항: ')+e(item.note)+'</div>':'')+'</div>').join('')+'</div>':'<div class="empty handover-history-empty">아직 인수인계 처리 이력이 없습니다.</div>';
 const fields='<div class="form-field full"><div class="handover-detail"><div><strong>'+e(eq.line+' · '+eq.model)+'</strong><small>'+e(siteName(rowSite('Equipment',eq))+' · EQID '+eq.eqid)+'</small></div>'+handoverBadge(eq)+'</div><div class="progress-cell">'+pbar(eq.done,eq.total)+'<b>'+pct(eq.done,eq.total)+'</b></div></div>'+
 (h.completed===true?'<div class="form-field full"><dl class="handover-detail-list"><dt>완료일</dt><dd>'+e(h.completed_date||'—')+'</dd><dt>처리자</dt><dd>'+e(h.completed_by||'—')+'</dd><dt>인수자</dt><dd>'+e(h.recipient||'—')+'</dd><dt>특이사항</dt><dd class="handover-note-cell">'+e(h.note||'—')+'</dd></dl></div>':'')+
 (action==='complete'?'<div class="form-field full"><label for="handoverRecipient">운영부서 인수자</label><input id="handoverRecipient" name="recipient" maxlength="100" placeholder="인수 담당자 (선택)" autocomplete="off"></div><div class="form-field full"><label for="handoverNote">인수인계 특이사항</label><textarea id="handoverNote" name="note" rows="4" maxlength="2000" placeholder="전달사항, 잔여 이슈 등 (선택)"></textarea><small class="muted">처리자와 완료일은 서버에서 자동 기록됩니다. 완료 처리 후 현재 진척률 집계에서 제외됩니다.</small></div>':action==='cancel'?'<div class="form-field full"><label for="handoverNote">완료 취소 사유 <span>*</span></label><textarea id="handoverNote" name="note" rows="3" maxlength="2000" required placeholder="취소 사유를 입력해 주세요."></textarea><small class="muted">취소하면 현재 진척률에 다시 포함되며 이전 인수인계 이력은 보존됩니다.</small></div>':statusValue==='progress'?'<div class="form-field full"><p class="muted">셋업 완료 단계와 모든 등록 작업을 완료해야 인수인계할 수 있습니다.</p></div>':'')+
 '<div class="form-field full"><h3 class="handover-history-title">인수인계 이력</h3>'+eventHistory+'</div>';
 $('#handoverFields').innerHTML=fields;
 $('#handoverDialog').showModal();
}
function handoverClear(){handoverEditor=null;const d=$('#handoverDialog');if(d?.open)d.close();const f=$('#handoverFields');if(f)f.innerHTML='';}
function handoverInit(){
 $('#handoverX').onclick=$('#handoverCloseBtn').onclick=()=>handoverClear();
 $('#handoverDialog').addEventListener('close',()=>{handoverEditor=null;});
 $('#handoverForm').addEventListener('submit',async ev=>{
  ev.preventDefault();const edit=handoverEditor;
  if(!edit?.action||!state||!canManageMaster(state.user)||busy||planSaving)return;
  const form=new FormData(ev.target),recipient=String(form.get('recipient')||'').trim(),note=String(form.get('note')||'').trim();
  if(edit.action==='cancel'&&!note){$('#handoverError').textContent='완료 취소 사유를 입력해 주세요.';return;}
  const button=$('#handoverSubmit');button.disabled=true;busy=true;$('#handoverError').textContent='';
  try{
   const response=await request('/rest/v1/rpc/setup_set_handover',{p_revision:edit.revision,p_equipment_id:edit.id,p_completed:edit.action==='complete',p_recipient:recipient,p_note:note});
   setState(normalize(response));if(!planSaving)planClear();handoverClear();render();showToast(edit.action==='complete'?'인수인계가 완료되었습니다.':'인수인계 완료를 취소했습니다.');
  }catch(ex){$('#handoverError').textContent=ex.message||'인수인계 처리에 실패했습니다.';}finally{button.disabled=false;busy=false;}
 });
}

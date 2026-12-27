// Manual schedules, kept separate from the Excel workbook and work-completion dates.
let calendarMonth='',calendarSelected='',calendarEquipmentFilter='',calendarKindFilter='',calendarEvents=[],calendarLoadedKey='',calendarPendingKey='',calendarError='',calendarEpoch=0,calendarEdit=null,calendarSaving=false;
let calendarCompletionReady=false,calendarCompletionMissing=false,calendarCompletionOp=null;
const calendarDateISO=d=>d.toISOString().slice(0,10);
const calendarMonthDate=(month,offset=0)=>new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7))-1+offset,1));
function calendarDayAdd(date,n){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return calendarDateISO(d)}
function calendarDates(month){
 const start=calendarMonthDate(month),first=calendarDayAdd(calendarDateISO(start),-start.getUTCDay());
 return Array.from({length:42},(_,i)=>calendarDayAdd(first,i));
}
function calendarEnsureMonth(){if(!calendarMonth){calendarSelected=today();calendarMonth=calendarSelected.slice(0,7)}}
function calendarResetData(){calendarEpoch++;calendarLoadedKey='';calendarPendingKey='';calendarError='';calendarEvents=[];calendarCompletionReady=false;calendarCompletionMissing=false;}
function calendarClear(){calendarResetData();calendarMonth='';calendarSelected='';calendarEquipmentFilter='';calendarKindFilter='';calendarEdit=null;calendarSaving=false;calendarCompletionOp=null;const dialog=$('#calendarDialog');if(dialog?.open)dialog.close();}
const calendarSite=()=>calendarKindFilter==='other'||scopeSite==='__unassigned__'?'':scopeSite;
function calendarDeviceSite(eq){return assignment('Equipment',eq.id).site_id||''}
function calendarDeviceLabel(eq){return [eq.line,eq.model,eq.eqid].filter(Boolean).join(' · ')}
const calendarIsOther=ev=>ev?.work_type==='other';
const calendarCategories=['본사 업무','회의','교육','출장','보고서 작성','기타'];
const calendarEventDetail=ev=>calendarIsOther(ev)?'기타 업무 · '+(ev.category||'기타'):siteName(ev.site_id)+(ev.equipment_id?' · '+calendarDeviceLabel(ev):' · 설비 미지정');
function calendarDeviceOptions(site,includeHistory=false){
 const map=new Map((state?.data?.Equipment||[]).filter(eq=>calendarDeviceSite(eq)&&(includeHistory||siteIsActive(calendarDeviceSite(eq)))&&(!site||calendarDeviceSite(eq)===site)&&(!includeHistory||siteInRegion(calendarDeviceSite(eq)))).map(eq=>[eq.id,{...eq,site_id:calendarDeviceSite(eq)}]));
 if(includeHistory)for(const ev of calendarEvents)if(!calendarIsOther(ev)&&ev.equipment_id&&(!site||ev.site_id===site)&&siteInRegion(ev.site_id)&&!map.has(ev.equipment_id))map.set(ev.equipment_id,{id:ev.equipment_id,site_id:ev.site_id,line:ev.line,model:ev.model,eqid:ev.eqid});
 return [...map.values()].sort((a,b)=>siteName(a.site_id).localeCompare(siteName(b.site_id),'ko')||calendarDeviceLabel(a).localeCompare(calendarDeviceLabel(b),'ko'));
}
function calendarFiltered(){
 return calendarEvents.filter(ev=>(!calendarKindFilter||(calendarIsOther(ev)?'other':'site')===calendarKindFilter)&&(calendarKindFilter==='other'||(calendarIsOther(ev)?!scopeRegion&&!calendarSite():siteInRegion(ev.site_id)&&(!calendarSite()||ev.site_id===calendarSite())))&&(calendarKindFilter==='other'||!calendarEquipmentFilter||ev.equipment_id===calendarEquipmentFilter));
}
function calendarSiteOptions(selected,all=false){
 return '<option value="">'+(all?'전체 사업장':'사업장을 선택하세요')+'</option>'+state.sites.filter(s=>all?siteInRegion(s.id):(!s.inactive||selected===s.id)).map(s=>'<option value="'+e(s.id)+'" '+(selected===s.id?'selected':'')+'>'+e(siteScopeLabel(s.id))+'</option>').join('');
}
function calendarMonthLabel(month){const p=month.split('-');return p[0]+'년 '+Number(p[1])+'월'}
function calendarDayLabel(date){const d=new Date(date+'T00:00:00Z');return (d.getUTCMonth()+1)+'월 '+d.getUTCDate()+'일 ('+'일월화수목금토'[d.getUTCDay()]+')'}
const calendarCompleted=ev=>ev.completed===true;
const calendarCompleteCount=rows=>rows.filter(calendarCompleted).length;
function calendarCountLabel(rows){
 return number(rows.length)+'건의 일정'+(calendarCompletionReady?' · 완료 '+number(calendarCompleteCount(rows))+'건':'');
}
function calendarCompletionControl(ev){
 if(!calendarCompletionReady)return '';
 const checked=calendarCompleted(ev);
 return '<label class="cal-completion-check '+(checked?'is-complete':'')+'"><input type="checkbox" data-cal-complete="'+e(ev.id)+'" aria-label="'+e(ev.title+' 완료 체크')+'" '+(checked?'checked ':'')+(calendarSaving?'disabled':'')+'><span>'+(checked?'완료':'미완료')+'</span></label>';
}
function calendarCompletionMeta(ev){
 if(!calendarCompletionReady||!calendarCompleted(ev))return '';
 return '<div class="cal-completion-meta">완료자: '+e(ev.completed_by||'미기록')+' · 완료일: '+e(ev.completed_date||'미기록')+'</div>';
}
function calendarCompletionLegend(){
 return calendarCompletionReady?'<div class="cal-completion-legend"><span><i class="cal-legend-other"></i>기타 업무</span><span><i class="cal-legend-open"></i>미완료</span><span><i class="cal-legend-closed"></i>완료</span><small>일정 숫자: 완료 / 전체</small></div>':'';
}
function calendarPage(){
 calendarEnsureMonth();
 const site=calendarSite(),devices=calendarDeviceOptions(site,true);
 if(calendarEquipmentFilter&&!devices.some(eq=>eq.id===calendarEquipmentFilter))calendarEquipmentFilter='';
 const dates=calendarDates(calendarMonth),events=calendarFiltered(),currentDay=today();
 const byDate=new Map();
 for(const ev of events){if(!byDate.has(ev.event_date))byDate.set(ev.event_date,[]);byDate.get(ev.event_date).push(ev)}
 const monthEvents=events.filter(ev=>ev.event_date.startsWith(calendarMonth));
 const loading=calendarPendingKey===calendarMonth||calendarLoadedKey!==calendarMonth&&!calendarError;
 const dayEvents=byDate.get(calendarSelected)||[];
 const grid=dates.map((day,i)=>{
  const items=byDate.get(day)||[],outside=!day.startsWith(calendarMonth),selected=day===calendarSelected,done=calendarCompleteCount(items);
  return '<button type="button" class="cal-day '+(outside?'outside ':'')+(selected?'selected ':'')+(day===currentDay?'today ':'')+(i%7===0?'sun ':i%7===6?'sat ':'')+'" data-cal-day="'+day+'" aria-pressed="'+selected+'" aria-label="'+e(day+' 일정 '+items.length+'건'+(calendarCompletionReady?' 완료 '+done+'건':''))+'"><span class="cal-day-number">'+Number(day.slice(8))+'</span>'+
  '<span class="cal-day-events">'+items.slice(0,3).map(ev=>'<span class="cal-chip'+(calendarCompletionReady?(calendarCompleted(ev)?' cal-chip-complete':' cal-chip-open'):'')+(calendarIsOther(ev)?' cal-chip-other':'')+'" title="'+e(ev.title+(calendarCompletionReady?(calendarCompleted(ev)?' (완료)':' (미완료)'):''))+'">'+(calendarCompletionReady&&calendarCompleted(ev)?'✓ ':'')+e(ev.title)+'</span>').join('')+(items.length>3?'<span class="cal-more">+'+(items.length-3)+'건</span>':'')+'</span>'+
  (items.length?'<span class="cal-mobile-count'+(calendarCompletionReady?(done===items.length?' all-complete':done?' some-complete':' none-complete'):'')+'">'+(calendarCompletionReady?done+'/'+items.length:items.length)+'</span>':'')+'</button>';
 }).join('');
 const dayCards=dayEvents.map(ev=>'<article class="cal-event'+(calendarCompletionReady&&calendarCompleted(ev)?' cal-event-complete':'')+'"><div class="cal-event-top"><strong>'+e(ev.title)+'</strong>'+calendarCompletionControl(ev)+'</div><div class="cal-event-detail">'+e(calendarEventDetail(ev))+'</div>'+(ev.note?'<p class="cal-event-note">'+e(ev.note)+'</p>':'')+calendarCompletionMeta(ev)+'<div class="cal-event-footer"><small>작성자 '+e(ev.created_by||'미기록')+(ev.updated_by&&ev.updated_by!==ev.created_by?' · 수정 '+e(ev.updated_by):'')+'</small>'+(ev.can_edit?'<div class="cal-event-actions"><button type="button" class="btn secondary small" data-cal-edit="'+e(ev.id)+'" '+(calendarSaving?'disabled':'')+'>수정</button><button type="button" class="btn secondary small cal-delete" data-cal-delete="'+e(ev.id)+'" '+(calendarSaving?'disabled':'')+'>삭제</button></div>':'')+'</div></article>').join('');
 return header('일정 관리','사업장 업무와 본사·회의·교육 등 기타 업무 일정을 등록하고 확인합니다.','<button type="button" data-cal-new class="btn primary" '+(calendarSaving?'disabled':'')+'>'+ico('plus')+'일정 추가</button>')+
 '<section class="scope-bar cal-scope"><div class="scope-field"><label for="calendarKind">업무 구분</label><select id="calendarKind"><option value="">전체 업무</option><option value="site" '+(calendarKindFilter==='site'?'selected':'')+'>사업장 업무</option><option value="other" '+(calendarKindFilter==='other'?'selected':'')+'>기타 업무</option></select></div>'+regionField('calendarRegion',calendarKindFilter==='other')+'<div class="scope-field"><label for="calendarSite">사업장</label><select id="calendarSite" '+(calendarKindFilter==='other'?'disabled':'')+'>'+calendarSiteOptions(site,true)+'</select></div><div class="scope-field"><label for="calendarEquipment">설비</label><select id="calendarEquipment" '+(calendarKindFilter==='other'?'disabled':'')+'><option value="">전체 설비</option>'+devices.map(eq=>'<option value="'+e(eq.id)+'" '+(eq.id===calendarEquipmentFilter?'selected':'')+'>'+e((site?'':siteName(eq.site_id)+' · ')+calendarDeviceLabel(eq))+'</option>').join('')+'</select></div></section>'+
 (calendarError?'<div class="panel cal-feedback" role="alert"><span>'+e(calendarError)+'</span><button class="btn secondary small" type="button" data-cal-retry>다시 불러오기</button></div>':'')+
 (calendarCompletionMissing?'<div class="panel cal-feedback" role="status"><span>일정 완료 기능의 SQL 적용이 필요합니다. 기존 일정은 계속 사용 가능합니다.</span><button class="btn secondary small" type="button" data-cal-retry>다시 불러오기</button></div>':'')+
 '<div class="calendar-layout"><section class="panel calendar-panel"><div class="cal-header"><div class="cal-month-title"><h2>'+calendarMonthLabel(calendarMonth)+'</h2><span class="muted">'+(loading?'일정 불러오는 중…':calendarCountLabel(monthEvents))+'</span></div><div class="cal-nav"><button class="icon-btn cal-arrow" type="button" data-cal-prev aria-label="이전 달">‹</button><button class="btn secondary small" type="button" data-cal-today>오늘</button><button class="icon-btn cal-arrow" type="button" data-cal-next aria-label="다음 달">›</button></div></div><div class="cal-weekdays">'+'일월화수목금토'.split('').map((v,i)=>'<span class="'+(i===0?'sun':i===6?'sat':'')+'">'+v+'</span>').join('')+'</div><div class="cal-grid">'+grid+'</div>'+calendarCompletionLegend()+'</section>'+ 
 '<section class="panel cal-agenda"><div class="cal-agenda-header"><div><h2>'+e(calendarDayLabel(calendarSelected))+'</h2><p class="muted">'+(loading?'일정 불러오는 중…':calendarCountLabel(dayEvents))+'</p></div><button type="button" class="btn secondary small" data-cal-new '+(calendarSaving?'disabled':'')+'>'+ico('plus')+'추가</button></div><div class="cal-event-list">'+(loading?'<div class="empty">일정을 불러오는 중입니다.</div>':dayCards||'<div class="empty">등록된 일정이 없습니다.</div>')+'</div></section></div>';
}
async function calendarEnsureLoad(){
 if(!state||current!=='Calendar')return;
 calendarEnsureMonth();const key=calendarMonth;
 if(calendarLoadedKey===key||calendarPendingKey===key||calendarError)return;
 const epoch=++calendarEpoch,dates=calendarDates(key);
 calendarPendingKey=key;
 try{
  const payload={p_start:dates[0],p_end:dates[dates.length-1]};
  let rows,ready=false,missing=false;
  try{
   rows=await request('/rest/v1/rpc/setup_calendar_list_completion',payload);
   if(!Array.isArray(rows)||!rows.every(ev=>typeof ev.completed==='boolean'))throw Error('일정 완료 응답을 확인할 수 없습니다.');
   ready=true;
  }catch(ex){
   if(ex.status!==404)throw ex;
   rows=await request('/rest/v1/rpc/setup_calendar_list',payload);missing=true;
  }
  if(epoch!==calendarEpoch||!state)return;
  if(!Array.isArray(rows))throw Error('일정 응답을 확인할 수 없습니다.');
  calendarEvents=rows;calendarCompletionReady=ready;calendarCompletionMissing=missing;calendarLoadedKey=key;
 }catch(ex){
  if(epoch!==calendarEpoch||!state)return;
  calendarError=ex.message||'일정을 불러오지 못했습니다.';
 }finally{
  if(epoch===calendarEpoch){calendarPendingKey='';if(state&&current==='Calendar')render();}
 }
}
// Complete/uncomplete is deliberately separate from the content edit permission.
async function calendarToggleCompletion(id,completed,control=null){
 const event=calendarEvents.find(x=>x.id===id);
 if(!state||current!=='Calendar'||!calendarCompletionReady||!event||calendarSaving||typeof completed!=='boolean'){
  if(control&&event)control.checked=calendarCompleted(event);
  return;
 }
 if(completed===calendarCompleted(event))return;
 const op={id,version:event.version};calendarCompletionOp=op;calendarSaving=true;
 // Do not show the new checked state before the server confirms it.
 if(control)control.checked=calendarCompleted(event);
 render();
 try{
  const result=await request('/rest/v1/rpc/setup_calendar_complete',{p_id:id,p_version:event.version,p_completed:completed});
  if(calendarCompletionOp!==op||!state)return;
  if(!result||result.id!==id||result.completed!==completed)throw Error('완료 처리 응답을 확인할 수 없습니다. 새로고침 후 확인해 주세요.');
  calendarSaving=false;calendarCompletionOp=null;calendarResetData();if(current==='Calendar')render();
  showToast(completed?'일정을 완료 처리했습니다.':'일정을 미완료로 변경했습니다.');
 }catch(ex){
  if(calendarCompletionOp!==op||!state)return;
  calendarSaving=false;calendarCompletionOp=null;calendarResetData();if(current==='Calendar')render();
  showToast(ex.message||'일정 완료 상태를 저장하지 못했습니다.',true);
 }finally{
  if(calendarCompletionOp===op){calendarCompletionOp=null;calendarSaving=false;if(state&&current==='Calendar')render();}
 }
}
function calendarGoDate(date){
 if(date.slice(0,7)!==calendarMonth){calendarMonth=date.slice(0,7);calendarResetData()}
 calendarSelected=date;
 render();
}
function calendarEquipmentInput(site,selected='',legacy=null){
 const opts=calendarDeviceOptions(site);
 if(!site)return '<option value="">사업장을 먼저 선택하세요</option>';
 if(legacy?.equipment_id&&legacy.site_id===site&&!opts.some(x=>x.id===legacy.equipment_id))opts.push({id:legacy.equipment_id,site_id:site,line:legacy.line,model:legacy.model,eqid:legacy.eqid,legacy:true});
 return '<option value="">'+(opts.length?'설비 선택 안 함':'설비 미지정 (등록된 설비 없음)')+'</option>'+opts.map(eq=>'<option value="'+e(eq.id)+'" '+(eq.id===selected?'selected':'')+'>'+e(calendarDeviceLabel(eq)+(eq.legacy?' (기존 일정)':''))+'</option>').join('');
}
function calendarModal(ev=null,mode='save'){
 if(!state||calendarSaving||ev&&!ev.can_edit)return;
 calendarEdit={event:ev,mode};
 const dialog=$('#calendarDialog'),submit=$('#calendarSubmit');
 $('#calendarDialogError').textContent='';
 $('#calendarDialogTitle').textContent=mode==='delete'?'일정 삭제':ev?'일정 수정':'새 일정 등록';
 submit.textContent=mode==='delete'?'삭제':'저장';submit.className='btn '+(mode==='delete'?'danger':'primary');
 if(mode==='delete'){
  $('#calendarDialogFields').innerHTML='<div class="form-field full"><p>다음 일정을 삭제하시겠습니까?</p><strong>'+e(ev.title)+'</strong><p class="muted">'+e(ev.event_date+' · '+calendarEventDetail(ev))+'</p></div>';
 }else{
  let kind=ev?(calendarIsOther(ev)?'other':'site'):(calendarKindFilter==='other'?'other':'site');
  let site=ev?.site_id||(siteIsActive(calendarSite())?calendarSite():''),device=ev?(ev.equipment_id||''):calendarEquipmentFilter;
  if(!site&&device){const match=calendarDeviceOptions('').find(x=>x.id===device);site=match?.site_id||''}
  if(!site||kind==='other'){site='';device='';}
  const eventDate=ev?.event_date||calendarSelected||today();
  $('#calendarDialogFields').innerHTML=
   '<div class="form-field full"><label for="calendarFieldKind">업무 구분</label><select id="calendarFieldKind" name="work_type"><option value="site" '+(kind==='site'?'selected':'')+'>사업장 업무</option><option value="other" '+(kind==='other'?'selected':'')+'>기타 업무</option></select></div>'+
   '<div id="calendarSiteFields" class="form-field full"><label for="calendarFieldSite">사업장 <span>*</span></label><select id="calendarFieldSite" name="site_id" required>'+calendarSiteOptions(site)+'</select><label for="calendarFieldEquipment">설비 (선택)</label><select id="calendarFieldEquipment" name="equipment_id">'+calendarEquipmentInput(site,device,ev)+'</select></div>'+
   '<div class="form-field full" id="calendarOtherFields"><label for="calendarFieldCategory">업무 유형 *</label><select name="category" id="calendarFieldCategory">'+calendarCategories.map(c=>'<option value="'+e(c)+'" '+(ev?.category===c?'selected':'')+'>'+e(c)+'</option>').join('')+'</select></div>'+
   '<div class="form-field full"><label for="calendarFieldTitle">일정명 <span>*</span></label><input id="calendarFieldTitle" name="title" maxlength="160" required placeholder="예: 설비 셋업 점검" value="'+e(ev?.title||'')+'"></div>'+
   '<div class="form-field full"><label for="calendarFieldDate">날짜 <span>*</span></label><input id="calendarFieldDate" type="date" name="event_date" min="1900-01-01" max="9999-12-31" value="'+e(eventDate)+'" required></div>'+
   '<div class="form-field full"><label for="calendarFieldNote">비고</label><textarea id="calendarFieldNote" name="note" rows="4" maxlength="2000" placeholder="필요한 내용을 입력하세요">'+e(ev?.note||'')+'</textarea></div>';
  calendarUpdateKind();
 }
 dialog.showModal();
}
function calendarUpdateKind(){
 const other=$('#calendarFieldKind').value==='other';
 $('#calendarSiteFields').hidden=other;$('#calendarOtherFields').hidden=!other;
 $('#calendarFieldSite').required=!other;$('#calendarFieldSite').disabled=other;
 $('#calendarFieldEquipment').required=false;$('#calendarFieldEquipment').disabled=other;
 $('#calendarFieldCategory').required=other;$('#calendarFieldCategory').disabled=!other;
}
function calendarClose(){if(!calendarSaving){const dialog=$('#calendarDialog');if(dialog.open)dialog.close();calendarEdit=null;}}
function calendarInit(){
 $('#main').addEventListener('click',ev=>{
  if(current!=='Calendar'||!state)return;
  const b=ev.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-cal-prev')||b.hasAttribute('data-cal-next')){
   calendarGoDate(calendarDateISO(calendarMonthDate(calendarMonth,b.hasAttribute('data-cal-prev')?-1:1)));
  }else if(b.hasAttribute('data-cal-today'))calendarGoDate(today());
  else if(b.hasAttribute('data-cal-day'))calendarGoDate(b.dataset.calDay);
  else if(b.hasAttribute('data-cal-new'))calendarModal();
  else if(b.dataset.calEdit){const item=calendarEvents.find(x=>x.id===b.dataset.calEdit);if(item)calendarModal(item)}
  else if(b.dataset.calDelete){const item=calendarEvents.find(x=>x.id===b.dataset.calDelete);if(item)calendarModal(item,'delete')}
  else if(b.hasAttribute('data-cal-retry')){calendarResetData();render()}
 });
 $('#main').addEventListener('change',ev=>{
  if(current!=='Calendar'||!state)return;
  if(ev.target.dataset.calComplete){calendarToggleCompletion(ev.target.dataset.calComplete,ev.target.checked,ev.target);return;}
  if(ev.target.id==='calendarKind'){calendarKindFilter=ev.target.value;scopeSite='';scopeLine='';calendarEquipmentFilter='';render();return;}
  if(ev.target.id==='calendarRegion'){scopeRegion=ev.target.value;scopeSite='';scopeLine='';calendarEquipmentFilter='';render();return;}
  if(ev.target.id==='calendarSite'){scopeSite=ev.target.value;scopeLine='';calendarEquipmentFilter='';render()}
  if(ev.target.id==='calendarEquipment'){calendarEquipmentFilter=ev.target.value;render()}
 });
 $('#calendarDialogFields').addEventListener('change',ev=>{
  if(ev.target.id==='calendarFieldKind')calendarUpdateKind();
  if(ev.target.id==='calendarFieldSite')$('#calendarFieldEquipment').innerHTML=calendarEquipmentInput(ev.target.value,'',calendarEdit?.event);
 });
 $('#calendarClose').onclick=$('#calendarCancel').onclick=calendarClose;
 $('#calendarDialog').addEventListener('cancel',ev=>{if(calendarSaving)ev.preventDefault();else calendarEdit=null;});
 $('#calendarForm').addEventListener('submit',async ev=>{
  ev.preventDefault();if(calendarSaving||!calendarEdit||!state)return;
  const edit=calendarEdit,old=edit.event,action=edit.mode==='delete'?'delete':old?'update':'create';
  const payload=action==='delete'?null:Object.fromEntries(new FormData(ev.target));
  if(payload){if(payload.work_type==='other'){payload.site_id='';payload.equipment_id='';}else payload.category='';payload.title=payload.title.trim();payload.note=payload.note.trim();if(!payload.title){$('#calendarDialogError').textContent='일정명을 입력해 주세요.';return}}
  calendarSaving=true;$('#calendarSubmit').disabled=true;$('#calendarDialogError').textContent='';
  try{
   const r=await request('/rest/v1/rpc/setup_calendar_save',{p_action:action,p_id:old?.id||null,p_version:old?.version||null,p_event:payload});
   if(!state||calendarEdit!==edit)return;
   calendarSaving=false;calendarClose();calendarResetData();
   if(action!=='delete'&&r?.event_date){
    scopeSite=payload.site_id;if(scopeSite&&!siteInRegion(scopeSite))scopeRegion=siteRegion(scopeSite);scopeLine='';calendarEquipmentFilter='';calendarKindFilter=payload.work_type==='other'?'other':calendarKindFilter==='other'?'site':calendarKindFilter;calendarSelected=r.event_date;calendarMonth=r.event_date.slice(0,7);
   }
   render();showToast(action==='delete'?'일정을 삭제했습니다.':'일정을 저장했습니다.');
  }catch(ex){if(calendarEdit===edit)$('#calendarDialogError').textContent=ex.message;}
  finally{calendarSaving=false;$('#calendarSubmit').disabled=false;}
 });
}

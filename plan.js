// Independent Set-Up Plan. Progress remains the single source of truth for completion.
let planKey='',planData=null,planLoading=false,planError='',planSaving=false,planGeneration=0;
function planClear(){planGeneration++;planKey='';planData=null;planLoading=false;planError='';planSaving=false;}
function planSelected(){const visible=scopeRows('Equipment',state.data.Equipment);return visible.find(x=>x.id===equipmentId)||visible[0];}
function planTasks(eq){return state.lists.progressGroups.flatMap(([group])=>groupTasks(state.data,eq,group));}
function planWorkDates(t, data=planData){return [...new Set((data?.checks||[]).filter(c=>c.task_id===t.id).map(c=>c.date))].sort();}
function planFinal(eq,t){return state.data.Progress[eq.id+'|'+t.id]||'';}
function planAxes(eq,tasks,data=planData){
 const set=new Set(data?.dates||[]);
 for(const t of tasks){const start=taskStart(state.data,eq,t);if(start)set.add(start);const p=data?.items?.[t.id];for(const d of p?.dates||[])set.add(d);for(const d of planWorkDates(t,data))set.add(d);const old=planFinal(eq,t);if(old)set.add(old);}
 return [...set].sort();
}
function planTargetDays(eq,tasks,data=planData){
 const n=data?.target_days;
 if(Number.isInteger(n)&&n>=1&&n<=366)return n;
 const planned=new Set(tasks.flatMap(t=>data?.items?.[t.id]?.dates||[])).size;
 return Math.min(366,planned||30);
}
function planDayAxes(eq,tasks,data=planData){
 const dates=planAxes(eq,tasks,data),target=planTargetDays(eq,tasks,data);
 return dates.concat(Array(Math.max(0,target-dates.length)).fill(''));
}
function planOwned(eq,t,data=planData){return Boolean(planFinal(eq,t)&&data?.owned?.[t.id]===planFinal(eq,t));}
function planStats(eq,tasks,data=planData){
 const work=new Set(tasks.flatMap(t=>planWorkDates(t,data))),planned=new Set(tasks.flatMap(t=>data?.items?.[t.id]?.dates||[]));
 return {work:work.size,planned:planned.size,done:tasks.filter(t=>planFinal(eq,t)).length,late:tasks.filter(t=>!planFinal(eq,t)&&data?.items?.[t.id]?.end&&data.items[t.id].end<today()).length};
}
function planPage(){
 const eq=planSelected(),base=header('Set-Up Plan','실제 작업일 체크와 완료 처리를 구분하여 기존 작업 진행 현황에 반영합니다.','','SET-UP PLAN');
 if(!eq)return base+'<section class="panel empty">선택한 범위에 등록된 설비가 없습니다.</section>';
 equipmentId=eq.id;
 const select='<section class="panel plan-toolbar"><div class="task-selection"><strong>설비 선택</strong><select id="planEquipment" class="select-control">'+scopeRows('Equipment',state.data.Equipment).map(x=>'<option value="'+e(x.id)+'" '+(x.id===eq.id?'selected':'')+'>'+e(siteName(rowSite('Equipment',x))+' · '+x.line+' · '+x.model+' · '+x.eqid)+'</option>').join('')+'</select><a class="btn secondary" href="#Progress">작업 진행 현황</a><button class="btn secondary" data-plan-refresh>새로고침</button></div></section>';
 if(planKey!==eq.id||planLoading||!planData)return base+select+'<section class="panel empty">'+(planError&&planKey===eq.id?e(planError):'Plan 데이터를 불러오는 중입니다.')+'</section>';
 const tasks=planTasks(eq),data=planData,axes=planDayAxes(eq,tasks),stats=planStats(eq,tasks),target=planTargetDays(eq,tasks),knownDates=axes.filter(Boolean).length;
 const checkedDays=new Set(tasks.flatMap(t=>planWorkDates(t))),actualDays=[...checkedDays].sort(),checkMap=new Map(data.checks.map(c=>[c.task_id+'|'+c.date,c]));
 const pending=planSaving?' disabled':'';
 const targetForm=canManageMaster(state.user)?'<form id="planTargetForm"><div><label for="planTargetDays">계획 작업일수</label><input id="planTargetDays" type="number" min="1" max="366" step="1" value="'+target+'" required'+pending+'></div><button type="submit" class="btn primary"'+pending+'>일수 저장</button></form>':'<div><label>계획 작업일수</label><strong>'+target+'일</strong></div>';
 const controls='<section class="panel plan-toolbar"><div class="plan-actions">'+targetForm+'<button type="button" class="btn secondary" data-plan-export'+pending+'>Plan 엑셀 다운로드</button><form id="planDateForm"><label for="planDate">작업 날짜 추가</label><input id="planDate" type="date" value="'+today()+'" required'+pending+'><button type="submit" class="btn primary"'+pending+'>날짜 추가</button></form>'+(state.user.admin?'<div><label for="planFile">Plan 엑셀 등록 / 갱신</label><input id="planFile" type="file" accept=".xlsx"'+pending+'></div>':'')+'</div><p class="muted">파란색: 계획 · 초록색: 실제 체크 · 주황색: 기존 완료일 (작업일수 미확인). 완료를 해제하면 Plan에서 생성한 완료일만 해제됩니다.</p>'+(knownDates>target?'<p class="plan-late">등록된 날짜가 목표 일수보다 많아 기존 날짜 '+knownDates+'개를 모두 표시합니다. 기록은 삭제되지 않습니다.</p>':'')+'<p class="muted">날짜가 없는 Day 열에서 날짜를 지정하거나 작업 날짜 추가를 사용하세요. 날짜는 시간순 정렬됩니다. 실제 날짜 수정은 체크와 Plan 소유 완료일을 이동하며 기존 계획 일정은 유지합니다.</p></section>';
 const table='<section class="panel plan-panel"><div class="panel-head"><div><h2>설비별 Set-Up 일정표</h2><p>날짜별로 실제 작업을 체크한 후 완료 체크를 선택하세요.</p></div><span class="muted">'+tasks.length+'개 작업</span></div><div class="plan-scroll" tabindex="0"><table class="plan-table"><thead><tr><th class="plan-sticky">세부 작업</th><th>작업 주체</th><th>계획 시작</th><th>계획 종료</th><th>작업 시작일</th><th>작업일수</th><th>최종 작업일</th><th>완료</th>'+axes.map((d,i)=>'<th class="plan-day"><small>Day '+(i+1)+'</small>'+(d?'<input type="date" data-plan-edit-date="'+e(d)+'" value="'+e(d)+'" aria-label="Day '+(i+1)+' 날짜 수정"'+(isHandedOver(state.data,eq.id)?' disabled':pending)+'>'+(checkedDays.has(d)?'<span class="plan-actual-index">실제 '+(actualDays.indexOf(d)+1)+'일</span>':''):'<input type="date" data-plan-slot aria-label="Day '+(i+1)+' 날짜 지정"'+pending+'>')+'</th>').join('')+'</tr></thead><tbody>'+state.lists.progressGroups.map(([g])=>{
  const rows=tasks.filter(t=>t.group===g);if(!rows.length)return '';
  return '<tr class="plan-group"><th class="plan-sticky">'+e(g)+'</th><td colspan="'+(7+axes.length)+'">'+rows.filter(t=>planFinal(eq,t)).length+' / '+rows.length+' 완료</td></tr>'+rows.map(t=>{
   const p=data.items?.[t.id]||{},work=planWorkDates(t),last=work.at(-1)||'',completed=planFinal(eq,t),owned=planOwned(eq,t),legacy=completed&&!owned;
   const latest=completed||last,late=!completed&&p.end&&p.end<today();
   return '<tr><td class="plan-sticky"><span class="muted">'+e(t.code)+'</span><strong>'+e(t.task)+'</strong>'+(late?'<small class="plan-late">일정 지연</small>':'')+'</td><td>'+e(p.owner||'—')+'</td><td>'+e(p.start||'—')+'</td><td>'+e(p.end||'—')+'</td><td><input type="date" data-plan-start="'+e(t.id)+'" value="'+e(taskStart(state.data,eq,t))+'" aria-label="'+e(t.task)+' 작업 시작일"'+(planSaving||isHandedOver(state.data,eq.id)?' disabled':'')+'></td><td>'+work.length+'일'+(legacy&&!work.length?'<small class="muted">미확인</small>':'')+'</td><td>'+e(latest||'—')+(completed?'<small class="muted">'+(legacy?'기존 완료':'Plan 완료')+'</small>':'')+(completed?progressAuthor(eq.id+'|'+t.id):'')+'</td><td><label class="plan-complete"><input type="checkbox" data-plan-complete="'+e(t.id)+'" '+(completed?'checked':'')+' '+(legacy||planSaving||(!completed&&!work.length)?'disabled':'')+' aria-label="'+e(t.task)+' 완료"> '+(completed?'완료':last?'진행 중':'대기')+'</label></td>'+axes.map(d=>{
    if(!d)return '<td class="plan-cell plan-unassigned">—</td>';
    const c=checkMap.get(t.id+'|'+d),planned=p.dates?.includes(d),inherited=legacy&&d===completed;
    return '<td class="plan-cell '+(c?'plan-work':inherited?'plan-legacy':planned?'plan-planned':'')+'"><label title="'+e((c?'체크: '+c.by:inherited?'기존 완료일 (실제 작업일 확인 필요)':planned?'계획 작업일':'실제 작업일 체크'))+'"><input type="checkbox" data-plan-task="'+e(t.id)+'" data-plan-day="'+e(d)+'" aria-label="'+e(t.task+' '+d+' 작업일')+'" '+(c?'checked':'')+' '+(planSaving||owned||d>today()||(completed&&d>completed)?'disabled':'')+'>'+(inherited?'<span>완료</span>':'')+'</label></td>';
   }).join('')+'</tr>';
  }).join('');
 }).join('')+'</tbody></table></div>'+(!axes.length?'<p class="empty">작업 날짜를 추가하거나 Plan 엑셀을 등록하세요. 기존 완료일은 자동으로 표시됩니다.</p>':'')+'</section>';
 const unlinked=Object.entries(state.data.Progress).filter(([key,value])=>key.startsWith(eq.id+'|')&&value&&!state.data.Work_List.some(t=>key===eq.id+'|'+t.id&&t.model===eq.model));
 const legacyPanel=unlinked.length?'<section class="panel plan-toolbar"><h3>기존 완료 기록 (연결할 작업 없음)</h3><p class="muted">원본 빈 작업행 또는 현재 작업 목록에 없는 기록은 수정하지 않고 표시합니다.</p>'+unlinked.map(([key,value])=>'<p>'+e(key.slice(eq.id.length+1))+' · '+e(value)+progressAuthor(key)+'</p>').join('')+'</section>':'';
 return base+select+'<div class="stats plan-stats">'+stat('계획 작업일',target+'일','지정 '+knownDates+'일 · 계획표 '+axes.length+'열','calendar')+stat('실제 작업일',stats.work+'일','중복 날짜 제외 · 체크 기준','check')+stat('작업 완료',stats.done+' / '+tasks.length,pct(stats.done,tasks.length),'chart')+stat('일정 지연',stats.late+'건','미완료 · 계획 종료일 초과','info')+'</div>'+controls+table+legacyPanel;
}
function planEnsureLoad(){
 if(current!=='Plan'||!state||planSaving)return;const eq=planSelected();if(!eq)return;
 if(planKey===eq.id&&(planLoading||planData||planError))return;
 const token=++planGeneration;planKey=eq.id;planData=null;planError='';planLoading=true;
 request('/rest/v1/rpc/setup_plan_get_v2',{p_equipment_id:eq.id}).then(r=>{
  if(token!==planGeneration||!state)return;
  planData=r;setState(normalize(r.state));planError='';
 }).catch(ex=>{if(token===planGeneration)planError=ex.status===404?'Set-Up Plan SQL을 먼저 등록해 주세요.':ex.message;}).finally(()=>{if(token===planGeneration){planLoading=false;if(current==='Plan')render();}});
}
async function planChange(action,task=null,date=null,checked=null,items=null,targetDays=null,axisDates=null){
 if(planSaving||busy||!state||!planData)throw Error('저장 중이거나 Plan 데이터를 불러오는 중입니다.');
 const eq=planSelected();if(!eq||eq.id!==planKey)throw Error('설비를 다시 선택해 주세요.');
 const token=planGeneration;planSaving=true;render();
 try{
  const r=await request('/rest/v1/rpc/setup_plan_change_v2',{p_equipment_id:eq.id,p_revision:state.revision,p_version:planData.version,p_action:action,p_task_id:task,p_date:date,p_checked:checked,p_items:items,p_target_days:targetDays,p_axis_dates:axisDates});
  if(token!==planGeneration||!state)return;
  planData=r;setState(normalize(r.state));showToast('Set-Up Plan을 저장했습니다.');
 }catch(ex){if(token===planGeneration){showToast(ex.message,true);planData=null;planError='';planKey='';} }
 finally{if(token===planGeneration){planSaving=false;if(state)render();}}
}
function planReload(){if(planSaving)return;planClear();render();}
// Read a standard .xlsx ZIP without external libraries or uploading workbook bytes.
async function planUnzip(buffer){
 const v=new DataView(buffer),bytes=new Uint8Array(buffer),decoder=new TextDecoder();let end=-1;
 if(bytes.length>15*1024*1024)throw Error('15MB 이하의 Plan 파일을 선택하세요.');
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break;}
 if(end<0)throw Error('정상적인 .xlsx 파일이 아닙니다.');
 let pos=v.getUint32(end+16,true),count=v.getUint16(end+10,true);const entries=new Map();
 if(count>2000)throw Error('지원하지 않는 엑셀 파일입니다.');
 for(let i=0;i<count;i++){
  if(pos+46>bytes.length||v.getUint32(pos,true)!==0x02014b50)throw Error('엑셀 압축 구조를 확인하세요.');
  const flags=v.getUint16(pos+8,true),method=v.getUint16(pos+10,true),compressed=v.getUint32(pos+20,true),size=v.getUint32(pos+24,true),n=v.getUint16(pos+28,true),extra=v.getUint16(pos+30,true),comment=v.getUint16(pos+32,true),off=v.getUint32(pos+42,true);
  const name=decoder.decode(bytes.slice(pos+46,pos+46+n));entries.set(name,{flags,method,compressed,size,off});pos+=46+n+extra+comment;
 }
 return async name=>{
  const ent=entries.get(name);if(!ent)throw Error('엑셀 구성 항목을 찾을 수 없습니다: '+name);
  if(ent.flags&1||ent.size>8*1024*1024||ent.off+30>bytes.length||v.getUint32(ent.off,true)!==0x04034b50)throw Error('지원하지 않는 엑셀 구성입니다.');
  const start=ent.off+30+v.getUint16(ent.off+26,true)+v.getUint16(ent.off+28,true);
  if(start+ent.compressed>bytes.length)throw Error('엑셀 데이터가 손상되었습니다.');
  const part=bytes.slice(start,start+ent.compressed);if(ent.method===0){if(part.length!==ent.size)throw Error('엑셀 데이터 오류');return decoder.decode(part);}
  if(ent.method!==8)throw Error('지원하지 않는 엑셀 압축 형식입니다.');
  const reader=new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let total=0,out='';
  while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>ent.size||total>8*1024*1024){await reader.cancel();throw Error('엑셀 데이터가 너무 큽니다.');}out+=decoder.decode(value,{stream:true});}
  if(total!==ent.size)throw Error('엑셀 데이터 오류');return out+decoder.decode();
 };
}
function planXML(xml){const doc=new DOMParser().parseFromString(xml,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw Error('엑셀 XML 형식이 올바르지 않습니다.');return doc;}
const planElements=(doc,name)=>[...doc.getElementsByTagNameNS('*',name)];
function planExcelDate(value){
 if(!value)return '';
 if(/^\d+(?:\.0+)?$/.test(value)){const n=Number(value);if(n<2||n>2958465)throw Error('날짜 값 오류');return new Date(Date.UTC(1899,11,30)+n*86400000).toISOString().slice(0,10);}
 if(dateValid(value))return value;
 throw Error('Excel 날짜 형식을 확인하세요: '+value);
}
const planNorm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\-\u2010-\u2015]/g,'').trim();
function planMatchRows(raw,eq,tasks){
 if(planNorm(raw.model)!==planNorm(eq.model)||planNorm(raw.eqid)!==planNorm(eq.eqid))throw Error('엑셀의 모델/EQID가 선택한 설비와 다릅니다.');
 if(raw.factory&&planNorm(raw.factory)!==planNorm(eq.line))throw Error('엑셀 Factory와 선택한 설비 라인이 다릅니다.');
 const items={},mismatches=[],mapped=new Set();
 for(const row of raw.rows){
  const group=String(row.group).replace(/Perfomance/i,'Performance');
  const groupTasks=tasks.filter(t=>planNorm(t.group)===planNorm(group)),codeMatches=groupTasks.filter(t=>t.code===row.code||t.code.endsWith('-'+row.code)),nameMatches=groupTasks.filter(t=>planNorm(t.task)===planNorm(row.name));
  if(codeMatches.length>1||(!codeMatches.length&&nameMatches.length!==1)|| (codeMatches.length===1&&nameMatches.length===1&&codeMatches[0].id!==nameMatches[0].id))throw Error('작업코드 '+row.code+' ('+row.name+')을 기존 작업 목록에 정확하게 연결할 수 없습니다.');
  const t=codeMatches[0]||nameMatches[0];if(mapped.has(t.id))throw Error('중복 작업 연결: '+row.code);mapped.add(t.id);
  if(!codeMatches.length||planNorm(t.task)!==planNorm(row.name))mismatches.push(row.code+' '+row.name+' → '+t.code+' '+t.task);
  if(row.start&&row.end)items[t.id]={owner:row.owner,start:row.start,end:row.end,dates:row.dates};
 }
 if(!raw.rows.length)throw Error('등록할 작업이 없습니다.');
 return {items,mismatches};
}
async function planReadWorkbook(file){
 const unzip=await planUnzip(await file.arrayBuffer()),wb=planXML(await unzip('xl/workbook.xml')),rels=planXML(await unzip('xl/_rels/workbook.xml.rels'));
 const props=planElements(wb,'workbookPr')[0];if(['1','true'].includes(props?.getAttribute('date1904')))throw Error('1904 날짜 체계 엑셀은 지원하지 않습니다.');
 const sheets=planElements(wb,'sheet');if(sheets.length!==1)throw Error('설비별 1개 시트 Plan 파일만 등록할 수 있습니다.');
 const rid=sheets[0].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||sheets[0].getAttribute('r:id');
 const rel=planElements(rels,'Relationship').find(r=>r.getAttribute('Id')===rid);let target=rel?.getAttribute('Target')||'';
 target=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');
 if(!/^xl\/worksheets\/[^/]+\.xml$/.test(target))throw Error('지원하지 않는 워크시트 구조입니다.');
 const doc=planXML(await unzip(target));let shared=[];
 const sharedRel=planElements(rels,'Relationship').find(r=>r.getAttribute('Type')?.endsWith('/sharedStrings'));
 if(sharedRel)shared=planElements(planXML(await unzip('xl/sharedStrings.xml')),'si').map(x=>planElements(x,'t').map(n=>n.textContent).join(''));
 const cells=new Map(),styleIds=new Map(),actualOnlyStyles=new Set();
 const styleRel=planElements(rels,'Relationship').find(r=>r.getAttribute('Type')?.endsWith('/styles'));
 if(styleRel){
  const st=planXML(await unzip('xl/styles.xml')),fills=planElements(st,'fills')[0],xfs=planElements(st,'cellXfs')[0];
  const colors=fills?planElements(fills,'fill').map(f=>planElements(f,'fgColor')[0]?.getAttribute('rgb')?.toUpperCase().slice(-6)||''):[];
  if(xfs)planElements(xfs,'xf').forEach((x,i)=>{if(['D9F2E6','FBE8CB'].includes(colors[Number(x.getAttribute('fillId'))]))actualOnlyStyles.add(i);});
 }
 for(const cell of planElements(doc,'c')){
  const ref=cell.getAttribute('r'),type=cell.getAttribute('t'),v=planElements(cell,'v')[0]?.textContent||'';
  let value=type==='s'?shared[Number(v)]||'':type==='inlineStr'?planElements(cell,'t').map(x=>x.textContent).join(''):v;cells.set(ref,String(value||'').trim());styleIds.set(ref,Number(cell.getAttribute('s')||0));
 }
 const get=r=>cells.get(r)||'';
 if(!get('C4')||!get('C5')||!get('C6')||!/^1\s*day$/i.test(get('K11')))throw Error('첨부 Plan과 동일한 C4~C6 설비 정보 및 K11 Day 순번 양식을 사용하세요.');
 const cols=[];for(let i=11;i<377;i++){if(!new RegExp('^'+(i-10)+'\\s*day$','i').test(get(col(i)+'11')))break;cols.push(col(i));}
 const dayCount=cols.length;
 if(dayCount===366&&/^367\s*day$/i.test(get(col(377)+'11')))throw Error('366일을 초과하는 일정표는 등록할 수 없습니다. 원본 기록은 유지됩니다.');
 const targetMatch=get('C8').match(/^(\d+)\s*일?$/);
 const targetDays=targetMatch?Number(targetMatch[1]):dayCount;
 if(!Number.isInteger(targetDays)||targetDays<1||targetDays>366)throw Error('셋업 예정소요일은 1~366일이어야 합니다.');
 const axisDates=[...new Set(cols.map(c=>planExcelDate(get(c+'9'))).filter(Boolean))].sort();
 let group='',rows=[],actualPresent=false;
 for(let r=12;r<=1000;r++){
  if(get('B'+r))group=get('B'+r);const code=get('C'+r),name=get('D'+r);if(!code&&!name)continue;
  if(!code||!name||!group)throw Error('작업 코드 또는 항목 누락: '+r+'행');
  const start=planExcelDate(get('F'+r)),end=planExcelDate(get('G'+r)),dates=[...new Set(cols.filter(c=>!actualOnlyStyles.has(styleIds.get(c+r))).map(c=>planExcelDate(get(c+r))).filter(Boolean))].sort();
  if((start||end||dates.length)&&(!start||!end||start>end||dates.some(d=>d<start||d>end)))throw Error('계획일을 확인하세요: '+r+'행');
  if(get('H'+r)||get('I'+r)||get('J'+r))actualPresent=true;
  rows.push({group,code,name,owner:get('E'+r),start,end,dates});
 }
 return {model:get('C4'),eqid:get('C5'),factory:get('C6'),rows,actualPresent,targetDays,axisDates};
}
function planInit(){
 $('#main').addEventListener('click',ev=>{
  if(current!=='Plan')return;const b=ev.target.closest('button');
  if(b?.hasAttribute('data-plan-refresh'))planReload();
  if(b?.hasAttribute('data-plan-export'))planDownload().catch(ex=>showToast(ex.message,true));
 });
 $('#main').addEventListener('submit',async ev=>{
  if(current!=='Plan'||!['planDateForm','planTargetForm'].includes(ev.target.id))return;ev.preventDefault();
  try{
   if(ev.target.id==='planTargetForm'){
    if(!canManageMaster(state.user))throw Error('기준 정보 관리 권한이 필요합니다.');
    const n=Number($('#planTargetDays').value);
    if(!Number.isInteger(n)||n<1||n>366)throw Error('계획 작업일수는 1~366일로 입력하세요.');
    await planChange('target',null,null,null,null,n);
   }else await planChange('date',null,$('#planDate').value);
  }catch(ex){showToast(ex.message,true);}
 });
 $('#main').addEventListener('change',async ev=>{
  if(current!=='Plan')return;const t=ev.target;
  try{
   if(t.id==='planEquipment'){if(planSaving){render();return;}equipmentId=t.value;planReload();}
   else if(t.hasAttribute('data-plan-slot')){if(t.value)await planChange('date',null,t.value);}
   else if(t.dataset.planEditDate){if(t.value&&t.value!==t.dataset.planEditDate){if(window.confirm('기존 실제 체크와 Plan 소유 완료일을 새 날짜로 이동할까요?'))await planChange('move_date',null,t.dataset.planEditDate,null,{new_date:t.value});else render();}}
   else if(t.dataset.planStart){await planChange('start',t.dataset.planStart,t.value||null);}
   else if(t.dataset.planTask){const check=t.checked;t.checked=!check;await planChange('check',t.dataset.planTask,t.dataset.planDay,check);}
   else if(t.dataset.planComplete){
    const check=t.checked;t.checked=!check;
    if(!check&&!window.confirm('Plan에서 처리한 작업 완료일을 해제할까요? 체크한 실제 작업일은 유지됩니다.'))return;
    await planChange('complete',t.dataset.planComplete,null,check);
   }else if(t.id==='planFile'&&t.files?.[0]){
    if(!state.user.admin||planSaving||!planData)return;
    const eq=planSelected(),token=planGeneration,file=t.files[0];const raw=await planReadWorkbook(file);
    if(token!==planGeneration||current!=='Plan'||planSelected()?.id!==eq.id)return;
    const mapping=planMatchRows(raw,eq,state.lists.progressGroups.flatMap(([group])=>allGroupTasks(state.data,eq,group)));
    const message='계획 작업일수 '+raw.targetDays+'일 및 '+Object.keys(mapping.items).length+'개 작업의 계획을 등록합니다. 기존 완료일과 실제 작업일 체크는 변경하지 않습니다.'+(mapping.mismatches.length?'\n\n작업코드 또는 작업명 차이가 있는 연결을 확인하세요:\n'+mapping.mismatches.join('\n'):'')+(raw.actualPresent?'\n\n엑셀 실제 작업일/진행률은 가져오지 않습니다.':'')+'\n\n등록할까요?';
    if(window.confirm(message))await planChange('import',null,null,null,mapping.items,raw.targetDays,raw.axisDates);
    else t.value='';
   }
  }catch(ex){showToast(ex.message,true);if(state)render();}
 });
}

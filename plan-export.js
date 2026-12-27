// Browser-side native xlsx export, using the source Plan's style/theme and layout.
// All cells are generated from the selected equipment's current authorized snapshot.
const PLAN_XLSX_NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const PLAN_XLSX_REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PLAN_XLSX_PKG='http://schemas.openxmlformats.org/package/2006/relationships';
const PLAN_XLSX_CT='http://schemas.openxmlformats.org/package/2006/content-types';
const planXlsxDate=d=>d&&dateValid(d)?Number(serial(d)):null;
const planXlsxText=v=>esc(String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,''));
function planExportCell(c,r,v,style=0){
 const ref=col(c)+r,head='<c r="'+ref+'" s="'+style+'"';
 if(v===null||v===undefined||v==='')return head+'/>';
 if(typeof v==='number'&&Number.isFinite(v))return head+'><v>'+v+'</v></c>';
 return head+' t="inlineStr"><is><t xml:space="preserve">'+planXlsxText(v)+'</t></is></c>';
}
function planBuildWorkbook(eq,tasks,data,snapshot){
 const progress=snapshot.data.Progress||{},items=data.items||{},checks=data.checks||[];
 const done=t=>progress[eq.id+'|'+t.id]||'',work=t=>[...new Set(checks.filter(c=>c.task_id===t.id).map(c=>c.date))].sort();
 const dateset=new Set(data.dates||[]);
 for(const t of tasks){const actualStart=taskStart(snapshot.data,eq,t);if(actualStart)dateset.add(actualStart);for(const d of items[t.id]?.dates||[])dateset.add(d);for(const d of work(t))dateset.add(d);if(done(t))dateset.add(done(t));}
 const dates=[...dateset].filter(d=>dateValid(d)).sort(),target=planTargetDays(eq,tasks,data);
 const axes=dates.concat(Array(Math.max(0,target-dates.length)).fill(''));
 const lastDay=10+axes.length,countCol=lastDay+1,finalCol=countCol+1,lastCol=col(finalCol),countLetter=col(countCol),lastDayCol=col(lastDay);
 const checkedDays=new Set(tasks.flatMap(work));const rows=[],merges=[];
 const addRow=(r,cells,height=17.25)=>rows.push('<row r="'+r+'" ht="'+height+'" customHeight="1">'+cells.join('')+'</row>');
 const c=(r,n,v,style)=>planExportCell(n,r,v,style);
 const merge=range=>merges.push(range);
 addRow(2,[c(2,2,eq.line+' '+eq.model+' Set-up schedule',120),c(2,3,'',121),c(2,4,'',122)],27.75);merge('B2:D2');
 const headerRows=[['Tool name',eq.model],['EQID',eq.eqid],['Factory',eq.line],['반입 일자',planXlsxDate(eq.delivery)],['셋업 예정소요일',target+'일']];
 headerRows.forEach(([label,value],i)=>{
  const r=i+4, row=[c(r,2,label,4),c(r,3,value,r===7?118:119),c(r,4,'',119)];merge('C'+r+':D'+r);
  if(r===4){row.push(c(r,6,'계획',PLAN_EXPORT_XF.legend_plan),c(r,7,'실제',PLAN_EXPORT_XF.legend_actual),c(r,8,'계획+실제',PLAN_EXPORT_XF.legend_both),c(r,9,'기존 완료',PLAN_EXPORT_XF.legend_legacy),c(r,10,'계획+기존 완료',PLAN_EXPORT_XF.legend_planlegacy));}
  if(r===5){row.push(c(r,6,'전체 실제 작업일수',4),c(r,8,checkedDays.size+'일',119));merge('F5:G5');merge('H5:I5');row.push(c(r,10,'실제 체크 기준',119));}
  if(r===6){row.push(c(r,6,'기존 완료일만 있는 항목의 실제 작업일수는 미확인',119));merge('F6:J6');}
  if(r===7&&dates.length>target){row.push(c(r,6,'목표 일수를 초과한 기존 날짜도 모두 유지',119));merge('F7:J7');}
  addRow(r,row);
 });
 addRow(9,axes.map((d,i)=>c(9,11+i,planXlsxDate(d),5)));
 const head=[c(10,2,'대항목',110),c(10,3,'No.',112),c(10,4,'세부 작업',114),c(10,5,'작업 주체',114),c(10,6,'계획일시',116),c(10,7,'',117),c(10,8,'작업일시',116),c(10,9,'',117),c(10,10,'진행율',100)];
 for(let i=0;i<axes.length;i++)head.push(c(10,11+i,i===0?'Set-up Plan':'',i===0?102:i===axes.length-1?104:103));
 head.push(c(10,countCol,'실제 작업일수',100),c(10,finalCol,'최종 작업일',100));
 addRow(10,head,20.25);
 ['B','C','D','E','J'].forEach(x=>merge(x+'10:'+x+'11'));merge('F10:G10');merge('H10:I10');if(axes.length>1)merge('K10:'+lastDayCol+'10');merge(countLetter+'10:'+countLetter+'11');merge(lastCol+'10:'+lastCol+'11');
 const sub=[c(11,2,'',111),c(11,3,'',113),c(11,4,'',115),c(11,5,'',115),...['시작일','종료일','시작일','종료일'].map((v,i)=>c(11,6+i,v,83)),c(11,10,'',101)];
 axes.forEach((_,i)=>sub.push(c(11,11+i,(i+1)+'day',i===0?84:i===axes.length-1?97:85)));
 sub.push(c(11,countCol,'',101),c(11,finalCol,'',101));addRow(11,sub,18);
 let r=12;const groupOrder=[...new Set(tasks.map(t=>t.group))];
 for(const group of groupOrder){
  const list=tasks.filter(t=>t.group===group),firstRow=r;
  list.forEach((t,index)=>{
   const section=index===0?'top':index===list.length-1?'bottom':'mid';
   const body=section==='top'?[6,7,8,9,31]:section==='bottom'?[23,24,25,26,52]:[10,11,14,13,37];
   const [codeStyle,nameStyle,centerStyle,dateStyle,gridStyle]=body,p=items[t.id]||{},actual=work(t),completed=done(t),legacy=completed&&data.owned?.[t.id]!==completed;
   let code=String(t.code||''),short=code.match(/^[A-Za-z]+-(\d+-\d+)$/)?.[1];
   if(short&&list.filter(x=>x.code===short||x.code.endsWith('-'+short)).length===1)code=short;
   const row=[c(r,2,index===0?group:'',index===0?105:index===list.length-1?107:106),
    c(r,3,code,codeStyle),c(r,4,t.task,nameStyle),c(r,5,p.owner||'',centerStyle),
    c(r,6,planXlsxDate(p.start),dateStyle),c(r,7,planXlsxDate(p.end),dateStyle),
    c(r,8,planXlsxDate(taskStart(snapshot.data,eq,t)||actual[0]),dateStyle),c(r,9,planXlsxDate(completed),dateStyle),c(r,10,completed?1:0,PLAN_EXPORT_XF['percent_'+section])];
   axes.forEach((d,i)=>{
    const planned=Boolean(d&&p.dates?.includes(d)),isActual=Boolean(d&&actual.includes(d)),isLegacy=Boolean(d&&legacy&&d===completed);
    const kind=isActual?(planned?'both':'actual'):isLegacy?(planned?'planlegacy':'legacy'):planned?'plan':'';
    row.push(c(r,11+i,kind?planXlsxDate(d):null,kind?PLAN_EXPORT_XF[kind+'_'+section]:gridStyle));
   });
   row.push(c(r,countCol,legacy&&!actual.length?'미확인':actual.length,centerStyle),c(r,finalCol,planXlsxDate(completed||actual.at(-1)),dateStyle));
   addRow(r,row,Math.max(17.25,Math.ceil(String(t.task||'').length/34)*17.25));r++;
  });
  if(list.length>1)merge('B'+firstRow+':B'+(r-1));
 }
 const lastRow=Math.max(11,r-1);
 const cols='<cols>'+[[1,1,3.125],[2,2,17.875],[3,3,9.875],[4,4,38.125],[5,5,16.375],[6,9,10],[10,10,15],[11,lastDay,axes.length>99?8:7.5],[countCol,countCol,16],[finalCol,finalCol,13]].map(([min,max,width])=>'<col min="'+min+'" max="'+max+'" width="'+width+'" customWidth="1"/>').join('')+'</cols>';
 const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="'+PLAN_XLSX_NS+'" xmlns:r="'+PLAN_XLSX_REL+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="B2:'+lastCol+lastRow+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane xSplit="10" ySplit="11" topLeftCell="K12" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="K12" sqref="K12"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16.5"/>'+cols+'<sheetData>'+rows.join('')+'</sheetData><mergeCells count="'+merges.length+'">'+merges.map(x=>'<mergeCell ref="'+x+'"/>').join('')+'</mergeCells><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="'+(axes.length<=30?1:0)+'" fitToHeight="0"/></worksheet>';
 const safeSheet=String(eq.model||'Plan').replace(/[\\/*?:\[\]]/g,'_').replace(/^'+|'+$/g,'').slice(0,31)||'Plan';
 const ct='<?xml version="1.0" encoding="UTF-8"?><Types xmlns="'+PLAN_XLSX_CT+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/></Types>';
 const files={
  '[Content_Types].xml':ct,
  '_rels/.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="'+PLAN_XLSX_PKG+'"><Relationship Id="rId1" Type="'+PLAN_XLSX_REL+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
  'xl/workbook.xml':'<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="'+PLAN_XLSX_NS+'" xmlns:r="'+PLAN_XLSX_REL+'"><bookViews><workbookView/></bookViews><sheets><sheet name="'+planXlsxText(safeSheet)+'" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="'+PLAN_XLSX_PKG+'"><Relationship Id="rId1" Type="'+PLAN_XLSX_REL+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+PLAN_XLSX_REL+'/styles" Target="styles.xml"/><Relationship Id="rId3" Type="'+PLAN_XLSX_REL+'/theme" Target="theme/theme1.xml"/></Relationships>',
  'xl/worksheets/sheet1.xml':xml,'xl/styles.xml':PLAN_EXPORT_STYLE,'xl/theme/theme1.xml':PLAN_EXPORT_THEME
 };
 return zip(Object.keys(files).map(n=>[n,0,0,0,'']),files);
}
async function planDownload(){
 if(planSaving||busy||!planData||current!=='Plan')return;
 const eq=planSelected();if(!eq||eq.id!==planKey)return;
 const token=planGeneration;planSaving=true;render();
 try{
  const result=await request('/rest/v1/rpc/setup_plan_get_v2',{p_equipment_id:eq.id});
  if(token!==planGeneration||!state||current!=='Plan')return;
  setState(normalize(result.state));planData=result;
  const selected=state.data.Equipment.find(x=>x.id===eq.id);
  if(!selected||planSelected()?.id!==selected.id)throw Error('설비를 다시 선택해 주세요.');
  const blob=planBuildWorkbook(selected,planTasks(selected),result,state);
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=('Set-Up_Plan_'+selected.line+'_'+selected.eqid).replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_')+'.xlsx';
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);showToast('Set-Up Plan 엑셀을 다운로드했습니다.');
 }finally{if(token===planGeneration){planSaving=false;if(state)render();}}
}

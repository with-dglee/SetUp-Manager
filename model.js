const SHEETS=['Rate','Progress','Work_Log','Q_A','Equipment','Work_List'];
const REPORT_SHEETS=SHEETS.slice(0,4);
let SEED,ENTRIES,XML;
const LISTS={"models": ["COSMOS-100", "COSMOS-100N", "NaVi-TM100L", "NaVi-TM200L", "ProFAST", "PGAC-10", "SOT-200B", "WIM-10", "PAMS", "WOA-683", "IFM-70", "IFM-74", "SOT-200S", "SOT-200P"], "groups": ["UT Set-Up", "Hardware Set-Up", "Performance Test", "장비 RUN", "셋업 완료", "기타 작업"], "progressGroups": [["UT Set-Up", 6, 10], ["Hardware Set-Up", 16, 13], ["Performance Test", 29, 8], ["장비 RUN", 37, 3], ["셋업 완료", 40, 1]]};
const EQUIPMENT_TEMPLATE_LAST=32, EXCEL_MAX_COLUMNS=16384;
const SCHEMA={
 Equipment:{fields:['line','model','serial','eqid','unit','location','delivery'],required:['line','model','eqid'],first:3},
 Work_List:{fields:['model','group','task','code'],required:['model','group','task','code'],first:2,max:506},
 Work_Log:{fields:['date','line','model','content','next','note'],required:['date','line','model','content'],first:3,max:5001},
 Q_A:{fields:['date','person','model','question','answer','status'],required:['date','model','question','status'],first:3,max:2000}
};
const clone=x=>JSON.parse(JSON.stringify(x));
const dateValid=v=>!v||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v&&v>='1900-01-01');
const serial=v=>String(Math.round((Date.parse(v)-Date.UTC(1899,11,30))/86400000));
const progressKey=(eq,task)=>eq.id+'|'+task.id;
function taskUnused(data,eq,t){return data.Task_Unused?.[progressKey(eq,t)]===true;}
function taskStart(data,eq,t){return data.Task_Start?.[progressKey(eq,t)]||'';}
function allGroupTasks(data,eq,group){return data.Work_List.filter(t=>t.model===eq.model&&t.group===group).sort((a,b)=>a.slot-b.slot)}
function groupTasks(data,eq,group){return allGroupTasks(data,eq,group).filter(t=>!taskUnused(data,eq,t));}
// Handover is independent of the setup completion dates, keyed by immutable equipment ID.
function handoverRecord(data,id){const all=data?.Handover;return all&&Object.hasOwn(all,id)&&all[id]&&typeof all[id]==='object'?all[id]:{};}
function isHandedOver(data,id){return handoverRecord(data,id).completed===true;}
function setupReady(data,eq){
 const tasks=data.Work_List.filter(t=>t.model===eq.model&&!taskUnused(data,eq,t)&&LISTS.progressGroups.some(([g])=>g===t.group));
 return tasks.some(t=>t.group==='셋업 완료')&&tasks.every(t=>!!data.Progress[progressKey(eq,t)]);
}
function handoverState(data,eq){return isHandedOver(data,eq.id)?'completed':(typeof eq.setupReady==='boolean'?eq.setupReady:setupReady(data,eq))?'waiting':'progress';}
const handoverLabel=v=>({progress:'셋업 진행 중',waiting:'인수인계 대기',completed:'인수인계 완료'})[v]||'셋업 진행 중';
function handoverMatches(data,eq,mode){const value=handoverState(data,eq);return !mode||mode==='all'||(mode==='active'?value!=='completed':value===mode);}
function handoverCounts(data,rows){
 const result={total:rows.length,progress:0,waiting:0,completed:0};
 for(const eq of rows)result[handoverState(data,eq)]++;
 return result;
}
function rates(data){
 return data.Equipment.map(eq=>{
  const counts=LISTS.progressGroups.map(([group,first,cap])=>{let tasks=groupTasks(data,eq,group);let orphan=0;for(let i=allGroupTasks(data,eq,group).length;i<cap;i++)if(data.Progress[eq.id+'|blank:'+(first+i)])orphan++;return {group,done:tasks.filter(t=>data.Progress[progressKey(eq,t)]).length+orphan,total:tasks.length,orphan}});
  let done=counts.reduce((s,n)=>s+n.done,0),total=counts.reduce((s,n)=>s+n.total,0);
  return {...eq,counts,done,total,pct:total?done/total:null,setupReady:counts[4].total>0&&counts.every(c=>c.done-c.orphan===c.total)};
 });
}
function validRecord(sheet,raw,old){
 let spec=SCHEMA[sheet],row={};
 for(const key of spec.fields){if(typeof raw[key]!=='string')throw new Error('입력값을 확인해 주세요.');const max=['content','next','note','question','answer','task'].includes(key)?6000:250;if(raw[key].length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(raw[key]))throw new Error('입력값이 너무 길거나 허용되지 않는 문자가 포함되어 있습니다.');row[key]=raw[key].trim();}
 for(const key of spec.required)if(!row[key])throw new Error('필수 항목을 입력해 주세요.');
 if(('date'in row&&!dateValid(row.date))||('delivery'in row&&!dateValid(row.delivery)))throw new Error('날짜를 확인해 주세요.');
 if(sheet==='Work_List'&&!LISTS.groups.includes(row.group))throw new Error('단위 작업을 확인해 주세요.');
 return row;
}
function mutate(data,body,admin){
 const {sheet,action,id,record}=body;
 if(sheet==='Progress'){
  if(action!=='date')throw new Error('지원하지 않는 작업입니다.');
  const eq=data.Equipment.find(x=>x.id===body.equipmentId),task=data.Work_List.find(x=>x.id===body.taskId);
  let blankRow=typeof body.taskId==='string'&&body.taskId.startsWith('blank:')?Number(body.taskId.slice(6)):0;
  let blankGroup=LISTS.progressGroups.find(([g,start,cap])=>blankRow>=start&&blankRow<start+cap);
  let allowedBlank=eq&&blankGroup&&blankRow>=blankGroup[1]+allGroupTasks(data,eq,blankGroup[0]).length&&data.Progress[eq.id+'|'+body.taskId];
  if(!eq||(!allowedBlank&&(!task||eq.model!==task.model||!LISTS.progressGroups.some(x=>x[0]===task.group))))throw new Error('작업을 찾을 수 없습니다.');
  if(typeof body.date!=='string'||!dateValid(body.date))throw new Error('날짜를 확인해 주세요.');
  const key=eq.id+'|'+body.taskId;if(body.date)data.Progress[key]=body.date;else delete data.Progress[key];
  return;
 }
 if(!SCHEMA[sheet])throw new Error('시트를 확인해 주세요.');
 if(['Equipment','Work_List'].includes(sheet)&&!admin){let e=new Error('관리자만 수정할 수 있습니다.');e.status=403;throw e;}
 const list=data[sheet],spec=SCHEMA[sheet],idx=list.findIndex(x=>x.id===id),old=list[idx];
 if(action==='delete'){
  if(!old)throw new Error('항목을 찾을 수 없습니다.');
  list.splice(idx,1);
  if(sheet==='Equipment'||sheet==='Work_List')for(const key of Object.keys(data.Progress))if((sheet==='Equipment'&&key.startsWith(id+'|'))||(sheet==='Work_List'&&key.endsWith('|'+id)))delete data.Progress[key];
  return;
 }
 if(action!=='create'&&action!=='update')throw new Error('지원하지 않는 작업입니다.');
 if(action==='update'&&!old)throw new Error('항목을 찾을 수 없습니다.');
 if(!record||typeof record!=='object')throw new Error('입력값을 확인해 주세요.');
 const newRow=validRecord(sheet,record,old);
 let slot=old?.slot;
 if(action==='create'){
  if(sheet==='Equipment'){const used=new Set(list.map(x=>x.slot));slot=spec.first;while(used.has(slot))slot++;}
  else slot=Math.max(spec.first-1,...list.map(x=>x.slot))+1;
  if(spec.max!==undefined&&slot>spec.max)throw new Error('원본 엑셀 양식의 최대 입력 행을 초과했습니다.');
 }
 const newId=old?.id||crypto.randomUUID();
 if(sheet==='Equipment'){
  if(list.some(x=>x.id!==id&&x.eqid.toLowerCase()===newRow.eqid.toLowerCase()))throw new Error('이미 사용 중인 EQID입니다.');
  if(old&&old.model!==newRow.model)for(const key of Object.keys(data.Progress))if(key.startsWith(id+'|'))delete data.Progress[key];
  newRow.no=String(slot-2);
 }
 if(sheet==='Q_A')newRow.no=old?.no||String(Math.max(0,...list.map(x=>Number(x.no)||0))+1);
 if(sheet==='Work_List'){
  if(list.some(x=>x.id!==id&&x.code===newRow.code))throw new Error('이미 사용 중인 작업코드입니다.');
  let conf=LISTS.progressGroups.find(x=>x[0]===newRow.group);
  if(conf&&list.filter(x=>x.id!==id&&x.model===newRow.model&&x.group===newRow.group).length>=conf[2])throw new Error('원본 Progress 서식에서 이 단위 작업에 허용된 최대 항목은 '+conf[2]+'개입니다.');
  if(old&&(old.model!==newRow.model||old.group!==newRow.group))for(const key of Object.keys(data.Progress))if(key.endsWith('|'+id))delete data.Progress[key];
 }
 let saved={...newRow,id:newId,slot};
 if(action==='create')list.push(saved);else list[idx]=saved;
 list.sort((a,b)=>a.slot-b.slot);
}
const utf8=new TextEncoder();
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const col=n=>{let s='';while(n){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)}return s};
const colNum=s=>[...s].reduce((n,c)=>26*n+c.charCodeAt(0)-64,0);
function rowXML(xml,row,patch,styleRow){
 const re=new RegExp('<row\\b[^>]*\\br="'+row+'"[^>]*?(?:\\/>|>[\\s\\S]*?<\\/row>)');
 let old=xml.match(re)?.[0],template=styleRow&&xml.match(new RegExp('<row\\b[^>]*\\br="'+styleRow+'"[^>]*?(?:\\/>|>[\\s\\S]*?<\\/row>)'))?.[0];
 let head=old?.match(/^<row\b[^>]*>/)?.[0]||template?.match(/^<row\b[^>]*>/)?.[0]?.replace(/\br="\d+"/,'r="'+row+'"')||'<row r="'+row+'">';
 head=head.replace(/\/>$/,'>');
 const cmap=new Map();
 for(let c of (old||'').matchAll(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g)){const ref=c[0].match(/\br="([A-Z]+)\d+"/);if(ref)cmap.set(ref[1],c[0]);}
 for(const [letter,val] of Object.entries(patch)){
  const ref=letter+row;
  let cell=cmap.get(letter);
  let st=cell?.match(/\bs="([^"]+)"/)?.[1]||template?.match(new RegExp('<c\\b[^>]*\\br="'+letter+styleRow+'"[^>]*'))?.[0]?.match(/\bs="([^"]+)"/)?.[1];
  const s=st?' s="'+st+'"':'';
  if(val&&typeof val==='object'&&val.formula){
   cmap.set(letter,'<c r="'+ref+'"'+s+' t="str"><f>'+esc(val.formula)+'</f><v>'+esc(val.value||'')+'</v></c>');
  }else if(val===null||val===''){cmap.set(letter,'<c r="'+ref+'"'+s+'/>');}
  else if(typeof val==='number')cmap.set(letter,'<c r="'+ref+'"'+s+'><v>'+val+'</v></c>');
  else cmap.set(letter,'<c r="'+ref+'"'+s+' t="inlineStr"><is><t xml:space="preserve">'+esc(val)+'</t></is></c>');
 }
 let replacement=head+[...cmap].sort((a,b)=>colNum(a[0])-colNum(b[0])).map(x=>x[1]).join('')+'</row>';
 if(old)return xml.replace(re,()=>replacement);
 return xml.replace('</sheetData>',()=>replacement+'</sheetData>');
}
function patchRecords(xml,sheet,current){
 const cfg={
 Equipment:{cols:'BCDEFGHI',fields:['no','line','model','serial','eqid','unit','location','delivery'],row:32,numeric:['no','unit'],date:['delivery']},
 Work_List:{cols:'ABCDE',fields:['model','group','task','code','key'],row:237,numeric:[],date:[]},
 Work_Log:{cols:'BCDEFG',fields:['date','line','model','content','next','note'],row:70,numeric:[],date:['date']},
 Q_A:{cols:'BCDEFGH',fields:['no','date','person','model','question','answer','status'],row:14,numeric:['no'],date:['date']}
 }[sheet];
 const oldBy=new Map(SEED[sheet].map(r=>[r.slot,r])),newBy=new Map(current.map(r=>[r.slot,r]));
 let changed=false,ord={};
 for(let r of [...new Set([...oldBy.keys(),...newBy.keys()])].sort((a,b)=>a-b)){
  let old=oldBy.get(r),row=newBy.get(r),p={};
  for(let i=0;i<cfg.fields.length;i++){
   let f=cfg.fields[i],letter=cfg.cols[i],value=row?.[f]||'';
   if(f==='key'){
    if(row){let k=row.model+'|'+row.group;ord[k]=(ord[k]||0)+1;value={formula:'A'+r+'&"|"&B'+r+'&"|"&COUNTIFS($A$2:A'+r+',A'+r+',$B$2:B'+r+',B'+r+')',value:k+'|'+ord[k]};}
    if(same(current,SEED[sheet]))continue;
   }else if(old?.[f]===row?.[f])continue;
   if(value&&cfg.date.includes(f)&&dateValid(value))value=Number(serial(value));
   if(value&&cfg.numeric.includes(f)&&/^(0|[1-9]\d*)$/.test(value))value=Number(value);
   p[letter]=value;
  }
  if(Object.keys(p).length){xml=rowXML(xml,r,p,cfg.row);changed=true}
 }
 if(changed){
  const last=Math.max(cfg.row,...current.map(x=>x.slot));
  xml=xml.replace(/(<dimension ref="[A-Z]+\d+:[A-Z]+)(\d+)(")/,(_,a,b,c)=>a+Math.max(Number(b),last)+c);
  if(sheet==='Work_List')xml=xml.replace(/(<autoFilter ref="A1:D)\d+"/,'$1'+last+'"');
 }
 return xml;
}
// Revised Work_List equipment master (column I) and newly registered active models.
function workbookModels(data){
 return [...new Set([...LISTS.models,...data.Work_List.map(r=>r.model),...data.Equipment.map(r=>r.model)])].filter(Boolean);
}
function patchModelList(xml,models){
 for(let i=0;i<models.length;i++)xml=rowXML(xml,i+2,{I:models[i]},12);
 const last=models.length+1;
 xml=xml.replace(/(<dimension ref="[A-Z]+\d+:[A-Z]+)(\d+)(")/,(_,a,b,c)=>a+Math.max(Number(b),last)+c);
 return xml;
}
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
function activeView(xml,selected){return xml.replace(/<sheetView\b[^>]*>/g,m=>{m=m.replace(/\s+tabSelected="[^"]*"/g,'');if(selected)m=m.replace(/(\/?>)$/,' tabSelected="1"$1');return m;});}
// Expand at export time; stored IDs and slots stay unchanged.
const equipmentLast=data=>data.Equipment.reduce((last,r)=>Math.max(last,r.slot),EQUIPMENT_TEMPLATE_LAST);
const maxExportSlot=2+Math.floor((EXCEL_MAX_COLUMNS-1)/2);
const rowPattern=/<row\b[^>]*?(?:\/>|>[\s\S]*?<\/row>)/g;
const cellPattern=/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g;
const cellRef=c=>c.match(/\br="([A-Z]+)(\d+)"/);
function getRow(xml,n){return [...xml.matchAll(rowPattern)].find(m=>Number(m[0].match(/\br="(\d+)"/)?.[1])===n)?.[0];}
function moveRow(row,n){return row.replace(/\br="([A-Z]*)\d+"/g,(_,a)=>'r="'+a+n+'"');}
function copyMerges(xml,make){
 return xml.replace(/<mergeCells\b[^>]*>[\s\S]*?<\/mergeCells>/,block=>{
  const refs=[...block.matchAll(/<mergeCell\b[^>]*\bref="([^"]+)"[^>]*\/>/g)].map(m=>m[1]),more=make(refs);
  return block.replace(/\bcount="\d+"/,'count="'+(refs.length+more.length)+'"').replace('</mergeCells>',()=>more.map(ref=>'<mergeCell ref="'+ref+'"/>').join('')+'</mergeCells>');
 });
}
function expandEquipment(xml,last){
 if(last<=EQUIPMENT_TEMPLATE_LAST)return xml;
 const lastRow=getRow(xml,32),inner=getRow(xml,31);
 const blank=(template,n)=>{
  const head=template.match(/^<row\b[^>]*>/)[0].replace(/\br="\d+"/,'r="'+n+'"');
  return head+[...template.matchAll(cellPattern)].map(m=>{
   const c=m[0],ref=cellRef(c),style=c.match(/\bs="([^"]+)"/)?.[1];
   return '<c r="'+ref[1]+n+'"'+(style?' s="'+style+'"':'')+'/>';
  }).join('')+'</row>';
 };
 // Former final row becomes an interior row, preserving its values.
 const styles=new Map([...inner.matchAll(cellPattern)].map(m=>[cellRef(m[0])[1],m[0].match(/\bs="([^"]+)"/)?.[1]]));
 const middle=inner.match(/^<row\b[^>]*>/)[0].replace(/\br="\d+"/,'r="32"')+
  [...lastRow.matchAll(cellPattern)].map(m=>m[0].replace(/\bs="[^"]+"/,'s="'+styles.get(cellRef(m[0])[1])+'"')).join('')+'</row>';
 let add=middle;for(let n=33;n<=last;n++)add+=blank(n===last?lastRow:inner,n);
 return xml.replace(lastRow,()=>add).replace(/(<dimension ref="B1:I)32"/,(_,a)=>a+last+'"');
}
function expandRate(xml,last){
 if(last<=EQUIPMENT_TEMPLATE_LAST)return xml;
 const end=(last-3)*2+4,top=getRow(xml,61),bottom=getRow(xml,62);
 let rows='';for(let n=63;n<=end;n+=2)rows+=moveRow(top,n)+moveRow(bottom,n+1);
 xml=xml.replace('</sheetData>',()=>rows+'</sheetData>');
 xml=xml.replace(/(<dimension ref="B1:K)62"/,(_,a)=>a+end+'"');
 // ROW()-based formulas already select the correct equipment; expand INDEX extent.
 const endCol=col(Math.max(colNum('ZZ'),2*last-3));
 xml=xml.replace(/\$ZZ\$/g,()=>'$'+endCol+'$');
 xml=copyMerges(xml,refs=>{
  const base=refs.filter(r=>/^[B-E]61:[B-E]62$/.test(r)),more=[];
  for(let n=63;n<=end;n+=2)for(const ref of base)more.push(ref.replace(/([B-E])(61|62)/g,(_,l,r)=>l+(r==='61'?n:n+1)));
  return more;
 });
 xml=xml.replace(/(<conditionalFormatting\b[^>]*\bsqref=")([^"]+)(")/g,(_,a,refs,b)=>{
  const base=refs.split(' ').filter(r=>/^[F-K]62$/.test(r)),more=[];
  for(let n=64;n<=end;n+=2)for(const r of base)more.push(r.replace(/62$/,String(n)));
  return a+[refs,...more].join(' ')+b;
 });
 return xml;
}
function expandProgress(xml,last){
 if(last<=EQUIPMENT_TEMPLATE_LAST)return xml;
 const extra=last-EQUIPMENT_TEMPLATE_LAST,delta=2*extra,endCol=61+delta;
 const moveCell=(c,n)=>c.replace(/\br="[A-Z]+(\d+)"/,(_,r)=>'r="'+col(n)+r+'"');
 function cloneCell(c,slot,n){
  // Never copy the prior equipment's dates or cached values.
  const ref=cellRef(c),s=c.match(/\bs="([^"]+)"/)?.[1],f=c.match(/<f\b[^>]*>([\s\S]*?)<\/f>/)?.[1];
  const head='<c r="'+col(n)+ref[2]+'"'+(s?' s="'+s+'"':'');
  if(f===undefined)return head+'/>';
  // Last pair is BH/BI; Work_List references and $A labels remain fixed.
  const translated=f.replace(/Equipment!\$([A-Z]+)\$32\b/g,(_,l)=>'Equipment!$'+l+'$'+slot)
   .replace(/\b(BH|BI)(\$?\d+)\b/g,(_,l,r)=>col(colNum(l)+2*(slot-32))+r);
  return head+'><f>'+translated+'</f><v></v></c>';
 }
 xml=xml.replace(rowPattern,row=>{
  if(!row.includes('<c '))return row;
  const cells=[...row.matchAll(cellPattern)].map(m=>m[0]),pairs=cells.filter(c=>['BH','BI'].includes(cellRef(c)?.[1]));
  if(!pairs.length)return row;
  let head=row.match(/^<row\b[^>]*>/)[0];
  const before=[],after=[];
  for(const c of cells){
   const n=colNum(cellRef(c)[1]);
   if(n<=61)before.push(c);
   else if(n+delta<=EXCEL_MAX_COLUMNS)after.push(moveCell(c,n+delta));
  }
  for(let slot=33;slot<=last;slot++)for(const c of pairs)before.push(cloneCell(c,slot,colNum(cellRef(c)[1])+2*(slot-32)));
  const all=before.concat(after),first=colNum(cellRef(all[0])[1]),final=colNum(cellRef(all[all.length-1])[1]);
  head=head.replace(/\bspans="\d+:\d+"/,'spans="'+first+':'+final+'"');
  return head+all.join('')+'</row>';
 });
 const dim=Math.min(EXCEL_MAX_COLUMNS,colNum('DY')+delta);
 xml=xml.replace(/(<dimension ref="A1:)[A-Z]+61"/,(_,a)=>a+col(dim)+'61"');
 xml=xml.replace(/<cols>[\s\S]*?<\/cols>/,block=>{
  const cols=[...block.matchAll(/<col\b[^>]*\/>/g)].map(m=>m[0]);
  const min=c=>Number(c.match(/\bmin="(\d+)"/)[1]),max=c=>Number(c.match(/\bmax="(\d+)"/)[1]);
  const move=(c,a,b)=>c.replace(/\bmin="\d+"/,'min="'+a+'"').replace(/\bmax="\d+"/,'max="'+b+'"');
  const base=cols.filter(c=>min(c)===60||min(c)===61),out=cols.filter(c=>max(c)<=61);
  for(let n=62;n<=endCol;n+=2)out.push(move(base[0],n,n),move(base[1],n+1,n+1));
  for(const c of cols.filter(c=>min(c)>61))if(min(c)+delta<=EXCEL_MAX_COLUMNS)out.push(move(c,min(c)+delta,Math.min(EXCEL_MAX_COLUMNS,max(c)+delta)));
  return '<cols>'+out.join('')+'</cols>';
 });
 xml=copyMerges(xml,refs=>{
  const base=refs.filter(r=>/^BH\d+:BI\d+$/.test(r)),more=[];
  for(let s=33;s<=last;s++)for(const r of base)more.push(r.replace(/BH|BI/g,l=>col(colNum(l)+2*(s-32))));
  return more;
 });
 return xml;
}

function patchProgress(xml,data){
 const changed=!same(data.Progress,SEED.Progress)||!same(data.Work_List,SEED.Work_List)||!same(data.Equipment,SEED.Equipment);
 if(!changed)return xml;
 const oldBy=new Map(SEED.Equipment.map(r=>[r.slot,r])),newBy=new Map(data.Equipment.map(r=>[r.slot,r]));
 const last=equipmentLast(data);
 for(const [group,first,cap] of LISTS.progressGroups){
  for(let j=0;j<cap;j++){
   let p={};for(let s=3;s<=last;s++){let eq=newBy.get(s),oldEq=oldBy.get(s);if(!eq&&!oldEq)continue;
    let task=eq&&allGroupTasks(data,eq,group)[j],oldTask=oldEq&&allGroupTasks(SEED,oldEq,group)[j];
    let cur=eq?(task?data.Progress[progressKey(eq,task)]||'':data.Progress[eq.id+'|blank:'+(first+j)]||''):'',prev=oldEq?(oldTask?SEED.Progress[progressKey(oldEq,oldTask)]||'':SEED.Progress[oldEq.id+'|blank:'+(first+j)]||''):'';
    if(cur!==prev||eq?.id!==oldEq?.id||task?.id!==oldTask?.id)p[col(3+2*(s-3))]=cur?Number(serial(cur)):'';
   }
   if(Object.keys(p).length)xml=rowXML(xml,first+j,p);
  }
 }
 return xml;
}
let crcTable=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(buf){let c=0xffffffff;for(let b of buf)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function zip(entries,replace){
 let chunks=[],central=[],offset=0,cs=0;
 for(let [name,method,crc,size,b64Data] of entries){
  let nm=utf8.encode(name),data;
  if(replace[name]!==undefined){data=utf8.encode(replace[name]);size=data.length;crc=crc32(data);method=0;}else data=b64(b64Data);
  let h=new Uint8Array(30+nm.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(8,method,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,size,true);v.setUint16(26,nm.length,true);h.set(nm,30);
  let ch=new Uint8Array(46+nm.length),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(10,method,true);cv.setUint16(14,33,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,size,true);cv.setUint16(28,nm.length,true);cv.setUint32(42,offset,true);ch.set(nm,46);
  chunks.push(h,data);central.push(ch);offset+=h.length+data.length;cs+=ch.length;
 }
 let e=new Uint8Array(22),v=new DataView(e.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);v.setUint32(12,cs,true);v.setUint32(16,offset,true);
 return new Blob([...chunks,...central,e],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
// A download-only view. Real record IDs and stored completion dates remain unchanged.
function scopedExportData(snapshot,site='',line='',region=''){
 const source=snapshot.data;
 if(!site&&!line&&!region)return source;
 if(site&&site!=='__unassigned__'&&!(snapshot.sites||[]).some(s=>s.id===site))throw new Error('선택한 사업장을 찾을 수 없습니다. 새로고침 후 다시 선택해 주세요.');
 const compact=(rows,start,numberEquipment=false)=>rows.slice().sort((a,b)=>a.slot-b.slot).map((r,i)=>({...r,slot:start+i,...(numberEquipment?{no:String(i+1)}:{})}));
 const select=sheet=>(source[sheet]||[]).filter(r=>{
  const a=snapshot.site_assignments?.[sheet]?.[r.id]||{},siteId=a.site_id||'';
  const rowLine=sheet==='Q_A'?(a.line||''):(r.line||'');
  const rowRegion=(snapshot.sites||[]).find(x=>x.id===siteId)?.region||'unclassified';
  return (!region||region===rowRegion)&&(!site||(site==='__unassigned__'?!siteId:siteId===site))&&(!line||rowLine===line);
 });
 const Equipment=compact(select('Equipment'),3,true),Work_Log=compact(select('Work_Log'),3),Q_A=compact(select('Q_A'),3);
 const equipmentIds=new Set(Equipment.map(r=>r.id)),kind=new Set([...Equipment,...Work_Log,...Q_A].map(r=>r.model).filter(Boolean));
 const Work_List=compact(source.Work_List.filter(r=>kind.has(r.model)),2);
 const Progress=Object.fromEntries(Object.entries(source.Progress).filter(([key])=>equipmentIds.has(key.split('|')[0])));
 const Handover=Object.fromEntries(Object.entries(source.Handover||{}).filter(([id])=>equipmentIds.has(id)));
 const restrict=key=>Object.fromEntries(Object.entries(source[key]||{}).filter(([id])=>equipmentIds.has(id.split('|')[0])));
 return {Equipment,Work_List,Work_Log,Q_A,Progress,Handover,Task_Unused:restrict('Task_Unused'),Task_Start:restrict('Task_Start')};
}
// Calculate download values from the current scoped data, never from Excel's old caches.
function exportWorkList(data){return data.Work_List.filter(t=>{const eq=data.Equipment.filter(e=>e.model===t.model);return !eq.length||eq.some(e=>!taskUnused(data,e,t));});}
function patchTaskExport(xml,data){
 const by=new Map(data.Equipment.filter(eq=>Object.keys(data.Task_Unused||{}).some(k=>k.startsWith(eq.id+'|')&&data.Task_Unused[k]===true)).map(e=>[e.slot,e]));
 const last=equipmentLast(data);
 for(const [group,first,cap] of LISTS.progressGroups){
  for(let j=0;j<cap;j++){
   const patch={};for(let slot=3;slot<=last;slot++){
    const eq=by.get(slot);if(!eq)continue;
    const t=groupTasks(data,eq,group)[j],all=allGroupTasks(data,eq,group);
    const letter=col(2+2*(slot-3)),dateCol=col(3+2*(slot-3));
    patch[letter]=t?.task||'';
    const day=t?data.Progress[progressKey(eq,t)]:j>=all.length?data.Progress[eq.id+'|blank:'+(first+j)]:'';
    patch[dateCol]=day?Number(serial(day)):'';
   }xml=rowXML(xml,first+j,patch);
  }
 }
 // Preserve the existing progress template, add a separate start-date section below it.
 const starts={A:'작업 시작일'},heads={A:'세부 작업 / 시작일'};
 for(const eq of data.Equipment){const n=2+2*(eq.slot-3);heads[col(n)]=eq.model+' · '+eq.eqid;heads[col(n+1)]='작업 시작일';}
 xml=rowXML(xml,63,starts);xml=rowXML(xml,64,heads);
 let row=65;
 for(const [group,first,cap] of LISTS.progressGroups){
  for(let j=0;j<cap;j++){
   const patch={A:j===0?group:''};for(const eq of data.Equipment){const t=groupTasks(data,eq,group)[j];if(!t)continue;const n=2+2*(eq.slot-3);patch[col(n)]=t.task;const start=taskStart(data,eq,t);patch[col(n+1)]=start?Number(serial(start)):'';}
   xml=rowXML(xml,row++,patch,6);
  }
 }
 return xml.replace(/(<dimension ref="A1:[A-Z]+)\d+"/,(_,a)=>a+(row-1)+'"');
}
function scopedFormulaValues(data,sheet){
 const out=new Map(),put=(ref,val)=>out.set(ref,val);
 const eqBy=new Map(rates(data).map(r=>[r.slot,r]));
 const numOrText=v=>v===''?0:/^(0|[1-9]\d*)$/.test(v)?Number(v):v;
 const ratio=c=>c.total?c.done/c.total:''; // A rate with no applicable tasks is undefined, not an Excel error.
 if(sheet==='Work_List'){
  const counts=new Map();
  for(const r of data.Work_List.slice().sort((a,b)=>a.slot-b.slot)){
   const key=r.model+'|'+r.group,n=(counts.get(key)||0)+1;counts.set(key,n);put('E'+r.slot,key+'|'+n);
  }
 }else for(let slot=3,last=equipmentLast(data);slot<=last;slot++){
  const eq=eqBy.get(slot),counts=eq?.counts||LISTS.progressGroups.map(([group])=>({group,done:0,total:0})),total={done:eq?.done||0,total:eq?.total||0};
  if(sheet==='Rate'){
   const top=(slot-3)*2+3;
   [eq?.line,eq?.model,eq?.eqid,eq?numOrText(eq.unit):''].forEach((v,i)=>put('BCDE'[i]+top,v??''));
   [...counts,total].forEach((c,i)=>{put('FGHIJK'[i]+top,eq?c.done+' / '+c.total:'');put('FGHIJK'[i]+(top+1),eq?ratio(c):'');});
  }else if(sheet==='Progress'){
   const letter=col(2+2*(slot-3));
   [eq?.line,eq?.model,eq?.eqid,eq?numOrText(eq.unit):''].forEach((v,i)=>put(letter+(i+1),v??''));
   LISTS.progressGroups.forEach(([group,first,cap],i)=>{
    const tasks=eq?groupTasks(data,eq,group):[];
    for(let j=0;j<cap;j++)put(letter+(first+j),tasks[j]?.task||'');
    const c=counts[i],r=43+3*i;
    put(letter+r,c.done);put(letter+(r+1),c.total);put(letter+(r+2),c.done+' / '+c.total);
   });
   put(letter+58,total.done);put(letter+59,total.total);put(letter+60,total.done+' / '+total.total);
  }
 }
 return out;
}
// Replace each template formula cell with its current calculated, typed value.
function freezeFormulaCells(xml,values,sheet){
 return xml.replace(cellPattern,cell=>{
  if(!/<f\b/.test(cell))return cell;
  const ref=cell.match(/\br="([A-Z]+\d+)"/)?.[1];
  if(!values.has(ref))throw new Error('엑셀 계산값을 확인할 수 없습니다: '+sheet+'!'+ref);
  const v=values.get(ref),head=cell.match(/^<c\b[^>]*>/)[0].replace(/\s+t="[^"]*"/g,'').slice(0,-1);
  if(v===null||v===undefined||v==='')return head+'/>';
  if(typeof v==='number'&&Number.isFinite(v))return head+'><v>'+v+'</v></c>';
  return head+' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>';
 });
}
// Keep only strings that are actually referenced by the resulting worksheets.
// Rich-text fragments remain unchanged, but unreferenced original records are not exported.
function pruneSharedStrings(replacements,sharedXml,sheets){
 const source=[...sharedXml.matchAll(/<si(?:\s[^>]*)?>[\s\S]*?<\/si>/g)].map(m=>m[0]);
 const assigned=new Map(),used=[];let count=0;
 for(const sheet of sheets){
  const key='xl/worksheets/sheet'+(SHEETS.indexOf(sheet)+1)+'.xml';
  replacements[key]=(replacements[key]??XML[key]).replace(/<c\b[^>]*\bt="s"[^>]*>[\s\S]*?<\/c>/g,cell=>{
   const idx=cell.match(/<v>\s*(\d+)\s*<\/v>/);
   if(!idx||source[Number(idx[1])]===undefined)throw new Error('엑셀 원본의 문자열 참조를 확인할 수 없습니다.');
   const id=Number(idx[1]);count++;
   if(!assigned.has(id)){assigned.set(id,used.length);used.push(source[id]);}
   return cell.replace(/<v>\s*\d+\s*<\/v>/,'<v>'+assigned.get(id)+'</v>');
  });
 }
 replacements['xl/sharedStrings.xml']='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="'+count+'" uniqueCount="'+used.length+'">'+used.join('')+'</sst>';
}
async function readTemplateStrings(){
 const entry=ENTRIES.find(r=>r[0]==='xl/sharedStrings.xml');
 if(!entry)throw new Error('엑셀 원본의 문자열 목록을 찾을 수 없습니다.');
 const bytes=b64(entry[4]);
 if(entry[1]===0)return new TextDecoder().decode(bytes);
 if(entry[1]!==8)throw new Error('지원하지 않는 엑셀 압축 방식입니다.');
 try{return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();}
 catch{throw new Error('사업장별 엑셀 다운로드를 지원하는 최신 Edge 또는 Chrome에서 다시 시도해 주세요.');}
}

// Add handover columns to the existing Excel templates. Only Rate rows are hidden;
// Equipment and Progress retain every actual equipment and completion record.
function handoverColumns(xml,base,widths){
 return xml.replace(/<cols>[\s\S]*?<\/cols>/,block=>{
  const cells=[...block.matchAll(/<col\b[^>]*\/>/g)].map(x=>x[0]),min=c=>Number(c.match(/\bmin="(\d+)"/)[1]),max=c=>Number(c.match(/\bmax="(\d+)"/)[1]);
  const move=(c,a,b)=>c.replace(/\bmin="\d+"/,'min="'+a+'"').replace(/\bmax="\d+"/,'max="'+b+'"');
  const tail=cells.find(c=>min(c)<=base+1&&max(c)>=base+1),style=tail?.match(/\bs="([^"]+)"/)?.[1]||tail?.match(/\bstyle="([^"]+)"/)?.[1];
  const out=cells.filter(c=>max(c)<=base);
  for(let i=0;i<widths.length;i++)out.push('<col min="'+(base+i+1)+'" max="'+(base+i+1)+'" width="'+widths[i]+'"'+(style?' style="'+style+'"':'')+' customWidth="1"/>');
  const end=base+widths.length;
  for(const c of cells)if(max(c)>end)out.push(move(c,Math.max(min(c),end+1),max(c)));
  return '<cols>'+out.join('')+'</cols>';
 });
}
function addHandoverCells(row,values,styleLetter,span,hide=false){
 const n=Number(row.match(/\br="(\d+)"/)?.[1]),style=[...row.matchAll(cellPattern)].find(m=>cellRef(m[0])?.[1]===styleLetter)?.[0].match(/\bs="([^"]+)"/)?.[1];
 let h=row.match(/^<row\b[^>]*>/)[0];
 if(h.endsWith('/>'))h=h.slice(0,-2)+'>';
 h=h.replace(/\bspans="(\d+):\d+"/,(_,a)=>'spans="'+a+':'+span+'"');
 if(hide)h=h.replace(/\s+hidden="[^"]*"/g,'').replace(/>$/,' hidden="1">');
 const tail=Object.entries(values).map(([c,v])=>'<c r="'+c+n+'"'+(style?' s="'+style+'"':'')+(v===''?'/>' : ' t="inlineStr"><is><t xml:space="preserve">'+esc(v)+'</t></is></c>')).join('');
 const old=row.endsWith('</row>')?row.slice(row.indexOf('>')+1,-6):'';
 return h+old+tail+'</row>';
}
function patchHandoverEquipment(xml,data){
 const by=new Map(rates(data).map(r=>[r.slot,r]));
 xml=xml.replace(rowPattern,row=>{
  const n=Number(row.match(/\br="(\d+)"/)?.[1]);
  if(n===2)return addHandoverCells(row,{J:'인수인계 상태',K:'인수인계 완료일',L:'처리자',M:'운영부서 인수자',N:'인수인계 특이사항'},'H',14);
  if(n<3)return row;
  const eq=by.get(n),record=eq?handoverRecord(data,eq.id):{},completed=record.completed===true;
  return addHandoverCells(row,{J:eq?handoverLabel(handoverState(data,eq)):'',K:completed?(record.completed_date||''):'',L:completed?(record.completed_by||''):'',M:completed?(record.recipient||''):'',N:completed?(record.note||''):''},'H',14);
 });
 xml=xml.replace(/(<dimension ref="B1:)I(\d+")/,(_,a,b)=>a+'N'+b);
 return handoverColumns(xml,9,[22,17,22,23,58]);
}
function patchHandoverRate(xml,data){
 const by=new Map(rates(data).map(r=>[(r.slot-3)*2+3,r])),last=(equipmentLast(data)-3)*2+4;
 xml=xml.replace(rowPattern,row=>{
  const n=Number(row.match(/\br="(\d+)"/)?.[1]);
  if(n===2)return addHandoverCells(row,{L:'인수인계 상태'},'E',12);
  if(n<3)return row;
  const top=n%2===1?n:n-1,eq=by.get(top),done=eq&&isHandedOver(data,eq.id);
  return addHandoverCells(row,{L:n===top&&eq?handoverLabel(handoverState(data,eq)):''},'D',12,done);
 });
 xml=xml.replace(/(<dimension ref="B1:)K(\d+")/,(_,a,b)=>a+'L'+b);
 xml=copyMerges(xml,()=>Array.from({length:(last-2)/2},(_,i)=>'L'+(3+2*i)+':L'+(4+2*i)));
 return handoverColumns(xml,11,[23]);
}

// The four report tabs are exported together. Master-data buttons remain
// available as standalone value-only files; the web master data is unchanged.
function exportBook(data,selected,sharedStrings){
 if(!SHEETS.includes(selected))throw new Error('다운로드 시트를 확인해 주세요.');
 if(typeof sharedStrings!=='string')throw new Error('엑셀 원본의 문자열 목록을 찾을 수 없습니다.');
 const sheets=REPORT_SHEETS.includes(selected)?REPORT_SHEETS:[selected];
 const indices=sheets.map(sheet=>SHEETS.indexOf(sheet)+1),kept=new Set(indices);
 const lastEquipment=equipmentLast(data);
 if(sheets.includes('Progress')&&lastEquipment>maxExportSlot)throw new Error('한 Excel 통합문서의 열 한도를 초과했습니다. 사업장 또는 라인을 선택해 나누어 다운로드해 주세요.');
 const rep={},removed=new Set(['xl/calcChain.xml']);
 let w=XML['xl/workbook.xml'].replace(/activeTab="\d+"/,'activeTab="'+sheets.indexOf(selected)+'"');
 w=w.replace(/<sheet\b[^>]*\/>/g,tag=>sheets.includes(tag.match(/\bname="([^"]+)"/)?.[1])?tag:'');
 // Keep valid local filter/print names only, reindexing localSheetId when
 // a standalone master is exported. Drop broken legacy Task* names.
 w=w.replace(/<definedName\b[^>]*>[\s\S]*?<\/definedName>/g,tag=>{
  const id=tag.match(/\blocalSheetId="(\d+)"/)?.[1];
  if(id===undefined||!kept.has(Number(id)+1)||tag.includes('#REF!'))return '';
  return tag.replace(/localSheetId="\d+"/,'localSheetId="'+indices.indexOf(Number(id)+1)+'"')
   .replace(/Work_List!\$A\$1:\$D\$237/g,'Work_List!$A$1:$D$'+Math.max(237,...data.Work_List.map(r=>r.slot)));
 }).replace(/<definedNames>\s*<\/definedNames>/g,'').replace(/<calcPr\b[^>]*\/>/g,'');
 rep['xl/workbook.xml']=w;
 for(const i of indices){
  const key='xl/worksheets/sheet'+i+'.xml',sheet=SHEETS[i-1];
  let x=XML[key];
  if(sheet==='Equipment')x=expandEquipment(x,lastEquipment);
  if(sheet==='Rate')x=expandRate(x,lastEquipment);
  if(sheet==='Progress')x=expandProgress(x,lastEquipment);
  if(SCHEMA[sheet]&&!same(data[sheet],SEED[sheet]))x=patchRecords(x,sheet,data[sheet]);
  if(sheet==='Progress'){x=patchProgress(x,data);x=patchTaskExport(x,data);}
  if(sheet==='Work_List'&&Object.keys(data.Task_Unused||{}).length)x=patchRecords(XML[key],sheet,exportWorkList(data));
  if(sheet==='Equipment')x=patchHandoverEquipment(x,data);
  if(sheet==='Rate')x=patchHandoverRate(x,data);
  if(sheet==='Work_List')x=patchModelList(x,workbookModels(data));
  // Value-only output: retain cell styles, but remove the cross-sheet input
  // dropdowns (including Excel's x14 extension) that depend on master sheets.
  if(sheet==='Work_Log')x=x.replace(/<ext\b[^>]*>\s*<x14:dataValidations\b[\s\S]*?<\/x14:dataValidations>\s*<\/ext>/g,'').replace(/<extLst>\s*<\/extLst>/g,'')
   .replace(/<dataValidations\b[^>]*>[\s\S]*?<\/dataValidations>/g,'');
  const values=scopedFormulaValues(sheet==='Work_List'?{...data,Work_List:exportWorkList(data)}:data,sheet);
  x=freezeFormulaCells(x,values,sheet);
  if(sheet==='Progress'&&Object.keys(data.Task_Unused||{}).length){
   for(let r=43;r<=60;r++){const patch={};for(const eq of data.Equipment.filter(eq=>Object.keys(data.Task_Unused||{}).some(k=>k.startsWith(eq.id+'|')&&data.Task_Unused[k]===true))){const letter=col(2+2*(eq.slot-3));const v=values.get(letter+r);if(v!==undefined)patch[letter]=v;}x=rowXML(x,r,patch);}
  }
  if(['Work_Log','Q_A'].includes(sheet)){
   // Never inherit the original template's hidden log/QA rows or filters.
   x=x.replace(/<row\b[^>]*>/g,m=>m.replace(/\s+hidden="[^"]*"/g,''));
   x=x.replace(/<filterColumn\b[^>]*?(?:\/>|>[\s\S]*?<\/filterColumn>)/g,'');
  }
  rep[key]=activeView(x,sheet===selected);
 }
 // Physically remove unused worksheet parts and their own printer settings,
 // not merely hide their tabs. Keep sheet part IDs stable for retained tabs.
 for(let i=1;i<=SHEETS.length;i++)if(!kept.has(i)){
  removed.add('xl/worksheets/sheet'+i+'.xml');
  removed.add('xl/worksheets/_rels/sheet'+i+'.xml.rels');
  if(i<=4||i===6)removed.add('xl/printerSettings/printerSettings'+(i===6?5:i)+'.bin');
 }
 rep['xl/_rels/workbook.xml.rels']=XML['xl/_rels/workbook.xml.rels'].replace(/<Relationship\b[^>]*\/>/g,tag=>{
  const target=tag.match(/\bTarget="([^"]+)"/)?.[1];
  return removed.has('xl/'+target)?'':tag;
 });
 rep['[Content_Types].xml']=XML['[Content_Types].xml'].replace(/<Override\b[^>]*\/>/g,tag=>removed.has(tag.match(/\bPartName="\/([^"]+)"/)?.[1])?'':tag);
 // Keep the document's worksheet metadata consistent with the real tabs.
 rep['docProps/app.xml']='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>SetUp Manager</Application><HeadingPairs><vt:vector size="2" baseType="variant"><vt:variant><vt:lpstr>워크시트</vt:lpstr></vt:variant><vt:variant><vt:i4>'+sheets.length+'</vt:i4></vt:variant></vt:vector></HeadingPairs><TitlesOfParts><vt:vector size="'+sheets.length+'" baseType="lpstr">'+sheets.map(n=>'<vt:lpstr>'+esc(n)+'</vt:lpstr>').join('')+'</vt:vector></TitlesOfParts></Properties>';
 pruneSharedStrings(rep,sharedStrings,sheets);
 return zip(ENTRIES.filter(x=>!removed.has(x[0])),rep);
}

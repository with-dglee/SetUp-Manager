const SHEETS=['Rate','Progress','Work_Log','Q_A','Equipment','Work_List'];
let SEED,ENTRIES,XML;
const LISTS={"models": ["COSMOS-100", "COSMOS-100N", "NaVi-TM100L", "NaVi-TM200L", "ProFAST", "PGAC-10", "SOT-200B", "WIM-100", "PAMS", "WOA-683", "IFM-70", "IFM-74", "SOT-200S", "SOT-200P"], "groups": ["UT Set-Up", "Hardware Set-Up", "Performance Test", "장비 RUN", "셋업 완료", "기타 작업"], "progressGroups": [["UT Set-Up", 6, 10], ["Hardware Set-Up", 16, 13], ["Performance Test", 29, 8], ["장비 RUN", 37, 3], ["셋업 완료", 40, 1]]};
const SCHEMA={
 Equipment:{fields:['line','model','serial','eqid','unit','location','delivery'],required:['line','model','eqid'],first:3,max:32},
 Work_List:{fields:['model','group','task','code'],required:['model','group','task','code'],first:2,max:506},
 Work_Log:{fields:['date','line','model','content','next','note'],required:['date','line','model','content'],first:3,max:5001},
 Q_A:{fields:['date','person','model','question','answer','status'],required:['date','model','question','status'],first:3,max:2000}
};
const clone=x=>JSON.parse(JSON.stringify(x));
const dateValid=v=>!v||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v&&v>='1900-01-01');
const serial=v=>String(Math.round((Date.parse(v)-Date.UTC(1899,11,30))/86400000));
const progressKey=(eq,task)=>eq.id+'|'+task.id;
function groupTasks(data,eq,group){return data.Work_List.filter(t=>t.model===eq.model&&t.group===group).sort((a,b)=>a.slot-b.slot)}
function rates(data){
 return data.Equipment.map(eq=>{
  const counts=LISTS.progressGroups.map(([group,first,cap])=>{let tasks=groupTasks(data,eq,group);let orphan=0;for(let i=tasks.length;i<cap;i++)if(data.Progress[eq.id+'|blank:'+(first+i)])orphan++;return {group,done:tasks.filter(t=>data.Progress[progressKey(eq,t)]).length+orphan,total:tasks.length,orphan}});
  let done=counts.reduce((s,n)=>s+n.done,0),total=counts.reduce((s,n)=>s+n.total,0);
  return {...eq,counts,done,total,pct:total?done/total:null};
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
  let allowedBlank=eq&&blankGroup&&blankRow>=blankGroup[1]+groupTasks(data,eq,blankGroup[0]).length&&data.Progress[eq.id+'|'+body.taskId];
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
  if(sheet==='Equipment'){slot=spec.first;while(list.some(x=>x.slot===slot))slot++;}
  else slot=Math.max(spec.first-1,...list.map(x=>x.slot))+1;
  if(slot>spec.max)throw new Error('원본 엑셀 양식의 최대 입력 행을 초과했습니다.');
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
 const re=new RegExp('<row\\b[^>]*\\br="'+row+'"[^>]*(?:\\/>|>[\\s\\S]*?<\\/row>)');
 let old=xml.match(re)?.[0],template=styleRow&&xml.match(new RegExp('<row\\b[^>]*\\br="'+styleRow+'"[^>]*(?:\\/>|>[\\s\\S]*?<\\/row>)'))?.[0];
 let head=old?.match(/^<row\b[^>]*>/)?.[0]||template?.match(/^<row\b[^>]*>/)?.[0]?.replace(/\br="\d+"/,'r="'+row+'"')||'<row r="'+row+'">';
 head=head.replace(/\/>$/,'>');
 const cmap=new Map();
 for(let c of (old||'').matchAll(/<c\b[^>]*(?:\/>|>[\s\S]*?<\/c>)/g)){const ref=c[0].match(/\br="([A-Z]+)\d+"/);if(ref)cmap.set(ref[1],c[0]);}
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
function patchProgress(xml,data){
 const changed=!same(data.Progress,SEED.Progress)||!same(data.Work_List,SEED.Work_List)||!same(data.Equipment,SEED.Equipment);
 if(!changed)return xml;
 const oldBy=new Map(SEED.Equipment.map(r=>[r.slot,r])),newBy=new Map(data.Equipment.map(r=>[r.slot,r]));
 for(const [group,first,cap] of LISTS.progressGroups){
  for(let j=0;j<cap;j++){
   let p={};for(let s=3;s<=32;s++){let eq=newBy.get(s),oldEq=oldBy.get(s);if(!eq&&!oldEq)continue;
    let task=eq&&groupTasks(data,eq,group)[j],oldTask=oldEq&&groupTasks(SEED,oldEq,group)[j];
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
function exportBook(data,selected){
 let rep={}; let idx=SHEETS.indexOf(selected),models=workbookModels(data);
 let w=XML['xl/workbook.xml'].replace(/activeTab="\d+"/,'activeTab="'+idx+'"');
 const changed=!same(data,SEED);
 if(changed){
  w=w.replace(/(<calcPr\b[^>]*?)(\s*\/?>)/,(_,a,b)=>a.replace(/\s+(fullCalcOnLoad|forceFullCalc)="[^"]*"/g,'')+' fullCalcOnLoad="1" forceFullCalc="1"'+b);
  const last=Math.max(237,...data.Work_List.map(x=>x.slot));
  w=w.replace(/Work_List!\$A\$1:\$D\$237/g,'Work_List!$A$1:$D$'+last);
 }
 rep['xl/workbook.xml']=w;
 for(let i=1;i<=6;i++){
  const key='xl/worksheets/sheet'+i+'.xml',sheet=SHEETS[i-1];
  let x=XML[key];
  if(SCHEMA[sheet]&&!same(data[sheet],SEED[sheet]))x=patchRecords(x,sheet,data[sheet]);
  if(sheet==='Progress')x=patchProgress(x,data);
  if(sheet==='Work_List')x=patchModelList(x,models);
  if(sheet==='Work_Log')x=x.replace(/Work_List!\$I\$2:\$I\$11/g,'Work_List!$I$2:$I$'+(models.length+1));
  x=activeView(x,i-1===idx);
  if(x!==XML[key])rep[key]=x;
 }
 if(changed){rep['xl/_rels/workbook.xml.rels']=XML['xl/_rels/workbook.xml.rels'].replace(/<Relationship\b[^>]*Type="[^"]*\/calcChain"[^>]*\/>/g,'');rep['[Content_Types].xml']=XML['[Content_Types].xml'].replace(/<Override\b[^>]*PartName="\/xl\/calcChain.xml"[^>]*\/>/g,'');}
 return zip(changed?ENTRIES.filter(x=>x[0]!=='xl/calcChain.xml'):ENTRIES,rep);
}

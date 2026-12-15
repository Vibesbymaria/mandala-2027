/* Exportar e importar a grelha em Excel. Tudo acontece no browser: nenhum ficheiro é enviado para lado nenhum. */
window.MandalaExcel=(()=>{
const MES=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const TIPOS={habito:"Hábito",regra:"Regra",objetivo:"Objetivo"};
const ESTADOS={ideia:"Ideia",planeado:"Planeado",ativo:"Ativo",pausa:"Em pausa"};
const COR={ativo:"FFFFE14D",planeado:"FFFFF3A6",pausa:"FFD5EEF2",ideia:"FFFFFFFF"};
const INK="FF1B2A7A",AMARELO="FFFFE14D",CLARO="FFFFF3A6",LINHA="FFCFD3E3";
const MAX={nome:40,detalhe:240,desc:400};
const S_OBJ="Objetivo e áreas",S_HAB="Hábitos";
const plain=s=>String(s??"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().trim().replace(/\s+/g," ");
const dataXl=v=>{const m=/^(\d{4})-(\d\d)(?:-(\d\d))?$/.exec(v||"");return m?new Date(Date.UTC(+m[1],m[2]-1,m[3]?+m[3]:1)):null};

let lib=null;
function load(){
  if(window.ExcelJS)return Promise.resolve();
  return lib||(lib=new Promise((ok,no)=>{const s=document.createElement("script");s.src="vendor/exceljs.min.js";s.onload=ok;s.onerror=()=>{lib=null;no(new Error("lib"))};document.head.appendChild(s)}));
}
const fill=c=>({type:"pattern",pattern:"solid",fgColor:{argb:c}});
const borda={top:{style:"thin",color:{argb:LINHA}},bottom:{style:"thin",color:{argb:LINHA}},left:{style:"thin",color:{argb:LINHA}},right:{style:"thin",color:{argb:LINHA}}};

async function exportar({meta,cells,areas,year}){
  await load();
  const wb=new ExcelJS.Workbook();

  const w0=wb.addWorksheet("Como preencher",{views:[{showGridLines:false}]});
  w0.columns=[{width:96}];
  const L=["A minha mandala "+year,
    "1. Na folha \""+S_OBJ+"\", escreve o teu grande objetivo e o nome das oito áreas.",
    "2. Na folha \""+S_HAB+"\", preenche as casas que quiseres. Cada área tem oito casas. As que deixares vazias ficam vazias na grelha.",
    "3. Tipo, Estado e Automático têm listas para escolher. Na Data de início escreve o dia (por exemplo 12/06/2027). A data só conta em hábitos planeados ou ativos.",
    "4. Guarda o ficheiro em formato Excel (.xlsx). Na página, abre \"Excel e PDF\" e escolhe \"Importar Excel\".",
    "Não mudes os números da coluna Casa nem os títulos das colunas: é por eles que a página encontra cada hábito.",
    "Importar substitui a grelha que estiver aberta na página."];
  L.forEach((t,i)=>{const r=w0.getRow(i+1);r.getCell(1).value=t;r.getCell(1).alignment={wrapText:true,vertical:"middle"};r.getCell(1).font=i?{name:"Calibri",size:12,color:{argb:INK}}:{name:"Calibri",size:20,bold:true,color:{argb:INK}};r.height=i?36:40;if(!i)r.getCell(1).fill=fill(AMARELO)});

  const w1=wb.addWorksheet(S_OBJ,{views:[{state:"frozen",ySplit:1,showGridLines:false}]});
  w1.columns=[{width:18},{width:42},{width:80}];
  w1.addRow(["O quê","Nome","Descrição (opcional)"]);
  w1.addRow(["Grande objetivo",meta.center||"",meta.centerDesc||""]);
  for(let a=0;a<8;a++)w1.addRow(["Área "+(a+1),areas[a],meta.areaDesc?.[a]||""]);
  w1.eachRow((r,i)=>{r.eachCell({includeEmpty:true},(c,k)=>{c.border=borda;c.font={name:"Calibri",size:11,bold:i===1||k===1,color:{argb:i===1?"FFFFFFFF":INK}};c.alignment={wrapText:true,vertical:"middle"};if(i===1)c.fill=fill(INK);else if(i===2)c.fill=fill(AMARELO);else if(k===1)c.fill=fill(CLARO);if(i>1&&k>1)c.numFmt="@"});r.height=i===1?24:32});
  const tam=(n,q)=>({type:"textLength",operator:"lessThanOrEqual",formulae:[n],allowBlank:true,showErrorMessage:true,errorTitle:"Texto comprido",error:q+" pode ter até "+n+" caracteres."});
  for(let i=2;i<=10;i++){w1.getCell("B"+i).dataValidation=tam(MAX.nome,"O nome");w1.getCell("C"+i).dataValidation=tam(MAX.desc,"A descrição")}

  const w2=wb.addWorksheet(S_HAB,{views:[{state:"frozen",xSplit:3,ySplit:1,showGridLines:false}]});
  w2.columns=[{width:7},{width:26},{width:34},{width:56},{width:12},{width:13},{width:16},{width:13}];
  w2.addRow(["Casa","Área","Hábito","Objetivo, mínimo ou frequência","Tipo","Estado","Data de início","Automático"]);
  for(let n=1;n<=64;n++){
    const a=Math.floor((n-1)/8),c=cells[n]&&cells[n].name?cells[n]:null;
    const comMes=c&&(c.status==="planeado"||c.status==="ativo");
    w2.addRow([n,{formula:"'"+S_OBJ+"'!B"+(a+3),result:areas[a]},c?c.name:null,c?c.detail||null:null,c?TIPOS[c.kind]||"Hábito":null,c?ESTADOS[c.status]||"Ideia":null,comMes?dataXl(c.start):null,c?(c.auto?"Sim":"Não"):null]);
  }
  const lista=f=>({type:"list",allowBlank:true,formulae:[f],showErrorMessage:true,errorTitle:"Escolhe da lista",error:"Escolhe uma das opções da lista."});
  w2.eachRow((r,i)=>{
    for(let k=1;k<=8;k++){const c=r.getCell(k);c.border=borda;c.alignment={wrapText:true,vertical:"middle",horizontal:k===1||k>4?"center":"left"};
      c.font={name:"Calibri",size:11,bold:i===1||k===3,color:{argb:i===1?"FFFFFFFF":INK}};
      if(i===1)c.fill=fill(INK);else if(k<3)c.fill=fill(CLARO);
      if(i>1&&k>2)c.numFmt=k===7?"dd/mm/yyyy":"@"}
    r.height=i===1?24:30;if(i===1)return;
    if((i-2)%8===0)for(let k=1;k<=8;k++)r.getCell(k).border={...borda,top:{style:"medium",color:{argb:INK}}};
    r.getCell(3).dataValidation=tam(MAX.nome,"O nome");
    r.getCell(4).dataValidation=tam(MAX.detalhe,"Este texto");
    r.getCell(5).dataValidation=lista('"'+Object.values(TIPOS).join(",")+'"');
    r.getCell(6).dataValidation=lista('"'+Object.values(ESTADOS).join(",")+'"');
    r.getCell(7).dataValidation={type:"date",operator:"between",allowBlank:true,formulae:[new Date(Date.UTC(year-1,0,1)),new Date(Date.UTC(year,11,31))],showErrorMessage:true,errorTitle:"Data",error:"Escreve uma data entre 1/1/"+(year-1)+" e 31/12/"+year+"."};
    r.getCell(8).dataValidation=lista('"Sim,Não"');
  });
  w2.addConditionalFormatting({ref:"F2:F65",rules:["ativo","planeado","pausa"].map((s,i)=>({type:"expression",priority:i+1,formulae:['$F2="'+ESTADOS[s]+'"'],style:{fill:{type:"pattern",pattern:"solid",bgColor:{argb:COR[s]}}}}))});
  w2.autoFilter="A1:H65";
  w2.pageSetup={orientation:"landscape",fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9};
  const buf=await wb.xlsx.writeBuffer();
  return new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}

function val(cell){
  let v=cell.value;
  if(v&&typeof v==="object"&&!(v instanceof Date)){
    if("result" in v||"formula" in v||"sharedFormula" in v)v=v.result;
    if(v&&typeof v==="object"&&!(v instanceof Date)){if(v.richText)v=v.richText.map(t=>t.text).join("");else if("text" in v)v=typeof v.text==="object"&&v.text?.richText?v.text.richText.map(t=>t.text).join(""):v.text;else v=""}
  }
  return v==null?"":v;
}
const txt=cell=>{const v=val(cell);return v instanceof Date?v.toISOString().slice(0,10):String(v).trim()};
/* devolve "AAAA-MM-DD" (ou "AAAA-MM" se só houver mês), "" se vazio, ou null se não se percebe */
function lerMes(v,year){
  if(v instanceof Date){const y=v.getUTCFullYear();return y>=2000&&y<=2099?y+"-"+String(v.getUTCMonth()+1).padStart(2,"0")+"-"+String(v.getUTCDate()).padStart(2,"0"):null}
  if(typeof v==="number"&&v>30000&&v<80000)return lerMes(new Date(Math.round((v-25569)*864e5)),year);
  const t=plain(v).replace(/\bde\b/g," ").replace(/[.,]/g," ").replace(/\s+/g," ").trim();if(!t)return"";
  const f=(y,m)=>{y=+y;if(y<100)y+=2000;m=+m;return m>=1&&m<=12&&y>=2000&&y<=2099?y+"-"+String(m).padStart(2,"0"):null};
  const fd=(y,mo,d)=>{const s=f(y,mo);if(!s)return null;d=+d;const dt=new Date(Date.UTC(+s.slice(0,4),+s.slice(5)-1,d));return dt.getUTCDate()===d?s+"-"+String(d).padStart(2,"0"):null};
  let m;
  if(m=/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(t))return fd(m[1],m[2],m[3]);
  if(m=/^(\d{4})[-\/](\d{1,2})$/.exec(t))return f(m[1],m[2]);
  if(m=/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4}|\d{2})$/.exec(t))return fd(m[3],m[2],m[1]);
  if(m=/^(\d{1,2}) ([a-z]{3,})[ \/-]*(\d{4}|\d{2})?$/.exec(t)){const i=MES.findIndex(x=>plain(x).startsWith(m[2]));return i<0?null:fd(m[3]||year,i+1,m[1])}
  if(m=/^(\d{1,2})[-\/](\d{4})$/.exec(t))return f(m[2],m[1]);
  if(m=/^(\d{1,2})$/.exec(t))return f(year,m[1]);
  if(m=/^([a-z]{3,})[ \/-]*(\d{4}|\d{2})?$/.exec(t)){const i=MES.findIndex(x=>plain(x).startsWith(m[1]));return i<0?null:f(m[2]||year,i+1)}
  return null;
}
const chave=(o,t)=>{const p=plain(t);return Object.keys(o).find(k=>plain(o[k])===p||k===p)};

/* Lê um .xlsx e devolve {meta, cells, avisos}. Lança Error("formato") se não for um ficheiro desta página. */
async function importar(buffer,{year,areasBase}){
  await load();
  const wb=new ExcelJS.Workbook();
  try{await wb.xlsx.load(buffer)}catch(e){throw new Error("formato")}
  const avisos=[],cells={};
  let hab=null,cab=0,col={};
  const nomes={casa:"casa",habito:"nome","objetivo, minimo ou frequencia":"detalhe",tipo:"tipo",estado:"estado","data de inicio":"mes","mes de inicio":"mes",automatico:"auto"};
  for(const ws of wb.worksheets){
    for(let r=1;r<=Math.min(ws.rowCount,10)&&!hab;r++){
      const c={};ws.getRow(r).eachCell((x,k)=>{const h=nomes[plain(txt(x))];if(h&&!c[h])c[h]=k});
      if(c.casa&&c.nome){hab=ws;cab=r;col=c}
    }
    if(hab)break;
  }
  if(!hab)throw new Error("formato");
  const corta=(t,n,q)=>{if(t.length>n){avisos.push(q+": texto cortado aos "+n+" caracteres.");return t.slice(0,n)}return t};

  const meta={center:"",centerDesc:"",areas:areasBase.slice(),areaDesc:Array(8).fill("")};
  for(const ws of wb.worksheets){
    if(ws===hab)continue;
    ws.eachRow(r=>{const k=plain(txt(r.getCell(1))),m=/^area ([1-8])$/.exec(k);
      if(k!=="grande objetivo"&&!m)return;
      const q=m?"Área "+m[1]:"Grande objetivo",nome=corta(txt(r.getCell(2)),MAX.nome,q),desc=corta(txt(r.getCell(3)),MAX.desc,q);
      if(m){if(nome)meta.areas[m[1]-1]=nome;meta.areaDesc[m[1]-1]=desc}else{meta.center=nome;meta.centerDesc=desc}});
  }
  for(let i=cab+1;i<=hab.rowCount;i++){
    const r=hab.getRow(i),g=k=>col[k]?r.getCell(col[k]):{value:null};
    const n=Number(txt(g("casa"))),nome=txt(g("nome")),det=txt(g("detalhe"));
    if(!nome){if(det&&n)avisos.push("Casa "+n+": tem detalhe mas não tem nome, por isso ficou de fora.");continue}
    if(!Number.isInteger(n)||n<1||n>64){avisos.push("Linha "+i+" (\""+nome.slice(0,30)+"\"): falta o número da casa, de 1 a 64. Ficou de fora.");continue}
    if(cells[n]){avisos.push("Casa "+n+": aparece duas vezes. Ficou a primeira.");continue}
    const q="Casa "+n;
    const mes=lerMes(val(g("mes")),year);
    if(mes===null)avisos.push(q+": não percebi a data de início \""+txt(g("mes"))+"\".");
    const et=txt(g("estado"));let status=et?chave(ESTADOS,et)||({activo:"ativo",planejado:"planeado"})[plain(et)]:(mes?"planeado":"ideia");
    if(!status){avisos.push(q+": não conheço o estado \""+et+"\". Ficou como Ideia.");status="ideia"}
    const tt=txt(g("tipo"));let kind=tt?chave(TIPOS,tt):"habito";
    if(!kind){avisos.push(q+": não conheço o tipo \""+tt+"\". Ficou como Hábito.");kind="habito"}
    const c={n,name:corta(nome,MAX.nome,q),detail:corta(det,MAX.detalhe,q),kind,status,auto:["sim","s","x","a","yes","true","verdadeiro","1"].includes(plain(txt(g("auto"))))};
    if(mes){if(status==="planeado"||status==="ativo"){c.start=mes}else avisos.push(q+": a data de início só conta em hábitos planeados ou ativos, por isso foi ignorada.")}
    cells[n]=c;
  }
  return{meta,cells,avisos};
}
return{exportar,importar};
})();

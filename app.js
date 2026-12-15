{
/* As áreas começam em branco, como num modelo. Enquanto não têm nome, aparecem como "Área 1", "Área 2"… */
const AREAS=Array(8).fill("");
const POS=[0,1,2,3,5,6,7,8];
const ST={ativo:"Ativo",planeado:"Planeado",ideia:"Ideia",pausa:"Em pausa"};
const MES=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const YEAR=2027,START_MIN=(YEAR-1)+"-01-01",START_MAX=YEAR+"-12-31";
const pad=n=>String(n).padStart(2,"0");
/* Data de início: "AAAA-MM-DD". Ainda aceita "AAAA-MM" (só o mês), das versões antigas e do Excel. */
const okDate=(y,m,d)=>{const t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()===y&&t.getUTCMonth()===m-1&&t.getUTCDate()===d};
const norm=v=>{
  if(typeof v==="number"&&v>=1&&v<=12)return YEAR+"-"+pad(v);
  if(typeof v!=="string")return"";
  let m=/^(\d{4})-(0[1-9]|1[0-2])$/.exec(v);if(m)return v;
  m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v);return m&&okDate(+m[1],+m[2],+m[3])?v:"";
};
const ym=v=>{const t=norm(v);return t?t.split("-").map(Number):null};
const mLabel=v=>{const t=ym(v);if(!t)return"";const y=t[0]!==YEAR?" de "+t[0]:"";return t[2]?t[2]+" de "+MES[t[1]-1]+y:MES[t[1]-1]+(t[0]!==YEAR?" "+t[0]:"")};
const mShort=v=>{const t=ym(v);return t?(t[2]?t[2]+" ":"")+MES[t[1]-1].slice(0,3)+(t[0]!==YEAR?" "+String(t[0]).slice(2):""):""};
const dayKey=v=>{const t=norm(v);return t?(t.length===7?t+"-01":t):""};
const hasStart=c=>c&&(c.status==="planeado"||c.status==="ativo")&&norm(c.start);
const startTxt=c=>{if(!hasStart(c))return"";const d=ym(c.start)[2];return(c.status==="ativo"?"Desde ":d?"Começa a ":"Começa em ")+mLabel(c.start)};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $=id=>document.getElementById(id);
/* A grelha vive só aqui, na memória da página. Nada é guardado nem enviado. */
const emptyMeta=()=>({center:"O meu grande objetivo",centerDesc:"",areas:AREAS.slice(),areaDesc:Array(8).fill("")});
let cells={},meta=emptyMeta();
let cur=0,edit=null,filter="todos",dirty=false;
const areaName=a=>meta.areas?.[a]||"";
const areaLabel=a=>areaName(a)||"Área "+(a+1);
const areaDesc=a=>meta.areaDesc?.[a]||"";
function setDesc(el,t){el.textContent=t;el.hidden=!t}

function stats(){
  const v=Object.values(cells).filter(c=>c&&c.name);
  const act=v.filter(c=>c.status==="ativo").length,au=v.filter(c=>c.auto).length;
  $("stats").textContent=`${v.length} de 64 casas · ${act} ${act===1?"ativo":"ativos"} · ${au} ${au===1?"automático":"automáticos"}`;
}
function cellCls(c){return c&&c.name?"s-"+(c.status||"ideia"):"empty"}
const ph=a=>areaName(a)?"":" ph";
function renderGrid(){
  const blocks=[];
  for(let b=0;b<9;b++){
    if(b===4){
      const inner=[];
      for(let i=0;i<9;i++){
        if(i===4)inner.push(`<div class="c mid"><span class="mt">${esc(meta.center)}</span></div>`);
        else{const a=POS.indexOf(i);inner.push(`<div class="c" style="font-size:12px"><span class="mt${ph(a)}">${esc(areaLabel(a))}</span></div>`)}
      }
      blocks.push(`<div class="blk center" role="button" tabindex="0" aria-label="Ver tudo o que escreveste"><div class="lbl">${esc(meta.center)}</div><div class="g">${inner.join("")}</div></div>`);continue;
    }
    const a=POS.indexOf(b);
    const inner=[];
    for(let i=0;i<9;i++){
      if(i===4){inner.push(`<div class="c mid"><span class="mt${ph(a)}">${esc(areaLabel(a))}</span></div>`);continue}
      const n=a*8+POS.indexOf(i)+1,c=cells[n];
      inner.push(`<div class="c ${cellCls(c)}"><span class="n">${c&&c.name?n:""}</span><span class="t">${c&&c.name?esc(c.name):""}</span></div>`);
    }
    blocks.push(`<div class="blk" role="button" tabindex="0" data-a="${a}" aria-label="Abrir ${esc(areaLabel(a))}"><div class="lbl${ph(a)}">${esc(areaLabel(a))}</div><div class="g">${inner.join("")}</div></div>`);
  }
  $("mandala").innerHTML=blocks.join("");
}
function renderCenter(){
  $("aTitle").textContent=meta.center;setDesc($("aDesc"),meta.centerDesc||"");$("sug").hidden=true;$("cfoot").hidden=false;
  const out=[];
  for(let i=0;i<9;i++){
    if(i===4){out.push(`<button class="mid" data-center="1" aria-label="Mudar o objetivo">${esc(meta.center)}</button>`);continue}
    const a=POS.indexOf(i);let k=0;for(let j=1;j<=8;j++)if(cells[a*8+j]?.name)k++;
    out.push(`<button class="ar" data-go="${a}"><span class="nm${ph(a)}">${esc(areaLabel(a))}</span><span class="dt">${k} de 8</span></button>`);
  }
  $("big").innerHTML=out.join("");
}
function renderArea(){
  if(cur<0){renderCenter();return}
  $("sug").hidden=false;$("cfoot").hidden=true;
  const a=cur;$("aTitle").textContent=areaLabel(a);setDesc($("aDesc"),areaDesc(a));
  const out=[];
  for(let i=0;i<9;i++){
    if(i===4){out.push(`<button class="mid" data-area="${a}" aria-label="Mudar o nome da área"><span class="${ph(a)}">${esc(areaLabel(a))}</span>${areaName(a)?"":'<small class="namehint">Toca para dar nome</small>'}</button>`);continue}
    const n=a*8+POS.indexOf(i)+1,c=cells[n];
    if(c&&c.name)out.push(`<button class="${cellCls(c)}" data-n="${n}"><span class="num">${n}</span>${c.auto?'<span class="auto">A</span>':""}<span class="nm">${esc(c.name)}</span>${startTxt(c)?`<span class="st">${startTxt(c)}</span>`:""}<span class="dt">${esc(c.detail)}</span></button>`);
    else out.push(`<button class="empty" data-n="${n}" aria-label="Casa ${n} vazia, juntar hábito"><span class="num">${n}</span><span class="plus">+</span></button>`);
  }
  $("big").innerHTML=out.join("");
  renderSug();
}
/* Ideias: escolhidas aqui na página a partir do que escreveste. A ordem muda sempre que abres a página. */
const POR_VEZ=6,ordem={},pag={},iaIdeias={};let shown=[];
const goalSet=()=>meta.center&&meta.center!==emptyMeta().center;
function baralho(t,n){if(!ordem[t]){const o=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[o[i],o[j]]=[o[j],o[i]]}ordem[t]=o}return ordem[t]}
function renderSug(){
  const a=cur;
  const used=new Set(Object.values(cells).filter(c=>c&&c.name).map(c=>c.name.toLowerCase()));
  /* Área sem nome ou com um nome que nenhum tema conhece: ideias de todos os temas, as que combinam com o objetivo primeiro. */
  const t=MandalaIdeias.tema(areaName(a),areaDesc(a));
  const texto=(goalSet()?meta.center+" "+(meta.centerDesc||""):"")+" "+areaName(a)+" "+areaDesc(a);
  const L=MandalaIdeias.lista(t,texto),o=baralho(t,L.length);
  $("sugHint").hidden=!!areaName(a);
  const banco=o.map(i=>L[i]).filter(x=>!used.has(x.name.toLowerCase())).sort((x,y)=>y.score-x.score);
  const ia=(iaIdeias[a]||[]).filter(x=>!used.has(x.name.toLowerCase())).map(x=>({...x,ia:true}));
  let page=[];
  if(banco.length){const p=pag[a]||0,start=(p*POR_VEZ)%banco.length;page=banco.slice(start,start+POR_VEZ);if(page.length<POR_VEZ&&banco.length>POR_VEZ)page=page.concat(banco.slice(0,POR_VEZ-page.length))}
  shown=ia.concat(page);
  $("sugTitle").textContent=page.some(x=>x.score>0)?"Ideias para esta área, a pensar no teu objetivo":"Ideias para esta área";
  $("moreIdeas").hidden=banco.length<=POR_VEZ;
  $("chips").innerHTML=shown.length?shown.map((x,i)=>`<button data-s="${i}"${x.ia?' class="ia"':""}>${esc(x.name)}${x.auto?"<small>A</small>":""}${x.ia?'<small class="iat">IA</small>':""}</button>`).join(""):'<span class="note">Já usaste todas as ideias desta área.</span>';
  $("aiPrompt").value=aiPedido(a);$("aiMsg").textContent="";
}
function aiPedido(a){
  const tem=[];for(let j=1;j<=8;j++){const c=cells[a*8+j];if(c?.name)tem.push(c.name)}
  return ["Estou a preencher uma grelha mandala (método Harada) para "+YEAR+".",
    "O meu grande objetivo: "+(goalSet()?meta.center+(meta.centerDesc?" ("+meta.centerDesc+")":""):"ainda não o escrevi")+".",
    "Área: "+areaLabel(a)+(areaDesc(a)?" ("+areaDesc(a)+")":"")+".",
    "O que já tenho nesta área: "+(tem.length?tem.join("; "):"nada ainda")+".",
    "",
    "Sugere 8 hábitos pequenos e concretos para esta área que me ajudem a chegar ao objetivo.",
    "Responde em português europeu, uma ideia por linha, neste formato:",
    "Nome curto (até 40 caracteres) — frequência ou mínimo",
    "Sem numeração nem texto antes ou depois."].join("\n");
}
/* Ideias para o nome do objetivo ou da área, no formulário. */
let nomePag=0,nomesShown=[];
function renderNomes(){
  if(!edit)return;
  let L;
  if(edit.center){L=MandalaIdeias.objetivos();baralho("obj",L.length);L=ordem.obj.map(i=>({name:L[i],score:0}));$("nameIdeasTitle").textContent="Ideias de objetivos"}
  else{
    const usadas=new Set(meta.areas.map((x,i)=>i===edit.area?"":String(x).toLowerCase()).filter(Boolean));
    const all=MandalaIdeias.areas(goalSet()?meta.center+" "+(meta.centerDesc||""):"").filter(x=>!usadas.has(x.name.toLowerCase()));
    const o=baralho("areas"+all.length,all.length);
    L=o.map(i=>all[i]).sort((x,y)=>y.score-x.score);
    $("nameIdeasTitle").textContent=L.some(x=>x.score>0)?"Ideias de áreas, a pensar no teu objetivo":"Ideias de áreas";
  }
  const start=(nomePag*8)%Math.max(L.length,1);
  nomesShown=L.slice(start,start+8);if(nomesShown.length<8)nomesShown=nomesShown.concat(L.slice(0,Math.min(8-nomesShown.length,start)));
  $("nameIdeas").innerHTML=nomesShown.map((x,i)=>`<button type="button" data-k="${i}">${esc(x.name)}</button>`).join("");
}
function lerResposta(txt){
  const out=[];
  for(let l of String(txt).split(/\r?\n/)){
    l=l.replace(/\*\*|__|`/g,"").replace(/^\s*(?:[-*•·–—]|\d+[.)º])\s*/,"").trim();
    if(!l||l.length<3||/:$/.test(l))continue;
    const m=/^(.+?)\s+[—–-]\s+(.+)$/.exec(l)||/^(.{3,60}?):\s+(.+)$/.exec(l);
    let name=(m?m[1]:l).trim(),detail=(m?m[2]:"").trim();
    if(name.length>40){const cut=name.slice(0,40);name=cut.slice(0,cut.lastIndexOf(" ")>20?cut.lastIndexOf(" "):40).trim()}
    out.push({name,detail:detail.slice(0,240),auto:false});
    if(out.length>=16)break;
  }
  return out;
}
function renderList(){
  $("lGoal").textContent=meta.center;setDesc($("lDesc"),meta.centerDesc||"");
  const F=[["todos","Todos"],["mes","Por mês"],["ativo","Ativos"],["planeado","Planeados"],["ideia","Ideias"],["auto","Automáticos"]];
  $("filters").innerHTML=F.map(([k,l])=>`<button data-f="${k}" aria-pressed="${filter===k}">${l}</button>`).join("");
  const row=(n,c)=>`<div class="row" role="button" tabindex="0" data-n="${n}"><span class="k">${n}</span><div><b>${esc(c.name)}${c.auto?' <span class="auto" style="position:static">A</span>':""}</b><span>${esc(startTxt(c)?startTxt(c)+(c.detail?" · ":""):"")}${esc(c.detail)}</span></div><span class="pill p-${esc(c.status||"ideia")}">${ST[c.status]||"Ideia"}</span></div>`;
  const g=[];
  if(filter==="mes"){
    const by={};for(const [n,c] of Object.entries(cells)){if(!c?.name||(c.status!=="planeado"&&c.status!=="ativo"))continue;const k=norm(c.start).slice(0,7)||"~";(by[k]=by[k]||[]).push([+n,c])}
    for(const k of Object.keys(by).sort()){by[k].sort((x,y)=>dayKey(x[1].start).localeCompare(dayKey(y[1].start))||x[0]-y[0]);const L=mLabel(k);
      g.push(`<div class="grp"><h3>${k==="~"?"Mês por decidir":L[0].toUpperCase()+L.slice(1)}</h3>${by[k].map(([n,c])=>row(n,c)).join("")}</div>`)}
    $("groups").innerHTML=g.join("")||'<p class="note">Ainda não tens hábitos planeados ou ativos.</p>';return;
  }
  for(let a=0;a<8;a++){
    const rows=[];
    for(let j=1;j<=8;j++){
      const n=a*8+j,c=cells[n];if(!c||!c.name)continue;
      if(filter==="auto"?!c.auto:filter!=="todos"&&c.status!==filter)continue;
      rows.push(row(n,c));
    }
    if(rows.length||filter==="todos")g.push(`<div class="grp"><h3><button data-open="${a}">${esc(areaLabel(a))}</button></h3>${areaDesc(a)?`<p class="ad">${esc(areaDesc(a))}</p>`:""}${rows.join("")||'<div class="emptyA">Ainda sem hábitos. Toca no nome da área para juntar.</div>'}</div>`);
  }
  $("groups").innerHTML=g.join("")||'<p class="note">Nada para mostrar com este filtro.</p>';
}
function renderDue(){
  /* Hoje e daqui a 14 dias, como "AAAA-MM-DD". Um início só com mês conta a partir do dia 1. */
  const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  const now=new Date(),today=iso(now),limit=iso(new Date(now.getFullYear(),now.getMonth(),now.getDate()+14));
  const due=[],soon=[];
  for(const [n,c] of Object.entries(cells)){if(!c?.name||c.status!=="planeado")continue;const k=dayKey(c.start);if(!k)continue;
    if(k<=today)due.push([+n,c]);else if(k<=limit)soon.push([+n,c])}
  const L=due.length?due:soon,el=$("due");
  if(!L.length){el.hidden=true;return}
  L.sort((a,b)=>dayKey(a[1].start).localeCompare(dayKey(b[1].start))||a[0]-b[0]);el.hidden=false;
  el.innerHTML=`<b>${due.length?"Chegou a altura de começar:":"Nas próximas duas semanas começam:"}</b>${L.map(([n,c])=>`<button data-n="${n}">${esc(c.name)}${due.length?"":" · "+esc(mShort(c.start))}</button>`).join("")}`;
}
function render(){renderDue();stats();renderGrid();if($("vArea").classList.contains("on"))renderArea();if($("vList").classList.contains("on"))renderList()}

function show(v){
  $("vGrid").style.display=v==="grid"?"":"none";
  $("vArea").classList.toggle("on",v==="area");
  $("vList").classList.toggle("on",v==="list");
  $("vMethod").classList.toggle("on",v==="method");
  $("vSave").classList.toggle("on",v==="save");
  $("tGrid").setAttribute("aria-pressed",v==="grid"||v==="area");$("tList").setAttribute("aria-pressed",v==="list");$("tMethod").setAttribute("aria-pressed",v==="method");$("tSave").setAttribute("aria-pressed",v==="save");
  if(v==="area")renderArea();if(v==="list")renderList();
  window.scrollTo({top:0});
}
function openEdit(target){
  edit=target;
  const isArea=target.area!==undefined||target.center;
  $("fHabit").hidden=isArea;$("fAreaBox").hidden=!isArea;$("del").hidden=isArea||!cells[target.n]?.name;
  if(isArea){$("eTitle").textContent=target.center?"Grande objetivo":"Área "+(target.area+1);$("fArea").value=target.center?(goalSet()?meta.center:""):areaName(target.area);$("fArea").placeholder=target.center?"O meu grande objetivo":"Por exemplo: Saúde, Família, Dinheiro";$("fAreaDesc").value=target.center?(meta.centerDesc||""):areaDesc(target.area);nomePag=0;renderNomes()}
  else{
    const c=cells[target.n]||target.pre||{};
    $("eTitle").textContent=`Casa ${target.n}`;
    $("fName").value=c.name||"";$("fDetail").value=c.detail||"";$("fKind").value=c.kind||"habito";$("fStatus").value=c.status||"ideia";$("fAuto").checked=!!c.auto;$("fStart").value=dayKey(c.start);$("startBox").hidden=!["planeado","ativo"].includes($("fStatus").value);
  }
  $("sheet").classList.add("on");
  setTimeout(()=>(isArea?$("fArea"):$("fName")).focus(),30);
}
function changed(){setDirty(true);before=null;$("bUndo").hidden=true}
function closeEdit(){$("sheet").classList.remove("on");edit=null}

function setDirty(v){
  dirty=v;$("keep").classList.toggle("on",v);
  $("keepTxt").textContent=v?"Tens alterações por exportar. Se fechares a página, perdem-se.":"Esta página não guarda nada. Para continuares noutro dia, exporta a grelha para Excel.";
  $("keepBtn").hidden=!v;
}
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=""}});

let jsLoad=null;
function loadPdfLib(){
  if(window.jspdf)return Promise.resolve();
  return jsLoad||(jsLoad=new Promise((ok,no)=>{const s=document.createElement("script");s.src="vendor/jspdf.umd.min.js";s.onload=ok;s.onerror=()=>{jsLoad=null;no()};document.head.appendChild(s)}));
}
function saveFile(name,blob){
  const u=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
}
const INK="#1b2a7a",TEAL="#137d8c";
const FILL={ativo:"#ffe14d",planeado:"#fff3a6",pausa:"#d5eef2",ideia:"#ffffff"};
const EMPTY="#eef0f5";
function wrap(g,t,max){
  const out=[];let line="";
  for(const w of String(t).split(/\s+/)){
    const tryL=line?line+" "+w:w;
    if(g.measureText(tryL).width<=max){line=tryL;continue}
    if(line)out.push(line);
    let word=w;while(g.measureText(word).width>max&&word.length>1){let k=word.length;while(k>1&&g.measureText(word.slice(0,k)).width>max)k--;out.push(word.slice(0,k));word=word.slice(k)}
    line=word;
  }
  if(line)out.push(line);return out;
}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function gridCanvas(){
  const S=200,GAP=8,BG=28,P=70,T=220;
  const B=S*3+GAP*2,GW=B*3+BG*2,W=GW+P*2,H=T+GW+150;
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const g=cv.getContext("2d");
  g.fillStyle="#fff";g.fillRect(0,0,W,H);
  g.fillStyle="#d4d8e6";for(let y=18;y<H;y+=30)for(let x=18;x<W;x+=30){g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}
  g.textAlign="center";g.textBaseline="middle";
  g.fillStyle=INK;g.font="700 96px Caveat, cursive";g.fillText("Mandala 2027",W/2,72);
  const ct=meta.center;g.font="700 60px Caveat, cursive";const tw=g.measureText(ct).width+50;
  g.fillStyle="#ffe14d";rr(g,W/2-tw/2,118,tw,62,10);g.fill();g.fillStyle=INK;g.fillText(ct,W/2,150);
  for(let br=0;br<3;br++)for(let bc=0;bc<3;bc++){
    const b=br*3+bc,bx=P+bc*(B+BG),by=T+br*(B+BG);
    g.fillStyle="#fff";rr(g,bx-12,by-12,B+24,B+24,14);g.fill();g.lineWidth=4;g.strokeStyle=INK;g.stroke();
    for(let i=0;i<9;i++){
      const x=bx+(i%3)*(S+GAP),y=by+Math.floor(i/3)*(S+GAP);
      let txt="",num="",fill=EMPTY,bold=false,dash=false,auto=false;
      if(b===4){if(i===4){txt=meta.center;fill="#ffe14d";bold=true}else{txt=areaLabel(POS.indexOf(i));fill="#fff3a6"}}
      else{const a=POS.indexOf(b);
        if(i===4){txt=areaLabel(a);fill="#ffe14d";bold=true}
        else{const n=a*8+POS.indexOf(i)+1,h=cells[n];num=String(n);
          if(h&&h.name){txt=h.name;fill=FILL[h.status]||"#fff";dash=(h.status||"ideia")==="ideia";auto=!!h.auto}}}
      rr(g,x,y,S,S,12);g.fillStyle=fill;g.fill();
      if(dash){g.setLineDash([10,8]);g.lineWidth=2.5;g.strokeStyle=INK;g.stroke();g.setLineDash([])}
      else if(fill!==EMPTY){g.lineWidth=1.5;g.strokeStyle="rgba(27,42,122,.35)";g.stroke()}
      if(num){g.font="700 22px 'Nunito Sans', sans-serif";g.textAlign="left";g.fillStyle=fill===EMPTY?"#a3a9c2":"#5a6390";g.fillText(num,x+14,y+24);g.textAlign="center"}
      if(auto){g.fillStyle=TEAL;rr(g,x+S-44,y+10,32,28,6);g.fill();g.fillStyle="#fff";g.font="800 20px 'Nunito Sans', sans-serif";g.fillText("A",x+S-28,y+25)}
      if(txt){g.fillStyle=INK;
        let fs=bold?50:27;const fam=bold?"Caveat, cursive":"'Nunito Sans', sans-serif";
        const fit=()=>{g.font=`700 ${fs}px ${fam}`;return String(txt).split(/\s+/).every(w=>g.measureText(w).width<=S-28)};
        while(!fit()&&fs>16)fs-=2;
        const lh=fs*(bold?0.9:1.18),L=wrap(g,txt,S-28).slice(0,5);
        L.forEach((l,k)=>g.fillText(l,x+S/2,y+S/2+(k-(L.length-1)/2)*lh+(num?8:0)))}
    }
  }
  const lg=[["Ativo","#ffe14d"],["Planeado","#fff3a6"],["Ideia","#ffffff",1],["Em pausa","#d5eef2"],["Vazio",EMPTY]];
  g.font="600 28px 'Nunito Sans', sans-serif";g.textAlign="left";
  const items=lg.map(l=>[l,g.measureText(l[0]).width+64]);const tot=items.reduce((s,x)=>s+x[1],0)+40+g.measureText("A automático").width;
  let lx=W/2-tot/2;const ly=T+GW+80;
  for(const [[n,c,d],w] of items){rr(g,lx,ly-16,32,32,6);g.fillStyle=c;g.fill();g.lineWidth=2;g.strokeStyle=INK;if(d)g.setLineDash([6,5]);g.stroke();g.setLineDash([]);g.fillStyle=INK;g.fillText(n,lx+42,ly);lx+=w}
  g.fillStyle=TEAL;rr(g,lx,ly-16,32,32,6);g.fill();g.fillStyle="#fff";g.font="800 22px 'Nunito Sans', sans-serif";g.textAlign="center";g.fillText("A",lx+16,ly);
  g.fillStyle=INK;g.textAlign="left";g.font="600 28px 'Nunito Sans', sans-serif";g.fillText("automático",lx+42,ly);
  return cv;
}
async function fontsReady(){try{await Promise.all(["700 60px Caveat","700 27px 'Nunito Sans'"].map(f=>document.fonts.load(f,"Aã")))}catch(e){}}
const ST_FILL={ativo:[255,225,77],planeado:[255,243,166],pausa:[213,238,242],ideia:[255,255,255]};
function buildPdf(img,iw,ih){
  const doc=new window.jspdf.jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
  const W=210,H=297,ink=[27,42,122];
  const s=Math.min((W-16)/iw,(H-16)/ih),w=iw*s,h=ih*s;
  doc.addImage(img,"JPEG",(W-w)/2,(H-h)/2,w,h);
  doc.addPage();
  const head=()=>{doc.setFillColor(255,225,77);doc.rect(0,0,W,22,"F");doc.setTextColor(...ink);doc.setFont("helvetica","bold");doc.setFontSize(17);doc.text("Os meus hábitos · "+meta.center,14,14)};
  head();let y=34;
  if(meta.centerDesc){doc.setFont("helvetica","italic");doc.setFontSize(10);doc.setTextColor(...ink);const cd=doc.splitTextToSize(meta.centerDesc,W-28);doc.text(cd,14,y);y+=cd.length*4.6+6}
  const dots=()=>{doc.setFillColor(214,218,232);for(let yy=26;yy<H-6;yy+=6)for(let xx=6;xx<W;xx+=6)doc.circle(xx,yy,0.25,"F")};
  dots();
  for(let a=0;a<8;a++){
    const list=[];for(let j=1;j<=8;j++){const n=a*8+j;if(cells[n]?.name)list.push([n,cells[n]])}
    if(!list.length)continue;
    if(y>255){doc.addPage();head();dots();y=34}
    doc.setFont("helvetica","bold");doc.setFontSize(13);
    const an=areaLabel(a),aw=doc.getTextWidth(an)+6;
    doc.setFillColor(255,243,166);doc.roundedRect(13,y-5.2,aw,7.4,1.5,1.5,"F");doc.setTextColor(...ink);doc.text(an,16,y);y+=6.5;
    if(areaDesc(a)){doc.setFont("helvetica","italic");doc.setFontSize(9);doc.setTextColor(90,99,144);const dl2=doc.splitTextToSize(areaDesc(a),W-30);doc.text(dl2,15,y);y+=dl2.length*4.2+1.5;doc.setTextColor(...ink)}
    y+=1.5;
    for(const [n,hb] of list){
      doc.setFontSize(9);
      const det=hb.detail?doc.setFont("helvetica","normal").splitTextToSize(hb.detail,150):[];
      const rowH=7+det.length*4.3;
      if(y+rowH>H-10){doc.addPage();head();dots();y=34}
      doc.setFillColor(255,255,255);doc.setDrawColor(210,214,230);doc.roundedRect(13,y-4.8,W-26,rowH,2,2,"FD");
      doc.setFillColor(...ink);doc.circle(20,y-0.6,3.2,"F");doc.setTextColor(255,255,255);doc.setFont("helvetica","bold");doc.setFontSize(7.5);doc.text(String(n),20,y+0.5,{align:"center"});
      doc.setTextColor(...ink);doc.setFontSize(10.5);doc.text(hb.name,26,y+0.6);
      const stt=(ST[hb.status]||"Ideia")+(hasStart(hb)?" · "+mShort(hb.start):""),sw=doc.getTextWidth(stt)*0.82+6;
      doc.setFontSize(8.5);const sx=W-15-sw;
      doc.setFillColor(...(ST_FILL[hb.status]||ST_FILL.ideia));doc.setDrawColor(...ink);
      if((hb.status||"ideia")==="ideia"){doc.setLineDashPattern([1,1],0);doc.roundedRect(sx,y-3.4,sw,5.4,2.7,2.7,"FD");doc.setLineDashPattern([],0)}else doc.roundedRect(sx,y-3.4,sw,5.4,2.7,2.7,"F");
      doc.text(stt,sx+sw/2,y+0.4,{align:"center"});
      if(hb.auto){doc.setFillColor(19,125,140);const ax=sx-14;doc.roundedRect(ax,y-3.4,12,5.4,1.5,1.5,"F");doc.setTextColor(255,255,255);doc.setFontSize(7.5);doc.text("auto",ax+6,y+0.4,{align:"center"});doc.setTextColor(...ink)}
      if(det.length){doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setTextColor(90,99,144);doc.text(det,26,y+5.2);doc.setTextColor(...ink)}
      y+=rowH+2.5;
    }
    y+=4;
  }
  return doc.output("blob");
}
function note(t){$("saveMsg").textContent=t}
$("bPdf").onclick=async()=>{
  const b=$("bPdf");b.disabled=true;b.textContent="A preparar…";
  try{await fontsReady();await loadPdfLib();const cv=gridCanvas();
    saveFile("mandala-"+YEAR+".pdf",buildPdf(cv.toDataURL("image/jpeg",0.92),cv.width,cv.height));note("PDF pronto.")}
  catch(e){note("Não foi possível criar o PDF. Tenta outra vez.")}
  b.disabled=false;b.textContent="Descarregar PDF";
};
$("bImg").onclick=async()=>{await fontsReady();$("imgOut").src=gridCanvas().toDataURL("image/png");$("imgv").classList.add("on")};
$("imgClose").onclick=()=>$("imgv").classList.remove("on");
$("imgv").addEventListener("click",e=>{if(e.target.id==="imgv")$("imgv").classList.remove("on")});
function notes(list){$("impNotes").hidden=!list.length;$("impNotes").innerHTML=list.map(t=>`<li>${esc(t)}</li>`).join("")}
async function exportXlsx(blank){
  const btns=["bExport","bBlank","keepBtn"].map($);btns.forEach(b=>b.disabled=true);
  const m0=blank?emptyMeta():meta,m={...m0,center:m0.center===emptyMeta().center?"":m0.center};
  try{
    const f=await MandalaExcel.exportar({meta:m,cells:blank?{}:cells,areas:AREAS.map((x,i)=>m.areas?.[i]||x),year:YEAR});
    saveFile(blank?"mandala-"+YEAR+"-modelo.xlsx":"mandala-"+YEAR+".xlsx",f);
    notes([]);note(blank?"Modelo pronto. Preenche-o no Excel e importa-o aqui.":"Excel pronto. Guarda-o: é a única cópia da tua grelha.");
    if(!blank)setDirty(false);
  }catch(e){note("Não foi possível criar o Excel. Tenta outra vez.");show("save")}
  btns.forEach(b=>b.disabled=false);
}
$("bExport").onclick=()=>exportXlsx(false);
$("bBlank").onclick=()=>exportXlsx(true);
$("keepBtn").onclick=()=>exportXlsx(false);

/* Cópias .json da versão antiga da página */
function readJson(t){
  const d=JSON.parse(t);if(!d||d.app!=="mandala2027"||!d.cells||typeof d.cells!=="object")throw new Error("formato");
  const nc={};for(const [k,v] of Object.entries(d.cells)){const n=+k;if(!(Number.isInteger(n)&&n>=1&&n<=64&&v&&v.name))continue;
    nc[n]={n,name:String(v.name).slice(0,40),detail:String(v.detail||"").slice(0,240),kind:["habito","regra","objetivo"].includes(v.kind)?v.kind:"habito",status:Object.hasOwn(ST,v.status)?v.status:"ideia",auto:!!v.auto};
    if(["planeado","ativo"].includes(nc[n].status)&&norm(v.start))nc[n].start=norm(v.start)}
  return{cells:nc,avisos:[],meta:{center:String(d.meta?.center||"").slice(0,40),centerDesc:String(d.meta?.centerDesc||"").slice(0,400),areas:AREAS.map((x,i)=>String(d.meta?.areas?.[i]||x).slice(0,40)),areaDesc:AREAS.map((x,i)=>String(d.meta?.areaDesc?.[i]||"").slice(0,400))}};
}
let before=null;
$("fileIn").addEventListener("change",async e=>{
  const f=e.target.files?.[0];e.target.value="";if(!f)return;
  notes([]);$("bUndo").hidden=true;
  if(f.size>5e6){note("Este ficheiro é demasiado grande para ser uma grelha.");return}
  note("A ler o ficheiro…");
  try{
    const d=/\.json$/i.test(f.name)?readJson(await f.text()):await MandalaExcel.importar(await f.arrayBuffer(),{year:YEAR,areasBase:AREAS});
    before={cells,meta,dirty};
    cells=d.cells;meta={...d.meta,center:d.meta.center||emptyMeta().center};
    setDirty(false);render();
    const k=Object.keys(cells).length;
    note(`Grelha importada: ${k} ${k===1?"hábito":"hábitos"}.`+(d.avisos.length?" Vê estas notas:":""));notes(d.avisos);$("bUndo").hidden=false;
  }catch(err){note("Não consegui ler este ficheiro. Usa um Excel (.xlsx) exportado desta página ou o modelo vazio. A tua grelha não mudou.")}
});
$("bUndo").onclick=()=>{if(!before)return;cells=before.cells;meta=before.meta;setDirty(before.dirty);before=null;$("bUndo").hidden=true;notes([]);render();note("Importação anulada. Voltaste à grelha que tinhas.")};

$("fStart").min=START_MIN;$("fStart").max=START_MAX;
$("nameIdeas").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(!b)return;const x=nomesShown[+b.dataset.k];if(x){$("fArea").value=x.name;$("fArea").focus()}});
$("nameMore").onclick=()=>{nomePag++;renderNomes()};
$("fStatus").addEventListener("change",()=>{$("startBox").hidden=!["planeado","ativo"].includes($("fStatus").value)});
$("due").addEventListener("click",e=>{const b=e.target.closest("[data-n]");if(b)openEdit({n:+b.dataset.n})});
$("form").addEventListener("submit",e=>{
  e.preventDefault();if(!edit)return;
  if(edit.center||edit.area!==undefined){
    const v=$("fArea").value.trim();
    const dsc=$("fAreaDesc").value.trim();
    if(edit.center){meta.center=v||emptyMeta().center;meta.centerDesc=dsc}else{meta.areas=(meta.areas||AREAS).slice();meta.areas[edit.area]=v;meta.areaDesc=(meta.areaDesc||Array(8).fill("")).slice();meta.areaDesc[edit.area]=dsc}
  }else{
    const name=$("fName").value.trim();
    if(!name){closeEdit();return}
    const c={n:edit.n,name,detail:$("fDetail").value.trim(),kind:$("fKind").value,status:$("fStatus").value,auto:$("fAuto").checked};
    if((c.status==="planeado"||c.status==="ativo")&&norm($("fStart").value))c.start=$("fStart").value;
    cells[edit.n]=c;
  }
  $("saveNote").textContent="";changed();closeEdit();render();
});
$("cancel").onclick=closeEdit;
$("del").onclick=()=>{if(!edit||edit.n===undefined)return;delete cells[edit.n];changed();closeEdit();render()};
$("sheet").addEventListener("click",e=>{if(e.target.id==="sheet")closeEdit()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&edit)closeEdit()});

$("mandala").addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b){cur=+b.dataset.a;show("area")}else if(e.target.closest(".center")){cur=-1;show("area")}});
$("mandala").addEventListener("keydown",e=>{if(e.key!=="Enter"&&e.key!==" ")return;const b=e.target.closest("[data-a]");if(b){e.preventDefault();cur=+b.dataset.a;show("area")}else if(e.target.closest(".center")){e.preventDefault();cur=-1;show("area")}});
$("big").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.go!==undefined){cur=+b.dataset.go;renderArea();window.scrollTo({top:0});return}if(b.dataset.center){openEdit({center:true});return}if(b.dataset.area!==undefined)openEdit({area:+b.dataset.area});else openEdit({n:+b.dataset.n})});
$("chips").addEventListener("click",e=>{
  const b=e.target.closest("[data-s]");if(!b)return;
  const x=shown[+b.dataset.s];if(!x)return;
  let n=null;for(let j=1;j<=8;j++){const k=cur*8+j;if(!cells[k]?.name){n=k;break}}
  if(!n){$("saveNote").textContent="Esta área já está cheia. Apaga uma casa para juntar outra ideia.";return}
  openEdit({n,pre:{name:x.name,detail:x.detail,auto:!!x.auto,status:"ideia",kind:"habito"}});
});
$("moreIdeas").onclick=()=>{pag[cur]=(pag[cur]||0)+1;renderSug()};
$("aiOpen").onclick=()=>{const box=$("aiBox"),open=box.hidden;box.hidden=!open;$("aiOpen").setAttribute("aria-expanded",open);$("aiMsg").textContent="";if(open)$("aiPrompt").value=aiPedido(cur)};
$("aiCopy").onclick=async()=>{
  const ta=$("aiPrompt");let ok=false;
  try{await navigator.clipboard.writeText(ta.value);ok=true}catch(e){try{ta.focus();ta.select();ok=document.execCommand("copy")}catch(e2){}}
  $("aiMsg").textContent=ok?"Pedido copiado. Cola-o na IA que usas e depois traz a resposta para aqui.":"Não consegui copiar. Seleciona o texto do pedido e copia-o à mão.";
};
$("aiUse").onclick=()=>{
  const L=lerResposta($("aiAnswer").value);
  if(!L.length){$("aiMsg").textContent="Não encontrei ideias no texto. Cola a resposta com uma ideia por linha.";return}
  iaIdeias[cur]=L;$("aiAnswer").value="";renderSug();
  $("aiMsg").textContent=`${L.length} ${L.length===1?"ideia juntada":"ideias juntadas"} às sugestões, marcadas com IA. Toca numa para a pores numa casa.`;
};
$("editGoal").onclick=()=>openEdit({center:true});
$("groups").addEventListener("click",e=>{const o=e.target.closest("[data-open]");if(o){cur=+o.dataset.open;show("area");return}const r=e.target.closest("[data-n]");if(r)openEdit({n:+r.dataset.n})});
$("groups").addEventListener("keydown",e=>{if(e.key==="Enter"){const r=e.target.closest("[data-n]");if(r)openEdit({n:+r.dataset.n})}});
$("filters").addEventListener("click",e=>{const b=e.target.closest("[data-f]");if(b){filter=b.dataset.f;renderList()}});
$("back").onclick=()=>show("grid");
$("prev").onclick=()=>{cur=cur<0?7:(cur+7)%8;renderArea()};
$("next").onclick=()=>{cur=cur<0?0:(cur+1)%8;renderArea()};
$("seeAll").onclick=()=>show("list");
$("tGrid").onclick=()=>show("grid");
$("tList").onclick=()=>show("list");
$("tMethod").onclick=()=>show("method");
$("tSave").onclick=()=>show("save");

setDirty(false);render();
}

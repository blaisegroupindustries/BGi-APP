(()=>{
const cfg=window.BGI_CONFIG||{},root=document.documentElement;
const sb=cfg.url&&cfg.key&&window.supabase?supabase.createClient(cfg.url,cfg.key):null;
let user=null,role=null,busy=false,again=false,timer,prompt_=null,status="Por sincronizar";
const gate=document.createElement("div");gate.id="gate";document.body.appendChild(gate);
const $=s=>document.querySelector(s);
const box=h=>{gate.innerHTML=`<div class="gin"><img src="icon-192.png" alt="BGI" style="display:block;width:110px;margin:0 auto 8px;border-radius:24px">${h}<span class="ver">Versão 10.2</span></div>`;root.classList.add("gate")};
const open_=()=>{root.classList.remove("gate");gate.innerHTML=""};
const msg=t=>{const m=$("#gm");if(m)m.textContent=t};
const btn=(id,t,p="p")=>`<button class="gb ${p}" id="${id}">${t}</button>`;
const on=(id,f)=>{const e=$("#"+id);if(e)e.onclick=f};

const eye=()=>on("eye_",()=>{const i=$("#gp"),show=i.type=="password";i.type=show?"text":"password";$("#eye_").textContent=show?"Ocultar palavra-passe":"Mostrar palavra-passe"});
function login(signup){
box(`<h1>BGI Serviços</h1><p>${signup?"Criar conta":"Entrar"}</p><input id="ge" type="email" placeholder="E-mail" autocomplete="email"><input id="gp" type="password" placeholder="Palavra-passe (mínimo 8)" autocomplete="${signup?"new":"current"}-password">${btn("eye_","Mostrar palavra-passe","")}${btn("go_",signup?"Criar conta":"Entrar")}${btn("gg_","Continuar com Google","")}${btn("sw_",signup?"Já tenho conta":"Criar conta","")}${signup?"":btn("rs_","Esqueci a palavra-passe","")}<p id="gm"></p>`);
eye();on("gg_",async()=>{msg("A abrir o Google...");const{error}=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}});if(error)msg("Não foi possível abrir o Google: "+error.message)});
on("sw_",()=>login(!signup));
on("go_",async()=>{const email=$("#ge").value.trim(),password=$("#gp").value;if(!email||password.length<8)return msg("Escreva o e-mail e pelo menos 8 caracteres.");msg("Aguarde...");
const r=signup?await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}):await sb.auth.signInWithPassword({email,password});
if(r.error)return msg(signup?"Não foi possível criar a conta: "+r.error.message:"Não foi possível entrar. Verifique os dados, a ligação e se confirmou o e-mail.");
if(signup&&!r.data.session)return msg("Enviámos um e-mail. Confirme e depois entre.");start()});
on("rs_",async()=>{const e=$("#ge").value.trim();if(!e)return msg("Escreva o e-mail primeiro.");await sb.auth.resetPasswordForEmail(e,{redirectTo:location.origin+location.pathname});msg("Se a conta existir, receberá um e-mail.")});
}
function newPassword(){box(`<h1>Nova palavra-passe</h1><input id="gp" type="password" placeholder="Mínimo 8">${btn("eye_","Mostrar palavra-passe","")}${btn("ok_","Guardar")}<p id="gm"></p>`);
eye();on("ok_",async()=>{const password=$("#gp").value;if(password.length<8)return msg("Mínimo 8 caracteres.");const{error}=await sb.auth.updateUser({password});error?msg(error.message):start()})}

async function logout(){
if(role!="cliente"){await sync();if(status!="Sincronizado"&&!confirm("Há dados por sincronizar que se vão perder. Sair mesmo assim?"))return;
if(!confirm("Sair apaga os dados e anexos deste aparelho. Os anexos não são sincronizados: faça cópia antes. Continuar?"))return}
try{const s=await(await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription();if(s){await sb.from("app_push").delete().eq("endpoint",s.endpoint);await s.unsubscribe()}}catch(e){}
await sb.auth.signOut({scope:"local"});["bgi2","bgi3","bgisync","bgirole","bgidraft","bgi_broken"].forEach(k=>localStorage.removeItem(k));indexedDB.deleteDatabase("bgi-files");location.reload()}

async function client(){
const{data,error}=await sb.from("app_requests").select("*").eq("user_id",user.id).order("id",{ascending:false});
const mine=(await sb.rpc("app_site_data")).data?.processos||[];
box(`<h1>Área do cliente</h1><p>${esc(user.email)}</p>${mine.length?"<h2>Os meus processos</h2>"+mine.map(x=>proc(x)).join(""):""}<textarea id="gt" rows="4" maxlength="1000" placeholder="De que serviço precisa?"></textarea>${btn("sd_","Enviar pedido")}<p id="gm">${error?"Sem ligação.":""}</p>${(data||[]).map(r=>`<div class="gr"><b>${esc(r.estado)}</b><br>${esc(r.texto)}</div>`).join("")}${btn("out_","Sair","")}`);
on("out_",logout);on("sd_",async()=>{const texto=$("#gt").value.trim();if(texto.length<3)return msg("Descreva o pedido.");const{error}=await sb.from("app_requests").insert({texto});error?msg("Não foi enviado."):client()})}

async function access(){
const[t,r]=await Promise.all([role=="admin"?sb.from("app_team").select("*"):{data:[]},sb.from("app_requests").select("*").order("id",{ascending:false}).limit(100)]);
box(`<h1>${role=="admin"?"Acessos e pedidos":"Pedidos de clientes"}</h1>${role=="admin"?`<input id="an" placeholder="Nome"><input id="ae" type="email" placeholder="E-mail de quem já criou conta">${btn("ad_","Adicionar à equipa")}${(t.data||[]).map(m=>`<div class="gr">${esc(m.nome)} ${btn("","Remover","").replace('id=""',`data-rm="${esc(m.user_id)}"`)}</div>`).join("")}`:""}<p id="gm">${t.error||r.error?"Sem ligação.":""}</p><h2>Pedidos</h2>${(r.data||[]).map(q=>`<div class="gr">${esc(q.email)}<br>${esc(q.texto)}<select data-q="${q.id}">${["Recebido","Em curso","Concluído"].map(s=>`<option ${s==q.estado?"selected":""}>${s}</option>`).join("")}</select></div>`).join("")||"<p>Sem pedidos.</p>"}${btn("bk_","Voltar","")}`);
on("bk_",open_);on("ad_",async()=>{const{error}=await sb.rpc("app_add_member",{p_email:$("#ae").value,p_nome:$("#an").value});error?msg(error.message):access()});
gate.querySelectorAll("[data-rm]").forEach(b=>b.onclick=async()=>{if(confirm("Remover o acesso desta pessoa?")){await sb.from("app_team").delete().eq("user_id",b.dataset.rm);access()}});
gate.querySelectorAll("[data-q]").forEach(s=>s.onchange=async()=>{const{error}=await sb.from("app_requests").update({estado:s.value}).eq("id",s.dataset.q);if(error)msg("Não foi guardado.")})}

const proc=(x,team)=>`<div class="gr"><b>${esc(x.title||x.service||"Processo")}</b><br>${esc([x.service,x.stage,x.progress!=null?x.progress+"%":""].filter(Boolean).join(" · "))}${team?`<br>${esc(x.client_email||"")}${x.notes?"<br>"+esc(x.notes):""}`:""}</div>`;
const ed=(k,i)=>`<button class="gb" data-e="${k}:${i}">Editar</button>`;
const FORM={processo:{client_email:"E-mail do cliente",title:"Título",service:"Serviço",stage:"Fase",progress:"Progresso (0 a 100)",notes:"Notas"},pessoa:{full_name:"Nome",phone:"Telefone",company:"Empresa"},factura:{amount:"Valor",due:"Vencimento (AAAA-MM-DD)",status:"Estado"}};
function edit(kind,x,all){box(`<h1>${x.id==null?"Novo":"Editar"} ${kind}</h1>${Object.entries(FORM[kind]).map(([k,l])=>`<label>${l}<${k=="notes"?"textarea rows=\"4\"":"input"} data-k="${k}" ${k=="stage"||k=="status"?`list="l_${k}"`:""} ${k=="notes"?"":`value="${esc(x[k]??"")}"`}>${k=="notes"?esc(x[k]??"")+"</textarea>":""}</label>`).join("")}${["stage","status"].map(k=>`<datalist id="l_${k}">${[...new Set(all.map(r=>r[k]).filter(Boolean))].map(v=>`<option value="${esc(v)}">`).join("")}</datalist>`).join("")}${btn("sv_","Guardar")}${btn("bk_","Cancelar","")}<p id="gm"></p>`);
on("bk_",site);on("sv_",async()=>{const p={};gate.querySelectorAll("[data-k]").forEach(i=>p[i.dataset.k]=i.value.trim()===""?null:i.value.trim());$("#sv_").disabled=true;msg("A guardar...");
const{error}=await sb.rpc("app_site_save",{p_kind:kind,p_id:x.id==null?null:String(x.id),p});if(error){$("#sv_").disabled=false;return msg("Não foi guardado: "+error.message)}site()})}
async function site(){box("<p>A carregar...</p>");const{data,error}=await sb.rpc("app_site_data");
if(error){box(`<h1>Dados do site</h1><p>Não foi possível ler: ${esc(error.message)}</p>${btn("bk_","Voltar","")}`);return on("bk_",open_)}
const P=data.pessoas||[],adm=P.filter(p=>p.role=="admin"),cli=P.filter(p=>p.role!="admin"),pr=data.processos||[],f=data.facturas||[];
const pessoa=(p,i)=>`<div class="gr"><b>${esc(p.full_name||p.email)}</b><br>${esc([p.company,p.email,p.phone].filter(Boolean).join(" · "))}${role=="admin"?ed("pessoa",P.indexOf(p)):""}</div>`;
const sec=(t,a,h)=>`<h2>${t} (${a.length})</h2>${a.map(h).join("")||"<p>Nada a mostrar.</p>"}`;
box(`<h1>Dados do site</h1><input id="sq" type="search" placeholder="Procurar">${btn("np_","Novo processo")}${sec("Processos",pr,(x,i)=>proc(x,true).replace(/<\/div>$/,ed("processo",i)+"</div>"))}${sec("Clientes",cli,pessoa)}${sec("Administradores",adm,pessoa)}${role=="admin"?sec("Facturas",f,x=>`<div class="gr"><b>${esc(x.title||x.ref||"Factura")}</b><br>${esc([x.amount+" "+(x.currency||""),x.status,x.due,x.client_email].filter(Boolean).join(" · "))}${ed("factura",f.indexOf(x))}</div>`):""}${btn("bk_","Voltar","")}`);
on("bk_",open_);const L={processo:pr,pessoa:P,factura:f};on("np_",()=>edit("processo",{},pr));
gate.querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>{const[k,i]=b.dataset.e.split(":");edit(k,L[k][+i],L[k])});$("#sq").oninput=e=>gate.querySelectorAll(".gr").forEach(d=>d.hidden=!d.textContent.toLowerCase().includes(e.target.value.toLowerCase()))}

/* sincronização */
const COLS=["leads","tasks","events","docs","posts","services","props","pays","renew"];
const st=o=>JSON.stringify(o,(k,v)=>v&&typeof v=="object"&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v);
const SECRET=["services","props","pays","renew"];
const bare=x=>{const{val,...o}=x;return o};
const shared=()=>({co:S.cfg.co,team:S.cfg.team,msgs:S.cfg.msgs,nota:S.cfg.nota,n:S.n});
async function sync(){
if(!sb||!user||role=="cliente"||cur||pops.length)return;if(busy){again=true;return}busy=true;
try{
const rows=[];for(let i=0;;i+=1000){const{data,error}=await sb.from("app_items").select("col,id,data,deleted").order("col").order("id").range(i,i+999);if(error)throw error;rows.push(...data);if(data.length<1000)break}
if(cur||pops.length)return;
const snap=JSON.parse(localStorage.bgisync||"{}"),rem=new Map(rows.map(r=>[r.col+":"+r.id,r])),loc=new Map(),up=[],next={};
const adm=role=="admin",cols=adm?COLS:COLS.filter(c=>!SECRET.includes(c));
cols.forEach(c=>S[c].forEach(x=>loc.set(c+":"+x.id,c=="leads"?bare(x):x)));loc.set("cfg:1",shared());
if(adm){S.leads.forEach(x=>{if(x.val)loc.set("leadval:"+x.id,{val:x.val})});loc.set("goal:1",{goal:S.cfg.goal})}
for(const k of new Set([...loc.keys(),...rem.keys(),...Object.keys(snap)])){
const[col,id]=k.split(":"),l=loc.get(k),r=rem.get(k),was=snap[k];
const mine=was!==undefined?(l?st(l):null)!==was:l&&!r;
if(mine){up.push({col,id:+id,data:l||r?.data||{},deleted:!l});if(l)next[k]=st(l);continue}
if(!r){if(l)next[k]=was;continue}
if(col=="cfg"){const{n,...rest}=r.data;Object.assign(S.cfg,rest);S.n={prop:Math.max(S.n.prop,n?.prop||0),rec:Math.max(S.n.rec,n?.rec||0)};next[k]=st(shared());continue}
if(col=="leadval"){const x=S.leads.find(x=>x.id==+id);if(x){x.val=r.deleted?"":r.data.val;if(!r.deleted)next[k]=st(r.data)}continue}
if(col=="goal"){S.cfg.goal=r.data.goal;next[k]=st(r.data);continue}
if(!cols.includes(col))continue;
const i=S[col].findIndex(x=>x.id==+id);
if(r.deleted){if(i>=0)S[col].splice(i,1);continue}
const d=col=="docs"?{...r.data,h:clean(r.data.h)}:r.data;
if(col=="leads"&&i>=0&&adm)d.val=S[col][i].val;
i>=0?S[col][i]=d:S[col].push(d);next[k]=st(col=="leads"?bare(d):d)}
for(let i=0;i<up.length;i+=200){const{error}=await sb.from("app_items").upsert(up.slice(i,i+200));if(error)throw error}
localStorage.bgisync=JSON.stringify(next);localStorage.bgi3=JSON.stringify(S);status="Sincronizado";await publish();
if(!cur&&!pops.length&&!gate.innerHTML&&!document.activeElement?.matches("input,textarea,[contenteditable]"))draw();
}catch(e){status="Falhou: "+(e.message||"sem ligação")}finally{busy=false;if(again){again=false;later()}}}
const later=()=>{clearTimeout(timer);timer=setTimeout(sync,2000)};

/* instalação e notificações */
addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt_=e;const b=$("#in_");if(b)b.hidden=false});
const standalone=matchMedia("(display-mode:standalone)").matches||navigator.standalone;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
async function ask(){if(!("Notification"in window))return msg("Este navegador não suporta notificações. No iPhone, instale a app primeiro.");const p=await Notification.requestPermission();if(p=="granted")await subscribe();msg(p=="granted"?"Notificações activadas.":"Não permitidas. Pode mudar nas definições do navegador.")}
function intro(){if(localStorage.bgiintro=="10.2"||$("#intro"))return;const d=document.createElement("div");d.id="intro";
d.innerHTML=`<b>Novidades da versão 10.2</b><p>Clientes e processos do site já podem ser editados na app.</p>${standalone?"":`<button class="gb p" id="in_">Instalar a app</button>`}<button class="gb p" id="nt_">Activar notificações</button><button class="gb" id="no_">Fechar</button><p id="gm2"></p>`;
document.body.appendChild(d);const say=t=>$("#gm2").textContent=t;
on("in_",async()=>{if(!prompt_)return say(ios?"No iPhone: toque em Partilhar e em Adicionar ao ecrã principal.":"Abra o menu do navegador (três pontos) e toque em Instalar app ou Adicionar ao ecrã principal.");prompt_.prompt();await prompt_.userChoice;prompt_=null});
on("nt_",async()=>{if(!("Notification"in window))return say("Instale a app primeiro.");const p=await Notification.requestPermission();if(p=="granted"&&sb)await subscribe();say(p=="granted"?"Notificações permitidas.":"Não permitidas. Mude nas definições do navegador.")});
on("no_",()=>{localStorage.bgiintro="10.2";d.remove()})}
/* quadro de leads */
let board=false;
function kanban(){const m=$("main")||document.body,t=document.createElement("button");t.className="gb";t.textContent=board?"Ocultar quadro":"Ver quadro por estado";t.onclick=()=>{board=!board;draw()};m.appendChild(t);if(!board)return;
const k=document.createElement("div");k.className="kan";k.innerHTML=[...new Set(S.leads.map(x=>x.st||"Novo"))].map(st=>`<div><b>${esc(st)}</b>${S.leads.filter(x=>(x.st||"Novo")==st).map(x=>`<button class="gb" data-l="${Number(x.id)}">${esc(x.t)}</button>`).join("")}</div>`).join("")||"<p>Sem leads.</p>";
m.appendChild(k);k.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>openForm("leads",structuredClone(byId("leads",+b.dataset.l)),false))}
/* avisos com a app fechada */
async function subscribe(){if(!user||role=="cliente"||window.Notification?.permission!="granted"||!cfg.vapid)return false;
try{const reg=await navigator.serviceWorker.ready,key=Uint8Array.from(atob(cfg.vapid.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
const s=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
const{error}=await sb.from("app_push").upsert({endpoint:s.endpoint,user_id:user.id,sub:s.toJSON()});return !error}catch(e){return false}}
async function publish(){if(!S.cfg.remind)return;
const rows=reminders().map(r=>({key:r.t+"|"+r.title+"|"+r.text,t:new Date(r.t).toISOString(),title:r.title,body:r.text,admin_only:/^(Pagamento|Renova)/.test(r.title)})).filter(r=>role=="admin"||!r.admin_only);
const uniq=[...new Map(rows.map(r=>[r.key,r])).values()];
let q=await sb.from("app_reminders").select("key,admin_only").eq("sent",false).gt("t",new Date().toISOString());if(q.error)throw q.error;
const keep=new Set(uniq.map(r=>r.key)),old=q.data.filter(r=>!keep.has(r.key)&&(role=="admin"||!r.admin_only)).map(r=>r.key);
if(old.length)await sb.from("app_reminders").delete().in("key",old);
if(uniq.length){const{error}=await sb.from("app_reminders").upsert(uniq,{onConflict:"key",ignoreDuplicates:true});if(error)throw error}}
/* dinheiro: só o administrador (a base de dados também bloqueia) */
function noMoney(){new MutationObserver(()=>document.querySelectorAll("label").forEach(l=>{if(/^(Valor previsto|Meta de vendas)/.test(l.textContent)){l.style.display="none";if(l.nextElementSibling)l.nextElementSibling.style.display="none"}})).observe(document.body,{childList:true,subtree:true});window.NOMONEY=true;root.classList.add("nomoney");S.pays=[];S.props=[];S.renew=[];S.leads.forEach(x=>delete x.val);S.cfg.goal=0;localStorage.bgi3=JSON.stringify(S)}
const oSchedule=schedule;schedule=()=>{oSchedule();later()};
const oDraw=draw;draw=()=>{if(window.NOMONEY&&["money","prop","services"].includes(pg))pg="home";oDraw();if(pg=="home"&&user){const t=document.createElement("button");t.className="gb p";t.textContent="Clientes e processos do site";t.onclick=site;($("main")||document.body).appendChild(t)}if(pg=="leads")kanban();if(pg!="set"||!user)return;const s=document.createElement("section");s.className="box";
s.innerHTML=`<h2>Conta</h2><p class="m">${esc(user.email)} (${role})<br>${esc(status)}</p>${btn("sy_","Sincronizar agora")}${btn("ac_",role=="admin"?"Acessos e pedidos":"Pedidos de clientes","")}${btn("nf_","Activar notificações","")}${btn("out_","Sair","")}<p class="m" id="gm"></p>`;
($("main")||document.body).appendChild(s);on("sy_",async()=>{await sync();draw()});on("ac_",access);on("nf_",ask);on("out_",logout)};

async function start(){
const{data:{session}}=await sb.auth.getSession();if(!session)return login(false);
user=session.user;const{data,error}=await sb.rpc("app_my_role");
const cache=JSON.parse(localStorage.bgirole||"null");
if(data)role=data,localStorage.bgirole=JSON.stringify({id:user.id,role});
else if(cache?.id==user.id&&!navigator.onLine)role=cache.role;
else{box(`<p>Não foi possível confirmar o seu acesso. ${esc(error?.message||"")}</p>${btn("re_","Tentar de novo")}`);return on("re_",start)}
if(role=="cliente")return client();
if(role!="admin")noMoney();open_();draw();await sync();subscribe()}

if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js");
if(!sb){box("<h1>Falta configurar</h1><p>Falta a chave publishable no ficheiro config.js.</p>");intro();return}
sb.auth.onAuthStateChange(e=>{if(e=="PASSWORD_RECOVERY")setTimeout(newPassword,300)});
addEventListener("online",sync);document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync()});setInterval(sync,60000);
box("<p>A carregar...</p>");start();intro();
})();

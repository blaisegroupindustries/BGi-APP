(()=>{
const cfg=window.BGI_CONFIG||{},root=document.documentElement;
const sb=cfg.url&&cfg.key&&window.supabase?supabase.createClient(cfg.url,cfg.key):null;
let user=null,role=null,busy=false,again=false,timer,prompt_=null,status="Por sincronizar";
const gate=document.createElement("div");gate.id="gate";document.body.appendChild(gate);
const $=s=>document.querySelector(s);
const box=h=>{gate.innerHTML=`<div class="gin"><img src="icon-192.png" alt="BGI" style="display:block;width:110px;margin:0 auto 8px;border-radius:24px">${h}<span class="ver">Versão 16</span></div>`;root.classList.add("gate")};
const open_=()=>{root.classList.remove("gate");gate.innerHTML=""};
const msg=t=>{const m=$("#gm");if(m)m.textContent=t};
const btn=(id,t,p="p")=>`<button class="gb ${p}" id="${id}">${t}</button>`;
const on=(id,f)=>{const e=$("#"+id);if(e)e.onclick=f};

const EYE='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const passField=(auto)=>`<label for="gp">Palavra-passe</label><div class="pw"><input id="gp" type="password" placeholder="Mínimo 8 caracteres" autocomplete="${auto}"><button type="button" id="eye_" aria-label="Mostrar palavra-passe" aria-pressed="false">${EYE}</button></div>`;
const eye=()=>on("eye_",()=>{const i=$("#gp"),show=i.type=="password",e=$("#eye_");i.type=show?"text":"password";e.setAttribute("aria-pressed",show);e.setAttribute("aria-label",show?"Ocultar palavra-passe":"Mostrar palavra-passe")});
const enter=id=>gate.querySelectorAll("input").forEach(i=>i.onkeydown=e=>{if(e.key=="Enter")$("#"+id).click()});
function login(signup){
box(`<div class="lg"><h1>${signup?"Criar a sua conta":"Bem-vindo"}</h1><p class="sub">${signup?"Leva menos de um minuto.":"Entre para continuar."}</p>
<button id="gg_" class="gbtn"><img src="google.svg" alt="" width="22" height="22">Continuar com Google</button>
<p class="or"><span>ou com e-mail</span></p>
<div class="seg"><button id="t_in" aria-pressed="${!signup}">Entrar</button><button id="t_up" aria-pressed="${signup}">Criar conta</button></div>
<label for="ge">E-mail</label><input id="ge" type="email" placeholder="nome@exemplo.com" autocomplete="email">
${passField(signup?"new-password":"current-password")}
${signup?"":'<button id="rs_" class="lnk">Esqueci a palavra-passe</button>'}
<p id="gm" role="status"></p>${btn("go_",signup?"Criar conta":"Entrar")}</div>`);
eye();enter("go_");
on("t_in",()=>signup&&login(false));on("t_up",()=>!signup&&login(true));
on("gg_",async()=>{msg("A abrir o Google...");const{error}=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname}});if(error)msg("Não foi possível abrir o Google: "+error.message)});
on("go_",async()=>{const email=$("#ge").value.trim(),password=$("#gp").value;if(!email||password.length<8)return msg("Escreva o e-mail e pelo menos 8 caracteres.");msg("Aguarde...");
const r=signup?await sb.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}}):await sb.auth.signInWithPassword({email,password});
if(r.error)return msg(signup?"Não foi possível criar a conta: "+r.error.message:"Não foi possível entrar. Verifique os dados e se confirmou o e-mail.");
if(signup&&!r.data.session)return msg("Enviámos um e-mail. Confirme e depois entre.");start()});
on("rs_",async()=>{const e=$("#ge").value.trim();if(!e)return msg("Escreva o e-mail primeiro.");await sb.auth.resetPasswordForEmail(e,{redirectTo:location.origin+location.pathname});msg("Se a conta existir, receberá um e-mail.")});
}
function newPassword(){box(`<div class="lg"><h1>Nova palavra-passe</h1>${passField("new-password")}<p id="gm" role="status"></p>${btn("ok_","Guardar")}</div>`);
eye();enter("ok_");on("ok_",async()=>{const password=$("#gp").value;if(password.length<8)return msg("Mínimo 8 caracteres.");const{error}=await sb.auth.updateUser({password});error?msg(error.message):start()})}

async function logout(){
if(role!="cliente"){await sync();if(status!="Sincronizado"&&!confirm("Há dados por sincronizar que se vão perder. Sair mesmo assim?"))return;
if(!confirm("Sair apaga os dados e anexos deste aparelho. Os anexos não são sincronizados: faça cópia antes. Continuar?"))return}
try{const s=await(await navigator.serviceWorker?.getRegistration())?.pushManager.getSubscription();if(s){await sb.from("app_push").delete().eq("endpoint",s.endpoint);await s.unsubscribe()}}catch(e){}
await sb.auth.signOut({scope:"local"});["bgi2","bgi3","bgisync","bgirole","bgidraft","bgi_broken"].forEach(k=>localStorage.removeItem(k));indexedDB.deleteDatabase("bgi-files");location.reload()}

async function client(){
const{data,error}=await sb.from("app_requests").select("*").eq("user_id",user.id).order("id",{ascending:false});
const mine=(await sb.from("processes").select("*").order("created")).data||[];
box(`<h1>Área do cliente</h1><p>${esc(user.email)}</p>${mine.length?"<h2>Os meus processos</h2>"+mine.map(x=>proc(x)+`<button class="gb p" data-o="${esc(x.id)}">Abrir projecto</button>`).join(""):""}<textarea id="gt" rows="4" maxlength="1000" placeholder="De que serviço precisa?"></textarea>${btn("sd_","Enviar pedido")}<p id="gm">${error?"Sem ligação.":""}</p>${(data||[]).map(r=>`<div class="gr"><b>${esc(r.estado)}</b><br>${esc(r.texto)}</div>`).join("")}${btn("out_","Sair","")}`);
window.BGIx?.client();on("out_",logout);gate.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>project(b.dataset.o,client));on("sd_",async()=>{const texto=$("#gt").value.trim();if(texto.length<3)return msg("Descreva o pedido.");const{error}=await sb.from("app_requests").insert({texto});error?msg("Não foi enviado."):client()})}

async function access(){
const[t,r]=await Promise.all([role=="admin"?sb.from("app_team").select("*"):{data:[]},sb.from("app_requests").select("*").order("id",{ascending:false}).limit(100)]);
box(`<h1>${role=="admin"?"Acessos e pedidos":"Pedidos de clientes"}</h1>${role=="admin"?`<input id="an" placeholder="Nome"><input id="ae" type="email" placeholder="E-mail de quem já criou conta">${btn("ad_","Adicionar à equipa")}${(t.data||[]).map(m=>`<div class="gr">${esc(m.nome)} ${btn("","Remover","").replace('id=""',`data-rm="${esc(m.user_id)}"`)}</div>`).join("")}`:""}<p id="gm">${t.error||r.error?"Sem ligação.":""}</p><h2>Pedidos</h2>${(r.data||[]).map(q=>`<div class="gr">${esc(q.email)}<br>${esc(q.texto)}<select data-q="${q.id}">${["Recebido","Em curso","Concluído"].map(s=>`<option ${s==q.estado?"selected":""}>${s}</option>`).join("")}</select></div>`).join("")||"<p>Sem pedidos.</p>"}${btn("bk_","Voltar","")}`);
on("bk_",open_);on("ad_",async()=>{const{error}=await sb.rpc("app_add_member",{p_email:$("#ae").value,p_nome:$("#an").value});error?msg(error.message):access()});
gate.querySelectorAll("[data-rm]").forEach(b=>b.onclick=async()=>{if(confirm("Remover o acesso desta pessoa?")){await sb.from("app_team").delete().eq("user_id",b.dataset.rm);access()}});
gate.querySelectorAll("[data-q]").forEach(s=>s.onchange=async()=>{const{error}=await sb.from("app_requests").update({estado:s.value}).eq("id",s.dataset.q);if(error)msg("Não foi guardado.")})}

const proc=(x,team)=>`<div class="gr"><b>${esc(x.title||x.service||"Processo")}</b><br>${esc([x.service,x.stage,x.progress!=null?x.progress+"%":""].filter(Boolean).join(" · "))}${team?`<br>${esc(x.client_email||"")}${x.notes?"<br>"+esc(x.notes):""}`:""}</div>`;
const ed=(k,i)=>`<button class="gb" data-e="${k}:${i}">Editar</button>`;
const FORM={processo:{client_email:"E-mail do cliente",title:"Título",service:"Serviço",stage:"Fase",progress:"Progresso (0 a 100)",notes:"Notas"},pessoa:{full_name:"Nome",phone:"Telefone",company:"Empresa"},factura:{amount:"Valor",due:"Vencimento (AAAA-MM-DD)",status:"Estado"}};
function edit(kind,x,all){box(`<h1>${x.id==null?"Novo":"Editar"} ${kind}</h1>${Object.entries(FORM[kind]).map(([k,l])=>`<label>${l}<${k=="notes"?"textarea rows=\"4\"":"input"} data-kk="${k}" ${k=="stage"||k=="status"?`list="l_${k}"`:""} ${k=="notes"?"":`value="${esc(x[k]??"")}"`}>${k=="notes"?esc(x[k]??"")+"</textarea>":""}</label>`).join("")}${["stage","status"].map(k=>`<datalist id="l_${k}">${[...new Set(all.map(r=>r[k]).filter(Boolean))].map(v=>`<option value="${esc(v)}">`).join("")}</datalist>`).join("")}${btn("sv_","Guardar")}${btn("bk_","Cancelar","")}<p id="gm"></p>`);
on("bk_",site);on("sv_",async()=>{const p={};gate.querySelectorAll("[data-kk]").forEach(i=>p[i.dataset.kk]=i.value.trim()===""?null:i.value.trim());$("#sv_").disabled=true;msg("A guardar...");
const{error}=await sb.rpc("app_site_save",{p_kind:kind,p_id:x.id==null?null:String(x.id),p});if(error){$("#sv_").disabled=false;return msg("Não foi guardado: "+error.message)}site()})}
async function site(){box("<p>A carregar...</p>");const{data,error}=await sb.rpc("app_site_data");
if(error){box(`<h1>Dados do site</h1><p>Não foi possível ler: ${esc(error.message)}</p>${btn("bk_","Voltar","")}`);return on("bk_",open_)}
const P=data.pessoas||[],adm=P.filter(p=>p.role=="admin"),cli=clientes(data),pr=data.processos||[],f=data.facturas||[];
const pessoa=(p,i)=>`<div class="gr"><b>${esc(p.full_name||p.email)}</b><br>${esc([p.company,p.email,p.phone].filter(Boolean).join(" · "))}${role=="admin"?p.id?ed("pessoa",P.indexOf(p)):"":""}</div>`;
const sec=(t,a,h)=>`<h2>${t} (${a.length})</h2>${a.map(h).join("")||"<p>Nada a mostrar.</p>"}`;
box(`<h1>Dados do site</h1><input id="sq" type="search" placeholder="Procurar">${btn("np_","Novo processo")}${sec("Processos",pr,(x,i)=>proc(x,true).replace(/<\/div>$/,(role=="admin"?`<button class="gb p" data-o="${esc(x.id)}">Abrir projecto</button>`:"")+ed("processo",i)+"</div>"))}${sec("Clientes",cli,pessoa)}${sec("Administradores",adm,pessoa)}${role=="admin"?sec("Facturas",f,x=>`<div class="gr"><b>${esc(x.title||x.ref||"Factura")}</b><br>${esc([x.amount+" "+(x.currency||""),x.status,x.due,x.client_email].filter(Boolean).join(" · "))}${ed("factura",f.indexOf(x))}</div>`):""}${btn("bk_","Voltar","")}`);
on("bk_",open_);gate.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>project(b.dataset.o,site));const L={processo:pr,pessoa:P,factura:f};on("np_",()=>edit("processo",{},pr));
gate.querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>{const[k,i]=b.dataset.e.split(":");edit(k,L[k][+i],L[k])});$("#sq").oninput=e=>gate.querySelectorAll(".gr").forEach(d=>d.hidden=!d.textContent.toLowerCase().includes(e.target.value.toLowerCase()))}

const clientes=d=>{const P=(d.pessoas||[]).filter(p=>p.role!="admin"),seen=new Set((d.pessoas||[]).map(p=>(p.email||"").toLowerCase()));
(d.processos||[]).forEach(x=>{const e=(x.client_email||"").toLowerCase();if(e&&!seen.has(e)){seen.add(e);P.push({email:x.client_email})}});return P};
async function siteClients(){const s=document.createElement("section");s.className="box";s.id="sc";s.innerHTML="<h2>Clientes do site</h2><p>A carregar...</p>";($("main")||document.body).prepend(s);
const{data,error}=await sb.rpc("app_site_data");if(error){s.innerHTML=`<h2>Clientes do site</h2><p>Não foi possível ler: ${esc(error.message)}</p>`;return}
const C_=clientes(data),pr=data.processos||[];
s.innerHTML=`<h2>Clientes do site (${C_.length})</h2>${C_.map(c=>`<div class="gr"><b>${esc(c.full_name||c.email)}</b><br>${esc([c.company,c.email,c.phone].filter(Boolean).join(" · "))}${pr.filter(x=>(x.client_email||"").toLowerCase()==(c.email||"").toLowerCase()).map(x=>`<button class="gb" data-pp="${esc(x.id)}">${esc(x.title||x.service||"Processo")} · ${esc(x.stage||"")}</button>`).join("")}</div>`).join("")||"<p>Ainda não há clientes no site.</p>"}`;
s.querySelectorAll("[data-pp]").forEach(b=>b.onclick=()=>role=="admin"?project(b.dataset.pp,open_):site())}
/* projecto: entregas, facturas, mensagens e ficheiros do site */
async function project(id,back){const adm=role=="admin";box("<p>A carregar...</p>");
const q=t=>sb.from(t).select("*").eq(t=="processes"?"id":"process_id",id).order("created");
const R=await Promise.all(["processes","deliverables","invoices","messages","files"].map(q)),err=R.find(r=>r.error);
const x=R[0].data?.[0],[D,I,M,F]=R.slice(1).map(r=>r.data||[]);
if(err||!x){box(`<h1>Projecto</h1><p>${esc(err?.error.message||"Sem acesso. A sua conta tem de ser administradora também no site.")}</p>${btn("bk_","Voltar","")}`);return on("bk_",back)}
const sec=(t,a,h,extra="")=>`<h2>${t}</h2>${a.map(h).join("")||"<p>Nada ainda.</p>"}${extra}`,act=(a,v,t)=>`<button class="gb" data-a2="${a}" data-v="${esc(v)}">${t}</button>`;
box(`<h1>${esc(x.title||x.service||"Projecto")}</h1><p>${esc([x.stage,(x.progress||0)+"%",x.client_email].filter(Boolean).join(" · "))}</p>
${sec("Entregas",D,d=>`<div class="gr"><b>${esc(d.title)}</b> · ${esc(d.status)}<br>${/^https?:/i.test(d.url)?`<a href="${esc(d.url)}" target="_blank" rel="noopener">Abrir</a>`:""}${d.comment?"<br>"+esc(d.comment):""}${!adm&&d.status=="pendente"?act("ok",d.id,"Aprovar")+act("alt",d.id,"Pedir alterações"):""}</div>`,adm?`<input id="dt" placeholder="Título da entrega"><input id="du" placeholder="Link (https://)">${act("nd","","Adicionar entrega")}`:"")}
${sec("Facturas",I,f=>`<div class="gr"><b>${esc(f.amount)} ${esc(f.currency||"MZN")}</b> · ${esc(f.status)}<br>${esc([f.due,f.ref].filter(Boolean).join(" · "))}${f.status=="pago"?"":adm?act("paid",f.id,"Confirmar pago"):act("pay",f.id,"Já paguei")}${adm?act("deli",f.id,"Apagar factura"):""}</div>`,adm?`<input id="fv" type="number" min="0" placeholder="Valor em MZN"><input id="fd" type="date">${act("nf","","Criar factura")}`:"")}
${sec("Mensagens",M,m=>`<div class="gr"><b>${m.from_admin?"BGI":"Cliente"}</b><br>${esc(m.body)}</div>`,`<textarea id="mb" rows="3" placeholder="Escrever mensagem"></textarea>${act("msg","","Enviar")}`)}
${sec("Ficheiros",F,f=>`<div class="gr">${esc(f.name)}${act("dl",f.path,"Descarregar")}</div>`,`<input id="up" type="file">${act("up","","Carregar ficheiro")}`)}
<p id="gm"></p>${adm?act("delp","","Apagar projecto"):""}${btn("bk_","Voltar","")}`);
on("bk_",back);window.BGIx?.project(x,I,id);
gate.querySelectorAll("[data-a2]").forEach(b=>b.onclick=async()=>{const a=b.dataset.a2,v=b.dataset.v,val=i=>($("#"+i)?.value||"").trim();let r;b.disabled=true;
const stop=t=>{b.disabled=false;msg(t)};
if(a=="nd"){if(!val("dt"))return stop("Escreva o título.");r=await sb.from("deliverables").insert({process_id:id,title:val("dt"),url:val("du")})}
if(a=="nf"){if(!(+val("fv")>0))return stop("Escreva o valor.");r=await sb.from("invoices").insert({process_id:id,amount:+val("fv"),due:val("fd")||null})}
if(a=="paid"){if(!confirm("Confirmar que esta factura foi paga?"))return stop("");r=await sb.rpc("admin_confirm_payment",{invoice_id:v})}
if(a=="pay"){const ref=prompt("Referência do pagamento");if(!ref)return stop("");r=await sb.rpc("submit_payment",{i:v,r:ref})}
if(a=="ok"||a=="alt"){const c=a=="alt"?prompt("O que deve mudar?"):"";if(c===null)return stop("");r=await sb.rpc("review_deliverable",{d:v,s:a=="ok"?"aprovado":"alteracoes",c})}
if(a=="msg"){if(!val("mb"))return stop("Escreva a mensagem.");r=await sb.from("messages").insert({process_id:id,body:val("mb"),from_admin:adm})}
if(a=="dl"){const u=await sb.storage.from("files").createSignedUrl(v,300);b.disabled=false;return u.data?location.assign(u.data.signedUrl):msg(u.error.message)}
if(a=="up"){const f=$("#up").files[0];if(!f)return stop("Escolha um ficheiro.");const path=`${id}/${Date.now()}-${f.name.replace(/[^\w.-]/g,"_")}`;r=await sb.storage.from("files").upload(path,f);if(!r.error)r=await sb.from("files").insert({process_id:id,name:f.name,path,from_admin:adm})}
if(a=="deli"){if(!confirm("Apagar esta factura? Não há como recuperar."))return stop("");r=await sb.from("invoices").delete().eq("id",v)}
if(a=="delp"){if(!confirm("Apagar o projecto com as entregas, facturas e mensagens? Não há como recuperar."))return stop("");r=await sb.from("processes").delete().eq("id",id);if(!r.error)return back()}
r?.error?stop("Falhou: "+r.error.message):project(id,back)})}

async function admin(){box("<p>A carregar...</p>");
const R=await Promise.all([sb.from("notifs").select("*").order("created",{ascending:false}).limit(30),sb.from("invites").select("*"),sb.from("profiles").select("*").order("email"),sb.from("invoices").select("*"),sb.from("processes").select("stage")]);
const err=R.find(r=>r.error),[N_,V,P,I,Q]=R.map(r=>r.data||[]);
const bars=o=>{const max=Math.max(1,...Object.values(o));return Object.entries(o).map(([k,v])=>`<div>${esc(k)}: ${Number(v).toLocaleString("pt-PT")}<div style="height:10px;border-radius:5px;background:#2563eb;width:${v/max*100}%"></div></div>`).join("")||"<p>Sem dados.</p>"};
const month={},stage={};I.filter(f=>f.status=="pago"&&f.paid_at).sort((a,b)=>a.paid_at<b.paid_at?-1:1).forEach(f=>{const k=f.paid_at.slice(0,7)+" "+(f.currency||"MZN");month[k]=(month[k]||0)+ +f.amount});Q.forEach(q=>stage[q.stage||"Sem fase"]=(stage[q.stage||"Sem fase"]||0)+1);
box(`<h1>Administração do site</h1><p id="gm">${err?esc(err.error.message):""}</p>
<h2>Notificações (${N_.filter(n=>!n.read).length} por ler)</h2>${N_.map(n=>`<div class="gr">${n.read?"":"<b>Nova</b> · "}${esc(n.title)}<br>${esc(n.body)}</div>`).join("")||"<p>Nada ainda.</p>"}${btn("rd_","Marcar todas como lidas","")}
<h2>Receita por mês</h2>${bars(month)}<h2>Projectos por fase</h2>${bars(stage)}
<h2>Convidar administrador</h2><p>Quem criar conta com este e-mail entra como administrador do site.</p><input id="iv" type="email" placeholder="E-mail">${btn("in2","Convidar")}${V.map(v=>`<div class="gr">${esc(v.email)}<button class="gb" data-iv="${esc(v.email)}">Remover convite</button></div>`).join("")}
<h2>Contas e papéis</h2>${P.map(p=>`<div class="gr">${esc(p.email)} · ${p.role=="admin"?"administrador":"cliente"}${p.id==user.id?"":`<button class="gb" data-r="${esc(p.id)}" data-n="${p.role=="admin"?"client":"admin"}">${p.role=="admin"?"Passar a cliente":"Tornar administrador"}</button>`}</div>`).join("")}${btn("bk_","Voltar","")}`);
const done=r=>r.error?msg("Falhou: "+r.error.message):admin();
on("bk_",open_);on("rd_",async()=>done(await sb.from("notifs").update({read:true}).eq("read",false)));
on("in2",async()=>{const email=$("#iv").value.trim().toLowerCase();if(!email.includes("@"))return msg("Escreva o e-mail.");if(confirm(email+" vai poder ver e alterar tudo no site. Convidar?"))done(await sb.from("invites").insert({email}))});
gate.querySelectorAll("[data-iv]").forEach(b=>b.onclick=async()=>done(await sb.from("invites").delete().eq("email",b.dataset.iv)));
gate.querySelectorAll("[data-r]").forEach(b=>b.onclick=async()=>{if(confirm(b.textContent+"?"))done(await sb.rpc("admin_set_role",{target_id:b.dataset.r,new_role:b.dataset.n}))})}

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
const NOHELP="O Android bloqueou o pedido. No Chrome toque no ícone à esquerda do endereço, depois em Permissões > Notificações > Permitir. Se instalou a app: Definições do telemóvel > Apps > BGI Serviços (ou Chrome) > Notificações > activar. Depois volte aqui.";
async function notify(say){if(!("Notification"in window)||!navigator.serviceWorker)return say("Este navegador não permite notificações. Abra app.bgiservicos.com no Chrome (no iPhone, instale primeiro).");
if(Notification.permission=="denied")return say(NOHELP);
const p=await Notification.requestPermission();if(p!="granted")return say(NOHELP);
const reg=await navigator.serviceWorker.ready;await reg.showNotification("BGI Serviços",{body:"Notificações activadas neste telemóvel.",icon:"icon-192.png"});
const ok=sb&&user?await subscribe():false;say(ok?"Activadas. Deve ver agora uma notificação de teste.":"Permitidas. Entre na sua conta para receber avisos com a app fechada.")}
const ask=()=>notify(msg);
function intro(){if(localStorage.bgiintro=="16"||$("#intro"))return;const d=document.createElement("div");d.id="intro";
d.innerHTML=`<b>Novidades da versão 16</b><p>Novo ecrã de entrada.</p>${standalone?"":`<button class="gb p" id="in_">Instalar a app</button>`}<button class="gb p" id="nt_">Activar notificações</button><button class="gb" id="no_">Fechar</button><p id="gm2"></p>`;
document.body.appendChild(d);const say=t=>$("#gm2").textContent=t;
on("in_",async()=>{if(!prompt_)return say(ios?"No iPhone: toque em Partilhar e em Adicionar ao ecrã principal.":"Abra o menu do navegador (três pontos) e toque em Instalar app ou Adicionar ao ecrã principal.");prompt_.prompt();await prompt_.userChoice;prompt_=null});
on("nt_",()=>notify(say));
on("no_",()=>{localStorage.bgiintro="16";d.remove()})}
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
const oDraw=draw;draw=()=>{if(window.NOMONEY&&["money","prop","services"].includes(pg))pg="home";oDraw();if(pg=="home"&&user){const t=document.createElement("button");t.className="gb p";t.textContent="Clientes e processos do site";t.onclick=site;($("main")||document.body).appendChild(t);if(role=="admin"){const a=document.createElement("button");a.className="gb";a.textContent="Administração do site";a.onclick=admin;($("main")||document.body).appendChild(a)}}if(pg=="leads")kanban();if(pg=="home"&&user&&sb){window.BGIx?.home();if(role!="cliente"){window.BGIt?.home();window.BGIn?.home()}}if(pg=="clients"&&user&&sb)siteClients();if(pg!="set"||!user)return;const s=document.createElement("section");s.className="box";
s.innerHTML=`<h2>Conta</h2><p class="m">${esc(user.email)} (${role})<br>${esc(status)}</p>${btn("sy_","Sincronizar agora")}${btn("ac_",role=="admin"?"Acessos e pedidos":"Pedidos de clientes","")}${btn("nf_","Activar notificações","")}${btn("out_","Sair","")}<p class="m" id="gm"></p>`;
($("main")||document.body).appendChild(s);on("sy_",async()=>{await sync();draw()});on("ac_",access);on("nf_",ask);on("out_",logout)};

window.BGI={get sb(){return sb},get user(){return user},get role(){return role},box,open_,client,project};
async function start(){
const{data:{session}}=await sb.auth.getSession();if(!session)return login(false);
user=session.user;const{data,error}=await sb.rpc("app_my_role");
const cache=JSON.parse(localStorage.bgirole||"null");
if(data)role=data,localStorage.bgirole=JSON.stringify({id:user.id,role});
else if(cache?.id==user.id&&!navigator.onLine)role=cache.role;
else{box(`<p>Não foi possível confirmar o seu acesso. ${esc(error?.message||"")}</p>${btn("re_","Tentar de novo")}`);return on("re_",start)}
if(role=="cliente"){await client();return intro()}
if(role!="admin")noMoney();open_();draw();intro();await sync();subscribe()}

if("serviceWorker"in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js");
if(!sb){box("<h1>Falta configurar</h1><p>Falta a chave publishable no ficheiro config.js.</p>");intro();return}
sb.auth.onAuthStateChange(e=>{if(e=="PASSWORD_RECOVERY")setTimeout(newPassword,300)});
addEventListener("online",sync);document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync()});setInterval(sync,60000);
box("<p>A carregar...</p>");start();
})();

window.BGIc=(()=>{
const A=()=>window.BGI,q=s=>document.querySelector(s),low=s=>(s||"").trim().toLowerCase(),v=i=>q("#"+i).value.trim();
let list=[],data={};
async function load(){const sb=A().sb,[S_,C]=await Promise.all([sb.rpc("app_site_data"),sb.from("app_clients").select("*")]);
if(S_.error)throw S_.error;if(C.error)throw new Error(C.error.message+". Corra o 10-clientes.sql.");data=S_.data||{};
const m=new Map(),get=e=>{const k=low(e);if(!m.has(k))m.set(k,{email:k});return m.get(k)};
(C.data||[]).forEach(c=>Object.assign(get(c.email),c,{saved:true}));
(data.pessoas||[]).filter(p=>p.role!="admin").forEach(p=>{const c=get(p.email);c.id=p.id;for(const f of["full_name","phone","company"])if(p[f])c[f]=p[f]});
(data.processos||[]).forEach(x=>x.client_email&&get(x.client_email));
list=[...m.values()].sort((a,b)=>(a.full_name||a.email).localeCompare(b.full_name||b.email,"pt"))}
const procs=e=>(data.processos||[]).filter(x=>low(x.client_email)==e);
function render(el){el.innerHTML=`<h2>Clientes do site (${list.length})</h2><input class="f" type="search" placeholder="Procurar cliente" aria-label="Procurar cliente"><button class="gb p">Novo cliente</button><div class="menu"></div>`;
const i=el.querySelector("input"),box=el.querySelector(".menu"),paint=()=>{const f=low(i.value);box.innerHTML=list.filter(c=>low(Object.values(c).join(" ")).includes(f)).map(c=>`<button class="row" data-c="${esc(c.email)}"><i>${esc((c.full_name||c.email)[0].toUpperCase())}</i><span><strong>${esc(c.full_name||c.email)}</strong><small>${esc(c.company||c.email)}. Projectos: ${procs(c.email).length}${c.id?"":". Sem conta"}</small></span></button>`).join("")||"<p>Nenhum cliente encontrado.</p>";
box.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>card(b.dataset.c))};i.oninput=paint;el.querySelector(".gb").onclick=()=>card("");paint()}
async function section(){const s=document.createElement("section");s.id="sc";s.style.gridColumn="1/-1";s.textContent="A carregar os clientes do site...";q("main").prepend(s);try{await load();render(s)}catch(e){s.textContent="Não foi possível ler os clientes: "+e.message}}
const back=()=>{A().open_();draw()};
async function card(email){A().box("<p>A carregar...</p>");const sb=A().sb,adm=A().role=="admin";try{await load()}catch(e){alert(e.message);return back()}
const c=list.find(x=>x.email==email)||{email},rq=email?(await sb.from("app_requests").select("*").eq("email",email).order("id",{ascending:false})).data||[]:[];
const inv=(data.facturas||[]).filter(f=>low(f.client_email)==email),tel=(c.phone||"").replace(/\D/g,""),F=[["n","Nome","full_name"],["t","Telefone (com 258)","phone"],["o","Empresa","company"]];
A().box(`<div class="cli"><header class="ribbon"><h1>${esc(c.full_name||email||"Novo cliente")}</h1><p>${esc(email?(c.id?"Tem conta na app":"Ainda sem conta"):"Preencha os dados")}</p></header>
${email?`<div class="chips">${tel?`<button data-go="https://wa.me/${tel}">WhatsApp</button><button data-go="tel:+${tel}">Ligar</button>`:""}<button data-go="mailto:${esc(email)}">E-mail</button></div>`:""}
<label for="e">E-mail</label><input id="e" type="email" value="${esc(email)}" ${email?"readonly":""}>${F.map(([i,l,k])=>`<label for="${i}">${l}</label><input id="${i}" value="${esc(c[k]||"")}">`).join("")}<label for="x">Notas internas (o cliente não vê)</label><textarea id="x" rows="3">${esc(c.notes||"")}</textarea><button class="cta" id="sv">Guardar</button>
${email?`<h2>Projectos</h2>${procs(email).map(x=>`<button class="proj" data-p="${esc(x.id)}"><strong>${esc(x.title||x.service||"Projecto")}</strong><span>${esc(x.stage||"")} ${+x.progress||0}%</span></button>`).join("")||"<p>Nenhum ainda.</p>"}<input id="np" placeholder="Nome do novo projecto"><button class="ghost" id="ap">Criar projecto</button>
${adm?`<h2>Facturas</h2>${inv.map(f=>`<div class="card">${esc(f.title)}<br><strong>${esc(f.amount)} ${esc(f.currency||"MZN")}</strong>, ${esc(f.status)}</div>`).join("")||"<p>Nenhuma. Crie-as dentro do projecto.</p>"}<h2>Enviar proposta</h2><input id="pt" placeholder="Serviço"><input id="pa" type="number" placeholder="Valor em MZN"><button class="ghost" id="ep">Enviar proposta</button>`:""}
<h2>Pedidos</h2>${rq.map(r=>`<div class="card">${esc(r.texto)}<select data-q="${r.id}">${["Recebido","Em curso","Concluído"].map(s=>`<option ${s==r.estado?"selected":""}>${s}</option>`).join("")}</select></div>`).join("")||"<p>Nenhum.</p>"}
${adm&&c.saved&&!c.id&&!procs(email).length?'<button class="ghost" id="rm">Remover cliente</button>':""}`:""}<button class="ghost" id="bk">Voltar</button></div>`);
const g=q("#gate"),on=(i,f)=>{const e=q("#"+i);if(e)e.onclick=f},check=r=>r.error?(alert("Falhou: "+r.error.message),false):true;
on("bk",back);g.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>window.open(b.dataset.go,"_blank","noopener"));g.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>adm?A().project(b.dataset.p,()=>card(email)):A().site());
on("sv",async()=>{const em=low(v("e"));if(!em.includes("@"))return alert("Escreva o e-mail.");const d={full_name:v("n")||null,phone:v("t")||null,company:v("o")||null};
if(!check(await sb.from("app_clients").upsert({email:em,...d,notes:v("x")||null})))return;if(adm&&c.id&&!check(await sb.rpc("app_site_save",{p_kind:"pessoa",p_id:String(c.id),p:d})))return;alert("Cliente guardado.");card(em)});
on("ap",async()=>{if(!v("np"))return alert("Escreva o nome do projecto.");if(check(await sb.rpc("app_site_save",{p_kind:"processo",p_id:null,p:{client_email:email,title:v("np"),service:v("np"),stage:"Briefing",progress:0}})))card(email)});
on("ep",async()=>{if(!v("pt")||!(+v("pa")>0))return alert("Escreva o serviço e o valor.");if(check(await sb.from("app_proposals").insert({client_email:email,title:v("pt"),amount:+v("pa")}))){alert("Proposta enviada.");card(email)}});
g.querySelectorAll("[data-q]").forEach(s=>s.onchange=async()=>check(await sb.from("app_requests").update({estado:s.value}).eq("id",s.dataset.q))&&alert("Pedido actualizado."));
on("rm",async()=>{if(confirm("Remover este cliente?")&&check(await sb.from("app_clients").delete().eq("email",email)))back()})}
return{section}})();

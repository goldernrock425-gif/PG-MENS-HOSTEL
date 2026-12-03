(() => {
 const cfg=window.APP_CONFIG||{},$=s=>document.querySelector(s),status=$("#dashStatus");
 const ready=window.supabase&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.supabaseUrl||"")&&cfg.supabaseAnonKey&&!/PASTE_|YOUR_|PLACEHOLDER/i.test(cfg.supabaseAnonKey);
 const db=ready?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
 if(!db){$("#loginStatus").textContent="Add your Supabase URL and anon key in js/config.js first.";$("#loginForm").querySelector("button").disabled=true;return}
 let session=null;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function init(){const {data}=await db.auth.getSession();session=data.session;showState();if(session)refreshAll()}
 function showState(){const yes=!!session;$("#loginPanel").hidden=yes;$("#dashboard").hidden=!yes;$("#logout").hidden=!yes;$("#adminEmail").textContent=session?.user?.email||""}
 $("#loginForm").addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));const {data,error}=await db.auth.signInWithPassword({email:d.email,password:d.password});$("#loginStatus").textContent=error?error.message:"";if(!error){session=data.session;showState();refreshAll()}});
 $("#logout").onclick=async()=>{await db.auth.signOut();session=null;showState()};
 db.auth.onAuthStateChange((_event,s)=>{session=s;showState()});
 document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".tab-panel").forEach(x=>x.hidden=x.id!==b.dataset.tab)});
 document.querySelector(".refresh").onclick=refreshAll;
 async function guard(p){const {data,error}=await p;if(error){status.textContent=error.message;return null}return data}
 async function refreshAll(){await Promise.all([loadEnquiries(),loadRooms(),loadResidents(),loadPayments()])}
 async function loadEnquiries(){const d=await guard(db.from("enquiries").select("*").order("created_at",{ascending:false}).limit(100));if(!d)return;$("#enquiryList").innerHTML=table(["Name","Phone","Room","Message","Status","Received","Action"],d.map(x=>[esc(x.name),esc(x.phone),esc(x.room_type||"—"),esc(x.message||"—"),`<span class="pill">${esc(x.status)}</span>`,new Date(x.created_at).toLocaleDateString(),`<button data-status="${x.id}">Mark contacted</button>`]));document.querySelectorAll("[data-status]").forEach(b=>b.onclick=async()=>{await guard(db.from("enquiries").update({status:"contacted"}).eq("id",b.dataset.status));loadEnquiries()})}
 async function loadRooms(){const d=await guard(db.from("rooms").select("*").order("sort_order"));if(!d)return;$("#roomList").innerHTML=table(["Room","Description","Price / month","Published","Action"],d.map(x=>[esc(x.name),esc(x.description),x.price?`₹${Number(x.price).toLocaleString("en-IN")}`:"—",x.published?"Yes":"No",`<button data-publish="${x.id}" data-value="${!x.published}">${x.published?"Unpublish":"Publish"}</button> <button data-delete-room="${x.id}">Delete</button>`]));document.querySelectorAll("[data-publish]").forEach(b=>b.onclick=async()=>{await guard(db.from("rooms").update({published:b.dataset.value==="true"}).eq("id",b.dataset.publish));loadRooms()});document.querySelectorAll("[data-delete-room]").forEach(b=>b.onclick=async()=>{if(confirm("Delete this room?")){await guard(db.from("rooms").delete().eq("id",b.dataset.deleteRoom));loadRooms()}})}
 async function loadResidents(){const d=await guard(db.from("residents").select("*").order("created_at",{ascending:false}));if(!d)return;$("#residentList").innerHTML=table(["Name","Phone","Room / bed","Move-in"],d.map(x=>[esc(x.name),esc(x.phone),esc(x.room_label),esc(x.move_in||"—")]))}
 async function loadPayments(){const d=await guard(db.from("payments").select("*").order("payment_date",{ascending:false}));if(!d)return;$("#paymentList").innerHTML=table(["Resident","Amount","Date","Status","Note"],d.map(x=>[esc(x.resident_name),`₹${Number(x.amount).toLocaleString("en-IN")}`,esc(x.payment_date),`<span class="pill">${esc(x.payment_status)}</span>`,esc(x.note)]))}
 function table(head,rows){if(!rows.length)return "<p>No records yet.</p>";return `<table><thead><tr>${head.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table>`}
 async function bindForm(id,tableName,fields,after){$(id).addEventListener("submit",async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));fields.forEach(k=>{if(d[k]==="")d[k]=null});const result=await guard(db.from(tableName).insert([d]));if(result){e.currentTarget.reset();status.textContent="Saved successfully.";after()}})}
 bindForm("#roomForm","rooms",["name","description","price","photo_url"],loadRooms);
 bindForm("#residentForm","residents",["name","phone","room_label","move_in"],loadResidents);
 bindForm("#paymentForm","payments",["resident_name","amount","payment_date","payment_status","note"],loadPayments);
 init();
})();
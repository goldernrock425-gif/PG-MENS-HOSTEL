(() => {
 const cfg=window.APP_CONFIG||{}, $=s=>document.querySelector(s);
 $("#year").textContent=new Date().getFullYear();
 const businessPhone=String(cfg.whatsappNumber||"").replace(/\D/g,"");
 const whatsappReady=businessPhone.length>=10 && !businessPhone.includes("XXXXXXXXXX");
 const makeWhatsAppUrl=(message)=>`https://wa.me/${businessPhone}?text=${encodeURIComponent(message)}`;
 const defaultMessage=`Hello, I would like to know more about ${cfg.hostelName||"your hostel"}.`;
 ["#whatsappFloat","#whatsappInline"].forEach(sel=>{
   const a=$(sel);
   if(whatsappReady){a.href=makeWhatsAppUrl(defaultMessage);a.target="_blank";a.rel="noopener noreferrer";}
   else {a.href="#enquire";a.addEventListener("click",e=>{e.preventDefault();$("#formStatus").textContent="WhatsApp is not connected yet. Add the hostel's WhatsApp number in js/config.js.";$("#enquire").scrollIntoView({behavior:"smooth"});});}
 });
 if(cfg.address && !cfg.address.startsWith("Add your")) $("#addressText").textContent=cfg.address;
 const mapQuery=cfg.mapQuery && !cfg.mapQuery.startsWith("Add your")?cfg.mapQuery:"Chennai, Tamil Nadu, India";
 const q=encodeURIComponent(mapQuery);
 $("#mapFrame").src=`https://www.google.com/maps?q=${q}&output=embed`;
 $("#directionsLink").href=`https://www.google.com/maps/dir/?api=1&destination=${q}`;
 const toggle=$(".menu-toggle"),nav=$(".nav");
 toggle.addEventListener("click",()=>{const open=nav.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));});
 nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
 const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add("visible");reveal.unobserve(e.target);}}),{threshold:.12});
 document.querySelectorAll(".reveal").forEach(el=>reveal.observe(el));
 let db=null;
 const supabaseConfigured=window.supabase && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.supabaseUrl||"") && cfg.supabaseAnonKey && !/YOUR_|PLACEHOLDER|PASTE/i.test(cfg.supabaseAnonKey);
 if(supabaseConfigured){try{db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);}catch(err){console.error("Supabase initialization failed:",err);}}
 const fallbacks=["https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80","https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=800&q=80"];
 function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 function safeUrl(v){try{const u=new URL(v);return ["https:","http:"].includes(u.protocol)?u.href:null;}catch{return null;}}
 async function loadRooms(){
   if(!db)return;
   const {data,error}=await db.from("rooms").select("id,name,description,price,photo_url,available").eq("published",true).order("sort_order");
   if(error){console.warn("Room list could not be loaded:",error.message);return;}
   if(!data?.length)return;
   $("#roomGrid").innerHTML=data.map((r,i)=>`<article class="room-card reveal"><div class="room-photo" style="background-image:url('${safeUrl(r.photo_url)||fallbacks[i%3]}')"></div><div class="room-info"><div><h3>${escapeHtml(r.name)}</h3><span>${escapeHtml(r.description||"Comfortable living")}</span></div><b class="price">${r.price?`₹${Number(r.price).toLocaleString("en-IN")} / month`:"Enquire for price"}</b></div><a href="#enquire" class="room-link">Ask about availability <span>↗</span></a></article>`).join("");
   document.querySelectorAll(".room-card").forEach(el=>reveal.observe(el));
 }
 $("#enquiryForm").addEventListener("submit",async e=>{
   e.preventDefault();
   const form=e.currentTarget,btn=form.querySelector("button"),status=$("#formStatus"),d=Object.fromEntries(new FormData(form).entries());
   if(!/^[+0-9()\-\s]{8,20}$/.test(d.phone||"")){status.textContent="Please enter a valid phone number.";return;}
   const message=[`Hello ${cfg.hostelName||"Hostel team"}, I would like to make a booking enquiry.`,`Name: ${d.name.trim()}`,`Phone: ${d.phone.trim()}`,`Room preference: ${d.room_type||"Not selected"}`,`Message: ${d.message.trim()||"—"}`].join("\n");
   btn.disabled=true;btn.textContent="Sending…";status.textContent="";
   if(db){
     const {error}=await db.from("enquiries").insert([{name:d.name.trim(),phone:d.phone.trim(),room_type:d.room_type||null,message:d.message.trim(),status:"new"}]);
     if(!error){status.textContent="Thank you! Your enquiry has been saved. Our team will contact you soon.";form.reset();btn.disabled=false;btn.innerHTML='Send enquiry <span>↗</span>';return;}
     console.error("Supabase enquiry insert failed:",error);
     if(whatsappReady){window.open(makeWhatsAppUrl(message),"_blank","noopener,noreferrer");status.textContent="Database submission failed. WhatsApp opened as a backup—please tap Send there.";}
     else status.textContent=`Supabase error: ${error.message}. Check the SQL setup and Supabase project credentials.`;
   } else if(whatsappReady){
     window.open(makeWhatsAppUrl(message),"_blank","noopener,noreferrer");
     status.textContent="WhatsApp opened with your enquiry. Please tap Send in WhatsApp. Online database saving is not enabled yet.";
   } else {
     status.textContent="Neither service is configured yet. Add your Supabase URL + anon key and the hostel WhatsApp number in js/config.js.";
   }
   btn.disabled=false;btn.innerHTML='Send enquiry <span>↗</span>';
 });
 if(!db)console.info("Supabase is not configured. Update js/config.js using the project URL and anon/publishable key from Supabase Project Settings → API.");
 loadRooms();
})();

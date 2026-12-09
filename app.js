(() => {
 const cfg=window.RAO_CONFIG||{};
 const $=id=>document.getElementById(id);
 $("year").textContent=new Date().getFullYear();
 $("contactPhone").textContent=cfg.displayPhone||"0326 5913619";
 $("contactPhoneLink").href="tel:"+(cfg.whatsappNumber||"923265913619");
 $("contactEmail").textContent=cfg.email||"raotransportservices@gmail.com";
 $("contactEmail").href="mailto:"+(cfg.email||"raotransportservices@gmail.com");
 const ready=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!cfg.supabaseUrl.startsWith("PASTE_");
 let sb=ready?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
 const fallback=[
  {name:"Toyota Hiace",details:"14 seats · Comfortable group travel",photo:"",tag:"FAMILY & GROUPS"},
  {name:"Grand Cabin Hiace",details:"16 seats · Air-conditioned",photo:"",tag:"PREMIUM GROUPS"},
  {name:"HiRoof",details:"Extra headroom for your journey",photo:"",tag:"GROUP TRAVEL"},
  {name:"Coaster",details:"35 seats · Group transport",photo:"",tag:"LARGE GROUPS"},
  {name:"Hino Bus",details:"65 seats · Large group transport",photo:"",tag:"EVENTS & GROUPS"},
  {name:"AC Mini Bus",details:"25 seats · Air-conditioned",photo:"",tag:"MID-SIZE GROUPS"}
 ];
 function render(list){
  $("fleetCount").textContent=String(list.length).padStart(2,"0");
  $("fleetGrid").innerHTML=list.map((v,i)=>`<article class="fleet-card"><div class="fleet-img" style="${v.photo_url||v.photo?`background-image:url('${v.photo_url||v.photo}')`:""}"></div><div class="fleet-info"><span>${String(i+1).padStart(2,"0")} / ${(v.tag||"OUR FLEET").toUpperCase()}</span><h3>${escapeHtml(v.name)}</h3><p>${escapeHtml(v.details||"Contact us for details")}</p></div></article>`).join("");
 }
 function escapeHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 render(fallback);
 async function load(){
  if(!sb)return;
  const {data,error}=await sb.from("vehicles").select("*").eq("active",true).order("sort_order");
  if(!error&&data&&data.length){render(data);const select=$("vehicleSelect");select.innerHTML="<option value="">Choose a vehicle</option>"+data.map(v=>`<option>${escapeHtml(v.name)} — ${escapeHtml(v.details)}</option>`).join("")+"<option>Need guidance / Not sure</option>";}
  const {data:settings}=await sb.from("site_settings").select("*").eq("id",1).maybeSingle();
  if(settings){
   if(settings.phone){$("contactPhone").textContent=settings.phone;$("contactPhoneLink").href="tel:"+settings.phone.replace(/\s/g,"");}
   if(settings.email){$("contactEmail").textContent=settings.email;$("contactEmail").href="mailto:"+settings.email;}
   if(settings.whatsapp_number)cfg.whatsappNumber=settings.whatsapp_number;
  }
 }
 load();
 $("bookingForm").addEventListener("submit",e=>{
  e.preventDefault();
  const val=id=>$(id).value.trim();
  const message=[
   "Assalam-o-Alaikum Rao Transport Services,",
   "I want to request a booking.",
   "Name: "+val("customerName"),
   "Phone: "+val("customerPhone"),
   "Pickup: "+val("pickup"),
   "Drop-off: "+val("dropoff"),
   "Pickup date/time: "+val("pickupDate"),
   "Drop date/time: "+(val("dropDate")||"Not specified"),
   "Vehicle: "+val("vehicleSelect"),
   "Additional details: "+(val("notes")||"None")
  ].join("\n");
  const number=(cfg.whatsappNumber||"923265913619").replace(/\D/g,"");
  window.open("https://wa.me/"+number+"?text="+encodeURIComponent(message),"_blank","noopener");
 });
})();

(() => {
 const cfg=window.RAO_CONFIG||{},$=id=>document.getElementById(id);
 const configured=cfg.supabaseUrl&&cfg.supabaseAnonKey&&!cfg.supabaseUrl.startsWith("PASTE_");
 const sb=configured?window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey):null;
 let currentUser=null,vehicles=[];
 const msg=(id,t)=>$(id).textContent=t;
 function showDashboard(on){$("loginBox").hidden=on;$("dashboard").hidden=!on;}
 if(!sb){msg("loginMsg","Setup required: add your Supabase project URL and anon public key in config.js, then deploy again.");$("loginBtn").disabled=true;return;}

 $("loginBtn").onclick=async()=>{
  msg("loginMsg","Signing in…");
  const {data,error}=await sb.auth.signInWithPassword({
   email:$("email").value,
   password:$("password").value
  });
  if(error){msg("loginMsg",error.message);return;}
  currentUser=data.user;
  await boot();
 };

 $("logoutBtn").onclick=async()=>{
  await sb.auth.signOut();
  currentUser=null;
  showDashboard(false);
 };

 sb.auth.getSession().then(async({data})=>{
  if(data.session){
   currentUser=data.session.user;
   await boot();
  }
 });

 async function boot(){
  const {data,error}=await sb.from("admin_users")
   .select("user_id")
   .eq("user_id",currentUser.id)
   .maybeSingle();

  if(error||!data){
   msg("loginMsg","Admin check failed. User ID: "+currentUser.id+" | Error: "+(error?.message||"No admin record found"));
   return;
  }

  showDashboard(true);
  await loadVehicles();
  await loadSettings();
 }

 async function loadVehicles(){
  const {data,error}=await sb.from("vehicles").select("*").order("sort_order");
  if(error){msg("saveMsg",error.message);return;}
  vehicles=data||[];

  $("vehicleList").innerHTML=vehicles.map(v=>`<div class="vehicle-row"><img src="${v.photo_url||""}" alt=""><div><b>${esc(v.name)}</b><small>${esc(v.details)} · ${v.active?"Visible":"Hidden"}</small></div><button data-edit="${v.id}">Edit</button><button data-delete="${v.id}">Delete</button></div>`).join("")||"<p class='notice'>No vehicles added yet.</p>";

  $("vehicleList").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>edit(b.dataset.edit));
  $("vehicleList").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>remove(b.dataset.delete));
 }

 function esc(s){
  return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 }

 function edit(id){
  const v=vehicles.find(x=>x.id===id);
  if(!v)return;
  $("vehicleId").value=v.id;
  $("vName").value=v.name;
  $("vDetails").value=v.details;
  $("vTag").value=v.tag||"";
  $("vOrder").value=v.sort_order;
  $("vActive").checked=v.active;
  $("saveMsg").textContent="Editing "+v.name;
  window.scrollTo({top:$("vehicleForm").getBoundingClientRect().top+scrollY-30,behavior:"smooth"});
 }

 $("clearBtn").onclick=()=>{
  $("vehicleForm").reset();
  $("vehicleId").value="";
  $("vOrder").value=vehicles.length+1;
  $("vActive").checked=true;
  msg("saveMsg","");
 };

 $("vehicleForm").onsubmit=async e=>{
  e.preventDefault();
  msg("saveMsg","Saving…");

  const id=$("vehicleId").value;
  let photo_url=vehicles.find(v=>v.id===id)?.photo_url||null;
  const file=$("vPhoto").files[0];

  if(file){
   const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");
   const path=Date.now()+"-"+safe;
   const up=await sb.storage.from("vehicle-photos").upload(path,file,{upsert:false});
   if(up.error){msg("saveMsg","Photo upload failed: "+up.error.message);return;}
   photo_url=sb.storage.from("vehicle-photos").getPublicUrl(path).data.publicUrl;
  }

  const record={
   name:$("vName").value.trim(),
   details:$("vDetails").value.trim(),
   tag:$("vTag").value.trim(),
   sort_order:Number($("vOrder").value)||1,
   active:$("vActive").checked,
   photo_url
  };

  const result=id
   ?await sb.from("vehicles").update(record).eq("id",id)
   :await sb.from("vehicles").insert(record);

  if(result.error){msg("saveMsg",result.error.message);return;}

  msg("saveMsg","Vehicle saved successfully.");
  $("vehicleForm").reset();
  $("vehicleId").value="";
  await loadVehicles();
 };

 async function remove(id){
  if(!confirm("Delete this vehicle?"))return;
  const {error}=await sb.from("vehicles").delete().eq("id",id);
  msg("saveMsg",error?error.message:"Vehicle deleted.");
  await loadVehicles();
 }

 async function loadSettings(){
  const {data}=await sb.from("site_settings").select("*").eq("id",1).maybeSingle();
  if(data){
   $("sPhone").value=data.phone||"";
   $("sWhatsapp").value=data.whatsapp_number||"";
   $("sEmail").value=data.email||"";
  }
 }

 $("settingsForm").onsubmit=async e=>{
  e.preventDefault();
  const row={
   id:1,
   phone:$("sPhone").value.trim(),
   whatsapp_number:$("sWhatsapp").value.trim(),
   email:$("sEmail").value.trim()
  };
  const {error}=await sb.from("site_settings").upsert(row);
  msg("settingsMsg",error?error.message:"Contact details updated.");
 };
})();

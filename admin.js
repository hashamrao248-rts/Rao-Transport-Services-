(() => {
  "use strict";
  const cfg = window.RAO_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const configured = cfg.supabaseUrl && cfg.supabaseAnonKey && !String(cfg.supabaseUrl).startsWith("PASTE_");
  const sb = configured && window.supabase ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  let currentUser = null;
  let vehicles = [];
  let heroImageUrl = null;
  const msg = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  const showDashboard = (on) => { $("loginBox").hidden = on; $("dashboard").hidden = !on; };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);

  if (!sb) {
    msg("loginMsg", "Setup required: check the Supabase URL and publishable/anon key in config.js.");
    $("loginBtn").disabled = true;
    return;
  }

  async function uploadPhoto(file, prefix) {
    if (!file) return null;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Please choose a JPG, PNG or WEBP image.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Image must be 5 MB or smaller.");
    const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
    const { error } = await sb.storage.from("vehicle-photos").upload(path, file, { upsert: false, contentType: file.type });
    if (error) throw error;
    return sb.storage.from("vehicle-photos").getPublicUrl(path).data.publicUrl;
  }

  $("loginBtn").onclick = async () => {
    msg("loginMsg", "Signing in…");
    const { data, error } = await sb.auth.signInWithPassword({ email: $("email").value.trim(), password: $("password").value });
    if (error) { msg("loginMsg", error.message); return; }
    currentUser = data.user;
    await boot();
  };

  $("logoutBtn").onclick = async () => {
    await sb.auth.signOut();
    currentUser = null;
    showDashboard(false);
  };

  sb.auth.getSession().then(async ({ data, error }) => {
    if (error) { msg("loginMsg", error.message); return; }
    if (data.session) { currentUser = data.session.user; await boot(); }
  });

  async function boot() {
    const { data, error } = await sb.from("admin_users").select("user_id").eq("user_id", currentUser.id).maybeSingle();
    if (error || !data) {
      msg("loginMsg", "Admin check failed. User ID: " + currentUser.id + " | Error: " + (error?.message || "No admin record found"));
      await sb.auth.signOut();
      currentUser = null;
      return;
    }
    showDashboard(true);
    await Promise.all([loadVehicles(), loadSettings()]);
  }

  async function loadVehicles() {
    const { data, error } = await sb.from("vehicles").select("*").order("sort_order", { ascending: true });
    if (error) { msg("saveMsg", "Could not load vehicles: " + error.message); return; }
    vehicles = data || [];
    $("vehicleList").innerHTML = vehicles.map(v => `<div class="vehicle-row"><img src="${esc(v.photo_url || "")}" alt=""><div><b>${esc(v.name)}</b><small>${esc(v.details)} · ${v.active ? "Visible" : "Hidden"}</small></div><button type="button" data-edit="${esc(v.id)}">Edit</button><button type="button" data-delete="${esc(v.id)}">Delete</button></div>`).join("") || "<p class='notice'>No vehicles added yet.</p>";
    $("vehicleList").querySelectorAll("[data-edit]").forEach(b => b.onclick = () => edit(b.dataset.edit));
    $("vehicleList").querySelectorAll("[data-delete]").forEach(b => b.onclick = () => remove(b.dataset.delete));
  }

  function edit(id) {
    const v = vehicles.find(x => x.id === id);
    if (!v) return;
    $("vehicleId").value = v.id;
    $("vName").value = v.name || "";
    $("vDetails").value = v.details || "";
    $("vTag").value = v.tag || "";
    $("vOrder").value = v.sort_order ?? 1;
    $("vActive").checked = !!v.active;
    msg("saveMsg", "Editing " + v.name);
    window.scrollTo({ top: $("vehicleForm").getBoundingClientRect().top + window.scrollY - 30, behavior: "smooth" });
  }

  $("clearBtn").onclick = () => {
    $("vehicleForm").reset();
    $("vehicleId").value = "";
    $("vOrder").value = vehicles.length + 1;
    $("vActive").checked = true;
    msg("saveMsg", "");
  };

  $("vehicleForm").onsubmit = async (e) => {
    e.preventDefault();
    msg("saveMsg", "Saving vehicle…");
    try {
      const id = $("vehicleId").value;
      let photo_url = vehicles.find(v => v.id === id)?.photo_url || null;
      const file = $("vPhoto").files[0];
      if (file) photo_url = await uploadPhoto(file, "vehicle");
      const record = {
        name: $("vName").value.trim(),
        details: $("vDetails").value.trim(),
        tag: $("vTag").value.trim(),
        sort_order: Number($("vOrder").value) || 1,
        active: $("vActive").checked,
        photo_url
      };
      const result = id ? await sb.from("vehicles").update(record).eq("id", id) : await sb.from("vehicles").insert(record);
      if (result.error) throw result.error;
      msg("saveMsg", "Vehicle saved successfully. Refresh the public website to verify it.");
      $("vehicleForm").reset();
      $("vehicleId").value = "";
      await loadVehicles();
    } catch (error) { msg("saveMsg", "Save failed: " + (error.message || error)); }
  };

  async function remove(id) {
    if (!confirm("Delete this vehicle?")) return;
    const { error } = await sb.from("vehicles").delete().eq("id", id);
    msg("saveMsg", error ? "Delete failed: " + error.message : "Vehicle deleted.");
    if (!error) await loadVehicles();
  }

  async function loadSettings() {
    const { data, error } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
    if (error) { msg("settingsMsg", "Could not load settings: " + error.message); return; }
    if (!data) return;
    $("sPhone").value = data.phone || "";
    $("sWhatsapp").value = data.whatsapp_number || "";
    $("sEmail").value = data.email || "";
    heroImageUrl = data.hero_image_url || null;
  }

  $("settingsForm").onsubmit = async (e) => {
    e.preventDefault();
    msg("settingsMsg", "Saving contact details…");
    try {
      const file = $("sHeroPhoto")?.files?.[0];
      if (file) heroImageUrl = await uploadPhoto(file, "homepage-hero");
      const row = {
        id: 1,
        phone: $("sPhone").value.trim(),
        whatsapp_number: $("sWhatsapp").value.trim(),
        email: $("sEmail").value.trim(),
        hero_image_url: heroImageUrl
      };
      const { error } = await sb.from("site_settings").upsert(row, { onConflict: "id" });
      if (error) throw error;
      msg("settingsMsg", "Contact details and homepage image saved successfully. Refresh the public website to verify.");
      if ($("sHeroPhoto")) $("sHeroPhoto").value = "";
    } catch (error) { msg("settingsMsg", "Save failed: " + (error.message || error)); }
  };
})();

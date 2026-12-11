(() => {
  "use strict";
  const cfg = window.RAO_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const setText = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  setText("year", new Date().getFullYear());
  const fallback = [
    { name: "Toyota Hiace", details: "14 seats · Comfortable group travel", photo_url: "", tag: "FAMILY & GROUPS" },
    { name: "Grand Cabin Hiace", details: "16 seats · Air-conditioned", photo_url: "", tag: "PREMIUM GROUPS" },
    { name: "HiRoof", details: "Extra headroom for your journey", photo_url: "", tag: "GROUP TRAVEL" },
    { name: "Coaster", details: "35 seats · Group transport", photo_url: "", tag: "LARGE GROUPS" },
    { name: "Hino Bus", details: "65 seats · Large group transport", photo_url: "", tag: "EVENTS & GROUPS" },
    { name: "AC Mini Bus", details: "25 seats · Air-conditioned", photo_url: "", tag: "MID-SIZE GROUPS" }
  ];
  function escapeHtml(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]); }
  function openImage(src, alt) { if (!src) return; $("lightboxImage").src = src; $("lightboxImage").alt = alt || "Vehicle photo"; $("imageLightbox").hidden = false; document.body.classList.add("modal-open"); }
  function closeImage() { $("imageLightbox").hidden = true; $("lightboxImage").src = ""; document.body.classList.remove("modal-open"); }
  $("closeLightbox")?.addEventListener("click", closeImage);
  $("imageLightbox")?.addEventListener("click", e => { if (e.target.id === "imageLightbox") closeImage(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeImage(); });

  function renderFleet(list) {
    const grid = $("fleetGrid"); if (!grid) return;
    setText("fleetCount", String(list.length).padStart(2, "0"));
    grid.innerHTML = list.map((v, i) => {
      const photo = v.photo_url || v.photo || "";
      const imageStyle = photo ? ` style="background-image:url('${escapeHtml(photo)}')" data-photo="${escapeHtml(photo)}"` : "";
      return `<article class="fleet-card"><div class="fleet-img${photo ? " clickable-photo" : ""}"${imageStyle} role="${photo ? "button" : "img"}" tabindex="${photo ? "0" : "-1"}" aria-label="${escapeHtml(v.name)} photo"></div><div class="fleet-info"><span>${String(i + 1).padStart(2, "0")} / ${escapeHtml((v.tag || "OUR FLEET").toUpperCase())}</span><h3>${escapeHtml(v.name)}</h3><p>${escapeHtml(v.details || "Contact us for details")}</p></div></article>`;
    }).join("");
    grid.querySelectorAll(".clickable-photo").forEach(el => { const show = () => openImage(el.dataset.photo, el.getAttribute("aria-label")); el.addEventListener("click", show); el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); } }); });
  }
  function updateContact(settings) {
    const phone = settings.phone || cfg.displayPhone || "0326 5913619";
    const email = settings.email || cfg.email || "raotransportservices@gmail.com";
    const whatsapp = (settings.whatsapp_number || cfg.whatsappNumber || "923265913619").replace(/\D/g, "");
    setText("contactPhone", phone);
    const phoneLink = $("contactPhoneLink"); if (phoneLink) phoneLink.href = "tel:" + phone.replace(/[^\d+]/g, "");
    const whatsappLink = $("contactWhatsappLink"); if (whatsappLink) whatsappLink.href = "https://wa.me/" + whatsapp;
    const emailLink = $("contactEmail"); if (emailLink) { emailLink.textContent = email; emailLink.href = "mailto:" + email; }
    cfg.whatsappNumber = whatsapp;
  }
  updateContact({}); renderFleet(fallback);
  const ready = cfg.supabaseUrl && cfg.supabaseAnonKey && !String(cfg.supabaseUrl).startsWith("PASTE_");
  const sb = ready && window.supabase ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  async function loadPublicData() {
    if (!sb) return;
    const { data: vehicles, error: vehiclesError } = await sb.from("vehicles").select("*").eq("active", true).order("sort_order", { ascending: true });
    if (vehiclesError) console.error("Could not load public vehicles:", vehiclesError.message);
    else if (Array.isArray(vehicles) && vehicles.length) {
      renderFleet(vehicles);
      const select = $("vehicleSelect"); if (select) select.innerHTML = '<option value="">Choose a vehicle</option>' + vehicles.map(v => `<option>${escapeHtml(v.name)} — ${escapeHtml(v.details)}</option>`).join("") + '<option>Need guidance / Not sure</option>';
    }
    const { data: settings, error: settingsError } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
    if (settingsError) console.error("Could not load public site settings:", settingsError.message);
    else if (settings) {
      updateContact(settings);
      if (settings.hero_image_url) { const hero = document.querySelector(".hero-photo"); if (hero) { hero.style.backgroundImage = `linear-gradient(0deg,rgba(10,31,48,.3),rgba(10,31,48,.02)),url("${settings.hero_image_url}")`; hero.dataset.photo = settings.hero_image_url; hero.classList.add("clickable-photo"); } }
    }
    const hero = document.querySelector(".hero-photo");
    if (hero) hero.addEventListener("click", () => { const bg = hero.dataset.photo || (getComputedStyle(hero).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1]); if (bg) openImage(bg, "Rao Transport Services banner"); });
  }
  loadPublicData();

  // OpenStreetMap location picker: users can search a Karachi area or tap the map.
  let map, activeMapTarget = "pickup", pickupMarker, dropMarker, searchTimer;
  const mapStatus = (message) => setText("mapStatus", message);
  function setLocation(target, label, lat, lon) {
    const input = $(target); const coords = $(target + "Coords");
    if (input) input.value = label;
    if (coords) coords.value = `${lat.toFixed(6)},${lon.toFixed(6)}`;
    const marker = target === "pickup" ? pickupMarker : dropMarker;
    if (marker) marker.setLatLng([lat, lon]);
    else if (map) { const created = L.marker([lat, lon]).addTo(map).bindPopup(target === "pickup" ? "Pickup" : "Drop-off"); if (target === "pickup") pickupMarker = created; else dropMarker = created; }
    if (map) map.setView([lat, lon], 15);
    mapStatus((target === "pickup" ? "Pickup" : "Drop-off") + " selected: " + label);
  }
  async function reverseLookup(lat, lon, target) {
    mapStatus("Finding the selected address…");
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=en`);
      if (!response.ok) throw new Error("Address lookup unavailable");
      const data = await response.json();
      const label = data.name ? `${data.name}, ${data.address?.suburb || data.address?.city_district || data.address?.city || "Karachi"}, Karachi` : (data.display_name || `Map pin ${lat.toFixed(4)}, ${lon.toFixed(4)}`).split(", Pakistan")[0];
      setLocation(target, label, lat, lon);
    } catch { setLocation(target, `Map pin ${lat.toFixed(5)}, ${lon.toFixed(5)}`, lat, lon); }
  }
  async function searchPlace(query, target) {
    if (!query.trim()) return;
    mapStatus("Searching Karachi locations…");
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=pk&viewbox=66.7,25.0,67.6,24.5&bounded=0&q=${encodeURIComponent(query + ", Karachi")}`;
      const response = await fetch(url); if (!response.ok) throw new Error("Search unavailable");
      const results = await response.json();
      const karachiResults = results.filter(r => /karachi|sindh/i.test(r.display_name));
      if (!karachiResults.length) { mapStatus("No Karachi result found. Try a nearby area name or tap the map."); return; }
      const r = karachiResults[0]; const lat = Number(r.lat), lon = Number(r.lon);
      setLocation(target, r.display_name.split(", Pakistan")[0], lat, lon);
    } catch { mapStatus("Location search is temporarily unavailable. You can still tap the map to choose a pin."); }
  }
  if (window.L && $("bookingMap")) {
    map = L.map("bookingMap").setView([24.9056, 67.0822], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
    map.on("click", e => reverseLookup(e.latlng.lat, e.latlng.lng, activeMapTarget));
    document.querySelectorAll("[data-map-target]").forEach(button => button.addEventListener("click", () => { activeMapTarget = button.dataset.mapTarget; mapStatus("Tap the map to select your " + (activeMapTarget === "pickup" ? "pickup" : "drop-off") + " point."); map.invalidateSize(); document.getElementById("bookingMap").scrollIntoView({ behavior: "smooth", block: "center" }); }));
    ["pickup", "dropoff"].forEach(id => { $(id).addEventListener("input", () => { const coords = $(id + "Coords"); if (coords) coords.value = ""; }); $(id).addEventListener("change", () => { if ($(id).value.trim()) { clearTimeout(searchTimer); searchTimer = setTimeout(() => searchPlace($(id).value, id), 500); } }); });
    $("useMyLocation")?.addEventListener("click", () => { if (!navigator.geolocation) { mapStatus("Your browser does not support location sharing."); return; } mapStatus("Requesting your location permission…"); navigator.geolocation.getCurrentPosition(pos => reverseLookup(pos.coords.latitude, pos.coords.longitude, activeMapTarget), () => mapStatus("Location permission was not granted. You can search or tap the map instead."), { enableHighAccuracy: true, timeout: 10000 }); });
    setTimeout(() => map.invalidateSize(), 300);
  } else { mapStatus("Map could not load. You can still type your pickup and drop-off locations."); }

  const bookingForm = $("bookingForm");
  if (bookingForm) bookingForm.addEventListener("submit", e => {
    e.preventDefault();
    const val = id => ($(id)?.value || "").trim();
    const pickupCoords = val("pickupCoords"), dropCoords = val("dropoffCoords");
    const message = [
      "*RAO TRANSPORT SERVICES — BOOKING REQUEST*", "━━━━━━━━━━━━━━━━━━━━",
      "Assalam-o-Alaikum, I would like to request a transport booking.", "",
      "*CUSTOMER DETAILS*", `Name: ${val("customerName")}`, `Phone / WhatsApp: ${val("customerPhone")}`, "",
      "*TRIP DETAILS*", `Pickup: ${val("pickup")}`, ...(pickupCoords ? [`Pickup map pin: https://www.google.com/maps?q=${pickupCoords}`] : []),
      `Drop-off: ${val("dropoff")}`, ...(dropCoords ? [`Drop-off map pin: https://www.google.com/maps?q=${dropCoords}`] : []),
      `Pickup date & time: ${val("pickupDate")}`, `Drop date & time: ${val("dropDate") || "Not specified"}`, `Vehicle required: ${val("vehicleSelect")}`, "",
      "*PAYMENT PREFERENCE*", `Method: ${val("paymentMethod")}`, `Status: ${val("paymentStatus") || "Not specified"}`, "",
      "*ADDITIONAL DETAILS*", val("notes") || "None", "━━━━━━━━━━━━━━━━━━━━", "Please confirm availability and share the total fare and advance/payment instructions. Thank you."
    ].join("\n");
    const number = (cfg.whatsappNumber || "923265913619").replace(/\D/g, "");
    window.open("https://wa.me/" + number + "?text=" + encodeURIComponent(message), "_blank", "noopener");
  });
})();

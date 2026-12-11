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

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[c]);
  }

  function renderFleet(list) {
    const grid = $("fleetGrid");
    if (!grid) return;
    setText("fleetCount", String(list.length).padStart(2, "0"));
    grid.innerHTML = list.map((v, i) => {
      const photo = v.photo_url || v.photo || "";
      const imageStyle = photo ? ` style="background-image:url('${escapeHtml(photo)}')"` : "";
      return `<article class="fleet-card"><div class="fleet-img"${imageStyle}></div><div class="fleet-info"><span>${String(i + 1).padStart(2, "0")} / ${escapeHtml((v.tag || "OUR FLEET").toUpperCase())}</span><h3>${escapeHtml(v.name)}</h3><p>${escapeHtml(v.details || "Contact us for details")}</p></div></article>`;
    }).join("");
  }

  function updateContact(settings) {
    const phone = settings.phone || cfg.displayPhone || "0326 5913619";
    const email = settings.email || cfg.email || "raotransportservices@gmail.com";
    const whatsapp = (settings.whatsapp_number || cfg.whatsappNumber || "923265913619").replace(/\D/g, "");
    setText("contactPhone", phone);
    const phoneLink = $("contactPhoneLink");
    if (phoneLink) phoneLink.href = "tel:" + phone.replace(/[^\d+]/g, "");
    const emailLink = $("contactEmail");
    if (emailLink) {
      emailLink.textContent = email;
      emailLink.href = "mailto:" + email;
    }
    cfg.whatsappNumber = whatsapp;
  }

  updateContact({});
  renderFleet(fallback);

  const ready = cfg.supabaseUrl && cfg.supabaseAnonKey && !String(cfg.supabaseUrl).startsWith("PASTE_");
  const sb = ready && window.supabase ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;

  async function loadPublicData() {
    if (!sb) return;

    const { data: vehicles, error: vehiclesError } = await sb
      .from("vehicles").select("*").eq("active", true).order("sort_order", { ascending: true });

    if (vehiclesError) {
      console.error("Could not load public vehicles from Supabase:", vehiclesError.message);
    } else if (Array.isArray(vehicles) && vehicles.length > 0) {
      renderFleet(vehicles);
      const select = $("vehicleSelect");
      if (select) {
        select.innerHTML = '<option value="">Choose a vehicle</option>' +
          vehicles.map(v => `<option>${escapeHtml(v.name)} — ${escapeHtml(v.details)}</option>`).join("") +
          '<option>Need guidance / Not sure</option>';
      }
    }

    const { data: settings, error: settingsError } = await sb
      .from("site_settings").select("*").eq("id", 1).maybeSingle();

    if (settingsError) {
      console.error("Could not load public site settings from Supabase:", settingsError.message);
    } else if (settings) {
      updateContact(settings);
      if (settings.hero_image_url) {
        const hero = document.querySelector(".hero-photo");
        if (hero) {
          hero.style.backgroundImage = `linear-gradient(0deg,rgba(10,31,48,.3),rgba(10,31,48,.02)),url("${settings.hero_image_url}")`;
        }
      }
    }
  }

  loadPublicData();

  const bookingForm = $("bookingForm");
  if (bookingForm) bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = (id) => ($(id)?.value || "").trim();
    const message = [
      "Assalam-o-Alaikum Rao Transport Services,",
      "I want to request a booking.",
      "Name: " + val("customerName"),
      "Phone: " + val("customerPhone"),
      "Pickup: " + val("pickup"),
      "Drop-off: " + val("dropoff"),
      "Pickup date/time: " + val("pickupDate"),
      "Drop date/time: " + (val("dropDate") || "Not specified"),
      "Vehicle: " + val("vehicleSelect"),
      "Additional details: " + (val("notes") || "None")
    ].join("\n");
    const number = (cfg.whatsappNumber || "923265913619").replace(/\D/g, "");
    window.open("https://wa.me/" + number + "?text=" + encodeURIComponent(message), "_blank", "noopener");
  });
})();

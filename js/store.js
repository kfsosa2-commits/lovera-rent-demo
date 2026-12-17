/* Lovera Rent Car · demo. Datos compartidos en localStorage (web, admin, CRM, chat). */
(function () {
  "use strict";
  var K = {
    fleet: "lovera.fleet.v1", res: "lovera.reservas.v1", convs: "lovera.convs.v1",
    chat: "lovera.chat.v1", search: "lovera.search.v1"
  };
  var WA = "18095550100", PHONE = "+1 (809) 555-0100";

  var PLACES = [
    "Aeropuerto Cibao (STI), Santiago",
    "Aeropuerto Las Américas (SDQ), Santo Domingo",
    "Aeropuerto Punta Cana (PUJ)",
    "Aeropuerto Gregorio Luperón (POP), Puerto Plata",
    "Aeropuerto La Romana (LRM)",
    "Aeropuerto El Catey (AZS), Samaná"
  ];
  var OTRA = "Otra dirección";

  var SEED = [
    { id: "crv26-roja", name: "Honda CR-V 2026 Roja", brand: "Honda", year: 2026, pax: 5, trans: "Automática", price: 85, avail: true, img: "img/hero-crv-2026-rojo.jpg", real: false, tag: "Nuevo" },
    { id: "crv26-xle", name: "Honda CR-V 2026 XLE Blanca", brand: "Honda", year: 2026, pax: 5, trans: "Automática", price: 90, avail: true, img: "img/studio-crv-2026-blanco.jpg", real: false, tag: "Nuevo" },
    { id: "crv26-exl", name: "Honda CR-V 2026 EXL", brand: "Honda", year: 2026, pax: 5, trans: "Automática", price: 95, avail: true, img: "img/real-crv-2026-exl.jpg", real: true, tag: "0 millas" },
    { id: "crv26-sport", name: "Honda CR-V 2026 Sport Touring", brand: "Honda", year: 2026, pax: 5, trans: "Automática", price: 105, avail: true, img: "img/real-crv-2026-sport-touring.jpg", real: true, tag: "Nuevo" },
    { id: "crv25-azul", name: "Honda CR-V 2025 Azul", brand: "Honda", year: 2025, pax: 5, trans: "Automática", price: 75, avail: true, img: "img/studio-crv-2025-azul.jpg", real: false, tag: "" },
    { id: "crv22", name: "Honda CR-V 2022", brand: "Honda", year: 2022, pax: 5, trans: "Automática", price: 60, avail: true, img: "img/real-crv-2022-rojo.jpg", real: true, tag: "" },
    { id: "crv19", name: "Honda CR-V 2019", brand: "Honda", year: 2019, pax: 5, trans: "Automática", price: 50, avail: true, img: "img/real-crv-2019.jpg", real: true, tag: "" },
    { id: "brv24", name: "Honda BR-V 2024", brand: "Honda", year: 2024, pax: 7, trans: "Automática", price: 55, avail: true, img: "img/studio-brv-2024.jpg", real: false, tag: "" },
    { id: "highlander19", name: "Toyota Highlander 2019", brand: "Toyota", year: 2019, pax: 7, trans: "Automática", price: 80, avail: true, img: "img/studio-highlander-2019.jpg", real: false, tag: "" },
    { id: "wrangler21", name: "Jeep Wrangler 2021", brand: "Jeep", year: 2021, pax: 5, trans: "Automática", price: 110, avail: true, img: "img/studio-wrangler-2021.jpg", real: false, tag: "" }
  ];

  function read(k, fb) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function base() { return document.body.getAttribute("data-base") || ""; }
  function imgSrc(s) { return !s ? "" : (/^(data:|https?:)/.test(s) ? s : base() + s); }

  function getFleet() { var f = read(K.fleet, null); return Array.isArray(f) && f.length ? f : clone(SEED); }
  function saveFleet(f) { return write(K.fleet, f); }

  /* reservas */
  var SEED_RES = [
    { num: "LR-EJ-0901", vehName: "Honda CR-V 2026 XLE Blanca", nombre: "Ana M. (ejemplo)", whatsapp: "+1 (809) 555-0111", correo: "ana.ejemplo@correo.test", desde: "2026-12-20", hasta: "2026-12-27", dias: 7, total: 630, entrega: "Aeropuerto Las Américas (SDQ), Santo Domingo", devolucion: "Aeropuerto Cibao (STI), Santiago", origen: "Web", estado: "Confirmada", ejemplo: true },
    { num: "LR-EJ-0902", vehName: "Jeep Wrangler 2021", nombre: "Carlos R. (ejemplo)", whatsapp: "+1 (809) 555-0122", correo: "", desde: "2026-12-22", hasta: "2026-12-25", dias: 3, total: 330, entrega: "Aeropuerto Punta Cana (PUJ)", devolucion: "Aeropuerto Punta Cana (PUJ)", origen: "Asistente IA", estado: "Pendiente de confirmar", ejemplo: true },
    { num: "LR-EJ-0903", vehName: "Honda BR-V 2024", nombre: "Laura P. (ejemplo)", whatsapp: "+1 (809) 555-0133", correo: "laura.ejemplo@correo.test", desde: "2026-12-18", hasta: "2026-12-21", dias: 3, total: 165, entrega: "Calle del Sol 10, Santiago (dirección de ejemplo)", devolucion: "Calle del Sol 10, Santiago (dirección de ejemplo)", origen: "Web", estado: "Confirmada", ejemplo: true }
  ];
  function getCreated() { return read(K.res, []); }
  function getReservas() { return getCreated().concat(SEED_RES); }
  function addReserva(r) {
    var list = getCreated();
    r.num = "LR-EJ-" + (1000 + list.length + 1);
    r.creada = new Date().toISOString();
    r.estado = r.estado || "Pendiente de confirmar";
    list.unshift(r);
    write(K.res, list);
    return r;
  }

  /* conversaciones CRM */
  function H(h) { return new Date(Date.now() - h * 3600 * 1000).toISOString(); }
  function seedConvs() {
    return [
      { id: "c1", nombre: "Ana M. (ejemplo)", tel: "+1 (809) 555-0111", estado: "ia", vehiculo: "Honda CR-V 2026 XLE Blanca", lugar: "Aeropuerto Las Américas (SDQ)", lastClient: H(2), msgs: [
        { de: "cliente", t: "Buenas, ¿tienen CR-V blanca para el 20?", at: H(2.2) },
        { de: "ia", t: "Hola, soy el asistente de Lovera Rent Car. Sí, hay una CR-V 2026 XLE Blanca. Precio de ejemplo: US$90 por día. ¿Hasta qué día la necesitas?", at: H(2.2) },
        { de: "cliente", t: "Hasta el 27. Y que me la entreguen en el aeropuerto de Santo Domingo.", at: H(2) },
        { de: "ia", t: "Perfecto. Entregamos en AILA (SDQ). Son 7 días, total de ejemplo US$630. ¿Me das tu nombre y correo para la reserva?", at: H(2) }
      ] },
      { id: "c2", nombre: "Carlos R. (ejemplo)", tel: "+1 (809) 555-0122", estado: "ia", vehiculo: "Jeep Wrangler 2021", lugar: "Aeropuerto Punta Cana (PUJ)", lastClient: H(30), msgs: [
        { de: "cliente", t: "Hola, necesito un Jeep para 3 días en Punta Cana", at: H(31) },
        { de: "ia", t: "Con gusto. El Jeep Wrangler 2021 está disponible. Precio de ejemplo: US$110 por día. ¿Te lo entregamos en el aeropuerto?", at: H(31) },
        { de: "cliente", t: "Sí, en PUJ. Lo pienso y te escribo.", at: H(30) }
      ] },
      { id: "c3", nombre: "Laura P. (ejemplo)", tel: "+1 (809) 555-0133", estado: "ia", vehiculo: "Honda BR-V 2024", lugar: "Santiago, dirección a elección", lastClient: H(6), msgs: [
        { de: "cliente", t: "¿Cuál es el más económico para 7 pasajeros?", at: H(6.1) },
        { de: "ia", t: "La Honda BR-V 2024 tiene 7 pasajeros. Precio de ejemplo: US$55 por día. ¿Para qué fechas la necesitas?", at: H(6) },
        { de: "cliente", t: "Del 18 al 21. ¿Pueden llevármela a mi casa en Santiago?", at: H(6) }
      ] },
      { id: "c4", nombre: "Miguel S. (ejemplo)", tel: "+1 (809) 555-0144", estado: "ia", vehiculo: "Honda CR-V 2026 Sport Touring", lugar: "Aeropuerto Cibao (STI)", lastClient: H(50), msgs: [
        { de: "cliente", t: "Quiero la Sport Touring para enero", at: H(50) },
        { de: "ia", t: "Buena elección. Precio de ejemplo: US$105 por día. Dime las fechas exactas y te confirmo disponibilidad.", at: H(50) }
      ] }
    ];
  }
  function getConvs() {
    var c = read(K.convs, null);
    if (!Array.isArray(c)) { c = seedConvs(); write(K.convs, c); }
    return c;
  }
  function saveConvs(c) { return write(K.convs, c); }

  function resetDemo() { Object.keys(K).forEach(function (k) { try { localStorage.removeItem(K[k]); } catch (e) {} }); }

  function toast(msg) {
    var t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove("on"); }, 2600);
  }

  function money(n) { return "US$" + Number(n || 0).toLocaleString("en-US"); }
  function fmtDate(iso) { if (!iso) return ""; var p = iso.split("-"); var m = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]; return p[2] + " " + m[+p[1] - 1] + " " + p[0]; }
  function days(a, b) { var d = Math.round((new Date(b) - new Date(a)) / 86400000); return d < 1 ? 1 : d; }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

  var I = {
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6A8 8 0 1 1 21 12z"/></svg>',
    arrow: '<svg class="flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1"/><circle cx="9.5" cy="8" r="3.5"/><path d="M21 20v-1a4 4 0 0 0-3-3.9M16 4.2a3.5 3.5 0 0 1 0 7.6"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7l2-3h6l2 3M7 15h.01M17 15h.01"/></svg>',
    plane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/></svg>'
  };

  /* ayuda bajo los campos de fecha: el orden depende del idioma del navegador */
  function dateHints() {
    var order = [];
    try { new Intl.DateTimeFormat(navigator.language || "es-DO").formatToParts(new Date(2031, 10, 22)).forEach(function (p) { if (p.type === "day") order.push("día"); else if (p.type === "month") order.push("mes"); else if (p.type === "year") order.push("año"); }); } catch (e) {}
    if (order.length !== 3) order = ["día", "mes", "año"];
    document.querySelectorAll('input[type="date"]').forEach(function (i) {
      var f = i.closest(".field"); if (!f || f.querySelector(".help-fecha")) return;
      var h = document.createElement("small"); h.className = "help-fecha"; h.textContent = "Orden: " + order.join(" / ");
      f.appendChild(h);
    });
  }
  dateHints();

  window.LR = { K: K, WA: WA, PHONE: PHONE, PLACES: PLACES, OTRA: OTRA, SEED: SEED, I: I, read: read, write: write, esc: esc, imgSrc: imgSrc,
    getFleet: getFleet, saveFleet: saveFleet, getReservas: getReservas, getCreated: getCreated, addReserva: addReserva,
    getConvs: getConvs, saveConvs: saveConvs, resetDemo: resetDemo, toast: toast, money: money, fmtDate: fmtDate, days: days, norm: norm, clone: clone };
})();

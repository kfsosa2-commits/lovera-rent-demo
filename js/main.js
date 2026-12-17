/* Inicio: header, buscador, flota, reveal */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = LR.esc, I = LR.I;

  if (/[?&]shot/.test(location.search)) document.documentElement.classList.add("shot");
  /* header */
  var hdr = $("#hdr"), burger = $("#burger"), menu = $("#menu");
  function onScroll() { hdr.classList.toggle("is-solid", window.scrollY > 24); }
  onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
  function setMenu(open) {
    burger.setAttribute("aria-expanded", open); burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    menu.classList.toggle("is-open", open); document.body.style.overflow = open ? "hidden" : "";
    if (open) hdr.classList.add("is-solid"); else onScroll();
  }
  burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth >= 960) setMenu(false); });

  /* reveal */
  var els = document.querySelectorAll(".rv:not(.hero .rv)");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
  } else els.forEach(function (e) { e.classList.add("in"); });

  /* buscador */
  var sel = $("#s-lugar"), desde = $("#s-desde"), hasta = $("#s-hasta"), otroW = $("#s-otro-wrap"), otro = $("#s-otro"), err = $("#s-err");
  sel.innerHTML = LR.PLACES.concat([LR.OTRA]).map(function (p) { return "<option>" + esc(p) + "</option>"; }).join("");
  var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  var iso = today.toISOString().slice(0, 10);
  desde.min = iso; hasta.min = iso;
  sel.addEventListener("change", function () { var o = sel.value === LR.OTRA; otroW.hidden = !o; if (o) otro.focus(); });
  desde.addEventListener("change", function () { hasta.min = desde.value || iso; if (hasta.value && hasta.value < desde.value) hasta.value = desde.value; });

  var search = LR.read(LR.K.search, null);
  if (search) { sel.value = search.lugarSel || sel.value; desde.value = search.desde || ""; hasta.value = search.hasta || ""; if (sel.value === LR.OTRA) { otroW.hidden = false; otro.value = search.otro || ""; } }

  function lugarActual() { return sel.value === LR.OTRA ? (otro.value.trim() || "") : sel.value; }

  $("#buscador").addEventListener("submit", function (e) {
    e.preventDefault(); err.textContent = ""; [desde, hasta, otro].forEach(function (x) { x.removeAttribute("aria-invalid"); });
    var msg = "";
    if (sel.value === LR.OTRA && !otro.value.trim()) { msg = "Escribe la dirección de entrega."; otro.setAttribute("aria-invalid", "true"); otro.focus(); }
    else if (!desde.value) { msg = "Elige la fecha de inicio."; desde.setAttribute("aria-invalid", "true"); desde.focus(); }
    else if (!hasta.value) { msg = "Elige la fecha de fin."; hasta.setAttribute("aria-invalid", "true"); hasta.focus(); }
    else if (hasta.value < desde.value) { msg = "La fecha de fin no puede ser antes del inicio."; hasta.setAttribute("aria-invalid", "true"); hasta.focus(); }
    if (msg) { err.textContent = msg; return; }
    LR.write(LR.K.search, { lugarSel: sel.value, otro: otro.value.trim(), lugar: lugarActual(), desde: desde.value, hasta: hasta.value });
    renderResumen(); renderFlota();
    document.getElementById("flota").scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });

  /* flota */
  var grid = $("#flota-grid"), filtros = $("#filtros"), res = $("#busqueda-res"), marca = "Todos";
  function qs() {
    var s = LR.read(LR.K.search, null), p = [];
    if (s) { if (s.lugar) p.push("lugar=" + encodeURIComponent(s.lugar)); if (s.desde) p.push("desde=" + s.desde); if (s.hasta) p.push("hasta=" + s.hasta); }
    return p;
  }
  function card(v, i) {
    var p = qs(); p.unshift("v=" + encodeURIComponent(v.id));
    var foto = v.img ? '<img src="' + esc(LR.imgSrc(v.img)) + '" alt="' + esc(v.name) + '" loading="lazy" width="900" height="675">' : '<img src="logo/monograma.svg" alt="">';
    var btn = v.avail
      ? '<a class="btn btn-primario btn-sm" href="reservar/index.html?' + p.join("&") + '">Reservar</a>'
      : '<span class="btn btn-primario btn-sm" aria-disabled="true">Reservar</span>';
    return '<article class="veh rv" style="--i:' + (i % 3) + '"><div class="veh-foto' + (v.real ? " real" : "") + (v.img ? "" : " vacia") + '">' + foto +
      (v.tag ? '<span class="veh-tag">' + esc(v.tag) + "</span>" : "") + (v.avail ? "" : '<span class="veh-nd">No disponible</span>') + "</div>" +
      '<div class="veh-body"><h3 class="veh-nombre">' + esc(v.name) + "</h3>" +
      '<ul class="veh-meta"><li>' + I.gear + esc(v.year) + "</li><li>" + I.users + esc(v.pax) + ' pasajeros</li><li>' + I.spark + esc(v.trans) + "</li></ul>" +
      '<div class="veh-pie"><div class="precio"><span class="ejemplo">Precio de ejemplo</span><b>' + LR.money(v.price) + "</b><small>por día</small></div>" + btn + "</div></div></article>";
  }
  function renderFlota() {
    var f = LR.getFleet(), marcas = ["Todos"];
    f.forEach(function (v) { if (v.brand && marcas.indexOf(v.brand) < 0) marcas.push(v.brand); });
    if (marcas.indexOf(marca) < 0) marca = "Todos";
    filtros.innerHTML = marcas.map(function (m) { return '<button type="button" class="chip" aria-pressed="' + (m === marca) + '" data-m="' + esc(m) + '">' + esc(m) + "</button>"; }).join("");
    var list = f.filter(function (v) { return marca === "Todos" || v.brand === marca; });
    grid.innerHTML = list.length ? list.map(card).join("") : '<p class="lead">No hay vehículos en esta categoría.</p>';
    grid.querySelectorAll(".rv").forEach(function (e) { requestAnimationFrame(function () { e.classList.add("in"); }); });
  }
  filtros.addEventListener("click", function (e) { var b = e.target.closest("[data-m]"); if (!b) return; marca = b.getAttribute("data-m"); renderFlota(); var nb = filtros.querySelector('[data-m="' + marca + '"]'); if (nb) nb.focus(); });
  function renderResumen() {
    var s = LR.read(LR.K.search, null);
    if (!s || !s.desde) { res.hidden = true; return; }
    res.hidden = false;
    res.innerHTML = "<span><b>Tu búsqueda:</b> " + esc(LR.fmtDate(s.desde)) + " al " + esc(LR.fmtDate(s.hasta)) + ", entrega en " + esc(s.lugar) + ".</span> <button type=\"button\" class=\"link\" id=\"limpiar\">Limpiar</button>";
    $("#limpiar").addEventListener("click", function () { try { localStorage.removeItem(LR.K.search); } catch (e) {} desde.value = ""; hasta.value = ""; renderResumen(); renderFlota(); });
  }
  renderResumen(); renderFlota();
})();

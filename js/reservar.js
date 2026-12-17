/* Flujo de reserva por pasos. Guarda en localStorage para el CRM. */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); }, esc = LR.esc;
  if (/[?&]shot/.test(location.search)) document.documentElement.classList.add("shot");
  var TITLES = ["Elige tu <span class=\"accent\">vehículo</span>", "¿Qué <span class=\"accent\">fechas</span>?", "¿Dónde te lo <span class=\"accent\">entregamos</span>?", "Tus <span class=\"accent\">datos</span>", "Revisa y <span class=\"accent\">confirma</span>"];
  var NAMES = ["Vehículo", "Fechas", "Lugar", "Datos", "Resumen"];
  var q = new URLSearchParams(location.search), fleet = LR.getFleet(), step = 0, sel = q.get("v") || "";
  var places = LR.PLACES.concat([LR.OTRA]);
  var iso = (function () { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); })();

  var fl = $("#f-lugar"), fd = $("#f-dev"), desde = $("#f-desde"), hasta = $("#f-hasta"), mismo = $("#f-mismo");
  [fl, fd].forEach(function (s) { s.innerHTML = places.map(function (p) { return "<option>" + esc(p) + "</option>"; }).join(""); });
  desde.min = iso; hasta.min = iso;
  if (q.get("desde")) desde.value = q.get("desde");
  if (q.get("hasta")) hasta.value = q.get("hasta");
  if (q.get("lugar")) { if (places.indexOf(q.get("lugar")) >= 0) fl.value = q.get("lugar"); else { fl.value = LR.OTRA; $("#f-otra").value = q.get("lugar"); } }
  if (!fleet.some(function (v) { return v.id === sel && v.avail; })) sel = "";

  $("#opts").innerHTML = fleet.map(function (v) {
    return '<label class="opt"><input type="radio" name="veh" value="' + esc(v.id) + '"' + (v.id === sel ? " checked" : "") + (v.avail ? "" : " disabled") + '><span class="im">' + (v.img ? '<img src="' + esc(LR.imgSrc(v.img)) + '" alt="" loading="lazy">' : "") + '</span><span><b>' + esc(v.name) + '</b><small>' + esc(v.pax) + ' pasajeros · ' + esc(v.trans) + '</small><br><span class="pp">' + LR.money(v.price) + '/día</span> <small>(precio de ejemplo)</small>' + (v.avail ? "" : '<br><small style="color:var(--error)">No disponible</small>') + '</span></label>';
  }).join("");

  function veh() { return fleet.filter(function (v) { return v.id === sel; })[0]; }
  function lugarE() { return fl.value === LR.OTRA ? $("#f-otra").value.trim() : fl.value; }
  function lugarD() { return mismo.checked ? lugarE() : (fd.value === LR.OTRA ? $("#f-otra-d").value.trim() : fd.value); }
  function dias() { return desde.value && hasta.value && hasta.value >= desde.value ? LR.days(desde.value, hasta.value) : 0; }

  function syncPlaces() {
    $("#w-otra").hidden = fl.value !== LR.OTRA; $("#w-dev").hidden = mismo.checked; $("#w-otra-d").hidden = mismo.checked || fd.value !== LR.OTRA;
  }
  fl.addEventListener("change", syncPlaces); fd.addEventListener("change", syncPlaces); mismo.addEventListener("change", syncPlaces); syncPlaces();
  $("#opts").addEventListener("change", function (e) { sel = e.target.value; renderResumen(); $("#e0").textContent = ""; });
  desde.addEventListener("change", function () { hasta.min = desde.value || iso; if (hasta.value && hasta.value < desde.value) hasta.value = desde.value; renderResumen(); });
  document.getElementById("rs-form").addEventListener("input", renderResumen);

  function renderResumen() {
    var v = veh(), d = dias(), h = "<h2 class=\"h3\">Tu reserva</h2><dl>";
    h += "<div><dt>Vehículo</dt><dd>" + (v ? esc(v.name) : "Sin elegir") + "</dd></div>";
    h += "<div><dt>Fechas</dt><dd>" + (desde.value && hasta.value ? esc(LR.fmtDate(desde.value)) + " al " + esc(LR.fmtDate(hasta.value)) + " (" + d + (d === 1 ? " día" : " días") + ")" : "Sin elegir") + "</dd></div>";
    h += "<div><dt>Entrega</dt><dd>" + esc(lugarE() || "Sin elegir") + "</dd></div>";
    h += "<div><dt>Devolución</dt><dd>" + esc(lugarD() || "Sin elegir") + "</dd></div></dl>";
    var tot = v && d ? v.price * d : 0;
    h += '<div class="tot"><div><span class="ejemplo">Precio de ejemplo</span><div class="nota">' + (v ? LR.money(v.price) + " × " + (d || 0) + " días" : "Elige un vehículo") + '</div></div><div style="text-align:right"><span class="label muted">Total de ejemplo</span><br><b>' + LR.money(tot) + "</b></div></div>";
    $("#resumen").innerHTML = h;
    $("#resumen-5").innerHTML = '<div class="card">' + h + "</div>";
    $("#mini").innerHTML = "<span>" + (v ? "<b>" + esc(v.name) + "</b>" + (d ? " · " + d + (d === 1 ? " día" : " días") : "") : "Elige un vehículo para ver tu reserva") + "</span>" + (tot ? "<span style=\"text-align:right\"><span class=\"nota\">Total de ejemplo</span><br><b>" + LR.money(tot) + "</b></span>" : "");
  }

  function setErr(id, msg, el) { $(id).textContent = msg; if (el) el.focus(); return !msg; }
  function mark(el, bad) { if (bad) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); }
  function validate(s) {
    if (s === 0) return setErr("#e0", veh() ? "" : "Elige un vehículo para continuar.", document.querySelector('input[name=veh]:not(:disabled)'));
    if (s === 1) {
      [desde, hasta].forEach(function (x) { mark(x, false); });
      if (!desde.value) { mark(desde, true); return setErr("#e1", "Elige la fecha de entrega.", desde); }
      if (!hasta.value) { mark(hasta, true); return setErr("#e1", "Elige la fecha de devolución.", hasta); }
      if (hasta.value < desde.value) { mark(hasta, true); return setErr("#e1", "La devolución no puede ser antes de la entrega.", hasta); }
      return setErr("#e1", "");
    }
    if (s === 2) {
      var o = $("#f-otra"), od = $("#f-otra-d"); mark(o, false); mark(od, false);
      if (!lugarE()) { mark(o, true); return setErr("#e2", "Escribe la dirección de entrega.", o); }
      if (!lugarD()) { mark(od, true); return setErr("#e2", "Escribe la dirección de devolución.", od); }
      return setErr("#e2", "");
    }
    if (s === 3) {
      var n = $("#f-nombre"), w = $("#f-wa"), c = $("#f-correo"); [n, w, c].forEach(function (x) { mark(x, false); });
      if (n.value.trim().length < 2) { mark(n, true); return setErr("#e3", "Escribe tu nombre.", n); }
      if (w.value.replace(/\D/g, "").length < 10) { mark(w, true); return setErr("#e3", "Escribe un WhatsApp válido, con código de área.", w); }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.value.trim())) { mark(c, true); return setErr("#e3", "Escribe un correo válido.", c); }
      return setErr("#e3", "");
    }
    return true;
  }

  function show(s) {
    step = s;
    document.querySelectorAll(".paso-panel").forEach(function (p) { p.hidden = +p.getAttribute("data-paso") !== s; });
    $("#titulo-paso").innerHTML = TITLES[s];
    $("#pasos-bar").innerHTML = NAMES.map(function (n, i) { return '<li class="' + (i < s ? "hecho" : i === s ? "on" : "") + '"' + (i === s ? ' aria-current="step"' : "") + ">" + (i + 1) + '<span class="t"> ' + n + "</span></li>"; }).join("");
    $("#paso-txt").innerHTML = "Paso " + (s + 1) + " de 5 · <b>" + NAMES[s] + "</b>";
    $("#mini").hidden = s === 4;
    $("#b-atras").hidden = s === 0;
    $("#b-sig").textContent = s === 4 ? "Confirmar reserva" : "Continuar";
    var f = document.querySelector('.paso-panel:not([hidden]) input:not([type=radio]):not(:disabled), .paso-panel:not([hidden]) select');
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  $("#b-sig").addEventListener("click", function () {
    if (!validate(step)) return;
    if (step < 4) return show(step + 1);
    confirmar();
  });
  $("#b-atras").addEventListener("click", function () { if (step > 0) show(step - 1); });
  document.getElementById("rs-form").addEventListener("submit", function (e) { e.preventDefault(); $("#b-sig").click(); });

  function confirmar() {
    var v = veh(), d = dias();
    var r = LR.addReserva({ vehId: v.id, vehName: v.name, price: v.price, desde: desde.value, hasta: hasta.value, horaD: $("#f-hora-d").value, horaH: $("#f-hora-h").value, dias: d, total: v.price * d, entrega: lugarE(), devolucion: lugarD(), nombre: $("#f-nombre").value.trim(), whatsapp: $("#f-wa").value.trim(), correo: $("#f-correo").value.trim(), origen: "Web" });
    $("#vista-form").hidden = true;
    var c = $("#vista-conf"); c.hidden = false;
    var msg = encodeURIComponent("Hola, acabo de reservar en la web: " + r.num + " (" + v.name + ").");
    c.innerHTML = '<p class="label kicker">Reserva recibida</p><h1 class="h2">Te confirmamos <span class="accent">por WhatsApp</span></h1><p class="lead" style="margin-top:var(--s-4)">Gracias, ' + esc(r.nombre.split(" ")[0]) + ". Un asesor te escribirá al " + esc(r.whatsapp) + " para confirmar todo.</p>" +
      '<p class="num" aria-label="Número de reserva">' + esc(r.num) + '</p> <span class="ejemplo">Número de ejemplo</span>' +
      "<dl><div><dt>Vehículo</dt><dd>" + esc(r.vehName) + "</dd></div><div><dt>Fechas</dt><dd>" + esc(LR.fmtDate(r.desde)) + " al " + esc(LR.fmtDate(r.hasta)) + " (" + r.dias + " días)</dd></div><div><dt>Entrega</dt><dd>" + esc(r.entrega) + "</dd></div><div><dt>Devolución</dt><dd>" + esc(r.devolucion) + '</dd></div><div><dt>Total</dt><dd>' + LR.money(r.total) + ' <span class="ejemplo">Precio de ejemplo</span></dd></div></dl>' +
      '<div class="acciones"><a class="btn btn-wa btn-lg" href="https://wa.me/' + LR.WA + "?text=" + msg + '" target="_blank" rel="noopener">Escribir por WhatsApp</a><a class="btn btn-sec btn-lg" href="../crm/index.html">Ver en el CRM</a><a class="btn btn-sec btn-lg" href="../index.html">Volver al inicio</a></div>' +
      '<p class="nota" style="margin-top:var(--s-5)">Demo: la reserva se guardó solo en este navegador y ya aparece en la pestaña Reservas del CRM.</p>';
    c.focus(); window.scrollTo(0, 0);
  }
  renderResumen(); show(sel ? (desde.value && hasta.value ? 2 : 1) : 0);
})();

/* Bandeja CRM: conversaciones (IA/humano, ventana de 24 h), reservas y clientes. Datos de ejemplo. */
(function () {
  "use strict";
  var esc = LR.esc, $ = function (s) { return document.querySelector(s); };
  var WIN = 24 * 3600 * 1000;
  var TPL = [
    { id: "conf", nombre: "Confirmación de reserva", txt: "Hola {nombre}, tu reserva de {vehiculo} está confirmada. Te esperamos en {lugar}. Cualquier cambio, escríbenos por aquí." },
    { id: "ent", nombre: "Recordatorio de entrega", txt: "Hola {nombre}, te recordamos tu entrega de {vehiculo} en {lugar}. Avísanos si tu hora de llegada cambia." },
    { id: "dev", nombre: "Recordatorio de devolución", txt: "Hola {nombre}, te recordamos que se acerca la devolución de {vehiculo}. Confírmanos el lugar y la hora, por favor." }
  ];
  var convs = LR.getConvs(), cur = null;
  if (window.innerWidth >= 900) { cur = convs.slice().sort(function (a, b) { return new Date(b.lastClient) - new Date(a.lastClient); })[0].id; }

  /* pestañas */
  var tabs = ["conv", "res", "cli"];
  function tab(k) {
    tabs.forEach(function (t) { var on = t === k; $("#t-" + t).setAttribute("aria-selected", on); $("#t-" + t).tabIndex = on ? 0 : -1; $("#p-" + t).hidden = !on; });
    if (k === "conv") renderConv(); if (k === "res") renderRes(); if (k === "cli") renderCli();
  }
  tabs.forEach(function (t, i) {
    var b = $("#t-" + t);
    b.addEventListener("click", function () { tab(t); });
    b.addEventListener("keydown", function (e) {
      var n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!n) return;
      var k = tabs[(i + n + 3) % 3]; tab(k); $("#t-" + k).focus();
    });
  });

  function ventana(c) { var rest = WIN - (Date.now() - new Date(c.lastClient).getTime()); return { dentro: rest > 0, h: Math.max(0, Math.floor(rest / 3600000)), m: Math.max(0, Math.floor((rest % 3600000) / 60000)) }; }
  function hhmm(iso) { return new Date(iso).toLocaleString("es-DO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }); }
  function fill(t, c) { return t.replace("{nombre}", c.nombre.split(" ")[0]).replace("{vehiculo}", c.vehiculo || "tu vehículo").replace("{lugar}", c.lugar || "el lugar acordado"); }

  function renderConv() {
    convs = LR.getConvs();
    convs.sort(function (a, b) { return new Date(b.lastClient) - new Date(a.lastClient); });
    var el = $("#p-conv");
    el.innerHTML = '<div class="crm-conv' + (cur ? " hilo-abierto" : "") + '" id="cv"><div class="c-lista" role="list" aria-label="Conversaciones">' +
      convs.map(function (c) {
        var last = c.msgs[c.msgs.length - 1], w = ventana(c);
        return '<button type="button" role="listitem" class="c-item" data-id="' + esc(c.id) + '"' + (cur === c.id ? ' aria-current="true"' : "") + '><span class="r1"><b>' + esc(c.nombre) + '</b><span class="pill ' + (c.estado === "ia" ? "ia" : "hum") + '">' + (c.estado === "ia" ? "IA atendiendo" : "Humano") + '</span></span><span class="pv">' + esc(last ? last.t : "") + '</span><span class="nota">' + (w.dentro ? "Ventana 24 h: quedan " + w.h + " h" : "Ventana 24 h cerrada") + "</span></button>";
      }).join("") + '</div><div class="c-hilo" id="hilo"></div></div>';
    el.querySelector(".c-lista").addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (!b) return; cur = b.getAttribute("data-id"); renderConv(); });
    renderHilo();
  }

  function renderHilo() {
    var h = $("#hilo"), c = convs.filter(function (x) { return x.id === cur; })[0];
    if (!c) { h.innerHTML = '<div class="c-vacio"><p>Elige una conversación para verla.<br><span class="nota">Las conversaciones de esta pantalla son de ejemplo, salvo la del chat de la web.</span></p></div>'; return; }
    var w = ventana(c), humano = c.estado === "humano";
    var html = '<div class="c-top"><div><button type="button" class="link volver" id="volver" style="margin-bottom:8px">&larr; Volver</button><b>' + esc(c.nombre) + '</b><div class="sub">' + esc(c.tel) + ' · ' + esc(c.vehiculo || "Sin vehículo aún") + '</div></div><div style="display:flex;gap:var(--s-3);align-items:center;flex-wrap:wrap"><span class="pill ' + (humano ? "hum" : "ia") + '">' + (humano ? "Humano" : "IA atendiendo") + "</span>" +
      (humano ? '<button type="button" class="btn btn-sec btn-sm" id="devolver">Devolver a la IA</button>' : '<button type="button" class="btn btn-primario btn-sm" id="tomar">Tomar conversación</button>') + "</div></div>";
    html += '<div class="ventana ' + (w.dentro ? "dentro" : "fuera") + '" role="status">' + LR.I.clock.replace("<svg", '<svg width="16" height="16"') + (w.dentro ? " Ventana de 24 h abierta: quedan " + w.h + " h " + w.m + " min. Puedes escribir mensaje libre." : " Ventana de 24 h cerrada: solo puedes enviar plantillas aprobadas.") + "</div>";
    html += '<div class="c-msgs" id="msgs" role="log" aria-label="Mensajes">' + c.msgs.map(function (m) {
      var cls = m.de === "cliente" ? "cli" : m.de === "ia" ? "out" : "hum", who = m.de === "cliente" ? esc(c.nombre.split(" ")[0]) : m.de === "ia" ? "Asistente IA" : m.de === "plantilla" ? "Plantilla" : "Tú";
      return '<div class="msg ' + cls + '">' + esc(m.t) + "<small>" + who + " · " + esc(hhmm(m.at)) + "</small></div>";
    }).join("") + "</div>";
    if (!humano) html += '<div class="c-comp"><p class="nota">La IA está atendiendo esta conversación. Toma la conversación para escribir tú.</p></div>';
    else if (w.dentro) html += '<form class="c-comp" id="f-libre"><label class="sr-only" for="txt">Mensaje</label><div class="fila"><input class="input" id="txt" autocomplete="off" placeholder="Escribe un mensaje libre"><button class="btn btn-primario" type="submit">Enviar</button></div><button type="button" class="link" id="sim" style="justify-self:start">Simular respuesta del cliente</button></form>';
    else html += '<form class="c-comp" id="f-tpl"><label for="tpl" class="label muted">Plantilla de utilidad</label><div class="fila tpl"><select class="select" id="tpl">' + TPL.map(function (t) { return '<option value="' + t.id + '">' + esc(t.nombre) + "</option>"; }).join("") + '</select><button class="btn btn-primario" type="submit">Enviar plantilla</button></div><p class="tpl-prev" id="tpl-prev"></p><button type="button" class="link" id="sim" style="justify-self:start">Simular respuesta del cliente (reabre la ventana)</button></form>';
    h.innerHTML = html;
    var ms = $("#msgs"); ms.scrollTop = ms.scrollHeight;
    var v = $("#volver"); if (v) v.addEventListener("click", function () { cur = null; renderConv(); });
    var t = $("#tomar"); if (t) t.addEventListener("click", function () { c.estado = "humano"; save(); renderConv(); var i = $("#txt") || $("#tpl"); if (i) i.focus(); });
    var d = $("#devolver"); if (d) d.addEventListener("click", function () { c.estado = "ia"; save(); renderConv(); });
    var fl = $("#f-libre"); if (fl) fl.addEventListener("submit", function (e) { e.preventDefault(); var v = $("#txt").value.trim(); if (!v) return; c.msgs.push({ de: "humano", t: v, at: new Date().toISOString() }); save(); renderConv(); $("#txt").focus(); });
    var ft = $("#f-tpl"); if (ft) {
      var sel = $("#tpl"), pv = $("#tpl-prev"), up = function () { pv.textContent = fill(TPL.filter(function (x) { return x.id === sel.value; })[0].txt, c); }; up(); sel.addEventListener("change", up);
      ft.addEventListener("submit", function (e) { e.preventDefault(); c.msgs.push({ de: "plantilla", t: pv.textContent, at: new Date().toISOString() }); save(); renderConv(); LR.toast("Plantilla enviada (simulado)"); });
    }
    var s = $("#sim"); if (s) s.addEventListener("click", function () { var n = new Date().toISOString(); c.msgs.push({ de: "cliente", t: "Gracias, quedo atento.", at: n }); c.lastClient = n; save(); renderConv(); });
  }
  function save() { LR.saveConvs(convs); }

  function renderRes() {
    var r = LR.getReservas(), el = $("#p-res");
    el.innerHTML = '<p class="nota" style="margin-bottom:var(--s-4)"><span class="tagdemo">Datos de ejemplo</span> Las reservas creadas en la web o por el asistente aparecen arriba, con su número LR-EJ.</p><div class="tabla-wrap"><table><thead><tr><th>N.º</th><th>Cliente</th><th>Vehículo</th><th>Fechas</th><th>Entrega</th><th>Devolución</th><th>Total (ejemplo)</th><th>Origen</th><th>Estado</th></tr></thead><tbody>' +
      r.map(function (x) {
        var f = x.desde ? LR.fmtDate(x.desde) + " al " + LR.fmtDate(x.hasta) : (x.fechasTxt || "Por confirmar");
        return "<tr><td class=\"t-nom\"><b>" + esc(x.num) + "</b></td><td data-label=\"Cliente\">" + esc(x.nombre) + "<br><span class=\"nota\">" + esc(x.whatsapp) + "</span></td><td data-label=\"Vehículo\">" + esc(x.vehName) + "</td><td data-label=\"Fechas\">" + esc(f) + "</td><td data-label=\"Entrega\">" + esc(x.entrega) + "</td><td data-label=\"Devolución\">" + esc(x.devolucion) + "</td><td data-label=\"Total (ejemplo)\">" + (x.total ? LR.money(x.total) : "Por confirmar") + '</td><td data-label=\"Origen\">' + esc(x.origen) + '</td><td data-label=\"Estado\"><span class="pill ' + (x.estado === "Confirmada" ? "ok" : "pend") + '">' + esc(x.estado) + "</span></td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function renderCli() {
    var map = {}, el = $("#p-cli");
    LR.getReservas().forEach(function (x) { var k = x.whatsapp || x.nombre; var c = map[k] || (map[k] = { nombre: x.nombre, tel: x.whatsapp, correo: x.correo, n: 0, ult: "", total: 0 }); c.n++; c.total += x.total || 0; if (x.correo) c.correo = x.correo; c.ult = c.ult || x.vehName; });
    LR.getConvs().forEach(function (x) { if (!map[x.tel]) map[x.tel] = { nombre: x.nombre, tel: x.tel, correo: "", n: 0, ult: x.vehiculo, total: 0 }; });
    var list = Object.keys(map).map(function (k) { return map[k]; });
    el.innerHTML = '<p class="nota" style="margin-bottom:var(--s-4)"><span class="tagdemo">Datos de ejemplo</span> Los clientes se arman solos a partir de reservas y conversaciones.</p><div class="tabla-wrap"><table><thead><tr><th>Cliente</th><th>WhatsApp</th><th>Correo</th><th>Reservas</th><th>Último interés</th><th>Total (ejemplo)</th></tr></thead><tbody>' +
      list.map(function (c) { return "<tr><td class=\"t-nom\"><b>" + esc(c.nombre) + "</b></td><td data-label=\"WhatsApp\">" + esc(c.tel) + "</td><td data-label=\"Correo\">" + esc(c.correo || "Sin correo") + "</td><td data-label=\"Reservas\">" + c.n + "</td><td data-label=\"Último interés\">" + esc(c.ult || "Sin dato") + "</td><td data-label=\"Total (ejemplo)\">" + (c.total ? LR.money(c.total) : "Sin reservas") + "</td></tr>"; }).join("") + "</tbody></table></div>";
  }
  tab("conv");
})();

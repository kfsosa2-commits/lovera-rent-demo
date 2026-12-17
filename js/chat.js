/* Widget de chat simulado: "Demo del asistente IA". Reglas simples, sin servicios externos. */
(function () {
  "use strict";
  var esc = LR.esc, norm = LR.norm, I = LR.I, base = document.body.getAttribute("data-base") || "";
  var coarse = window.matchMedia("(pointer: coarse)").matches, SK = LR.K.chat, reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var wrap = document.createElement("div");
  wrap.innerHTML =
    '<button class="chat-fab" id="chat-fab" aria-expanded="false" aria-controls="chat">' + I.chat + '<span>WhatsApp</span></button>' +
    '<section class="chat" id="chat" role="dialog" aria-label="Chat con el asistente de Lovera Rent Car (demo)">' +
    '<div class="chat-h"><div class="chat-av"><img src="' + base + 'logo/monograma.svg" alt=""></div><div class="tt"><b>Lovera Rent Car</b><span>Asistente IA · en línea 24/7</span></div>' +
    '<button class="ibtn" id="chat-reset" aria-label="Reiniciar conversación de la demo" title="Reiniciar">' + I.redo + '</button>' +
    '<button class="ibtn" id="chat-x" aria-label="Cerrar chat">' + I.close + '</button></div>' +
    '<p class="chat-demo">Demo del asistente IA · precios de ejemplo</p>' +
    '<div class="chat-msgs" id="chat-msgs" role="log" aria-live="polite"></div>' +
    '<div class="chat-chips" id="chat-chips"></div>' +
    '<form class="chat-f" id="chat-form"><label class="sr-only" for="chat-in">Escribe tu mensaje</label><input class="input" id="chat-in" autocomplete="off" placeholder="Escribe tu mensaje"><button class="btn btn-primario" type="submit" aria-label="Enviar">' + I.send + '</button></form></section>';
  document.body.appendChild(wrap);

  var fab = document.getElementById("chat-fab"), panel = document.getElementById("chat"), box = document.getElementById("chat-msgs"),
      form = document.getElementById("chat-form"), input = document.getElementById("chat-in"), chips = document.getElementById("chat-chips");

  var state = LR.read(SK, null);
  function seedState() {
    var t = Date.now();
    return { step: null, data: {}, msgs: [
      { de: "yo", t: "Hola, ¿tienen CR-V disponible para el viernes? Lo necesito en el aeropuerto de Santiago.", at: t - 90000 },
      { de: "bot", t: "Hola, soy el asistente de IA de Lovera Rent Car. Sí, tenemos CR-V disponibles. La 2026 XLE Blanca está en US$90 por día (precio de ejemplo). La entrega en el aeropuerto Cibao (STI) la coordinamos por aquí.", at: t - 60000 },
      { de: "bot", t: "¿Quieres que te tome los datos para la reserva? Solo escribe \"reservar\".", at: t - 59000 }
    ] };
  }
  if (!state || !state.msgs) state = seedState();
  function save() { LR.write(SK, state); syncCRM(); }

  function syncCRM() {
    try {
      var convs = LR.getConvs(), c = convs.filter(function (x) { return x.id === "web-demo"; })[0];
      var msgs = state.msgs.map(function (m) { return { de: m.de === "yo" ? "cliente" : "ia", t: m.t, at: new Date(m.at).toISOString() }; });
      var lastC = state.msgs.filter(function (m) { return m.de === "yo"; }).pop();
      if (!c) { c = { id: "web-demo", nombre: "Visitante de la web (demo)", tel: "Sin número aún", estado: "ia", vehiculo: state.data.veh ? state.data.veh.name : "", lugar: state.data.lugar || "", msgs: [], lastClient: new Date().toISOString() }; convs.unshift(c); }
      var humanos = c.msgs.filter(function (m) { return m.de === "humano"; });
      c.msgs = msgs.concat(humanos).sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
      if (lastC) c.lastClient = new Date(lastC.at).toISOString();
      if (state.data.veh) c.vehiculo = state.data.veh.name;
      if (state.data.nombre) c.nombre = state.data.nombre + " (web)";
      if (state.data.wa) c.tel = state.data.wa;
      LR.saveConvs(convs);
    } catch (e) {}
  }

  function hora(t) { var d = new Date(t); return d.toLocaleTimeString("es-DO", { hour: "numeric", minute: "2-digit" }); }
  function render() {
    box.innerHTML = state.msgs.map(function (m) { return '<div class="msg ' + (m.de === "yo" ? "yo" : "bot") + '">' + esc(m.t) + '<span class="hora">' + hora(m.at) + "</span></div>"; }).join("");
    box.scrollTop = box.scrollHeight;
    var opts = state.step ? [] : ["Ver precios", "Disponibilidad", "Entrega en aeropuerto", "Reservar"];
    chips.innerHTML = opts.map(function (o) { return '<button type="button">' + esc(o) + "</button>"; }).join("");
    chips.hidden = !opts.length;
  }

  function add(de, t) { state.msgs.push({ de: de, t: t, at: Date.now() }); }
  function botSay(text) {
    var typing = document.createElement("div"); typing.className = "escribe"; typing.setAttribute("aria-label", "El asistente está escribiendo"); typing.innerHTML = "<i></i><i></i><i></i>";
    box.appendChild(typing); box.scrollTop = box.scrollHeight;
    setTimeout(function () { typing.remove(); add("bot", text); save(); render(); }, reduce ? 150 : 650);
  }

  /* detección de vehículo */
  var SYN = { rojo: "roja", blanco: "blanca", "cr-v": "crv", "br-v": "brv", jeep: "wrangler", toyota: "highlander", touring: "sport" };
  function toks(s) { return norm(s).replace(/cr-v/g, "crv").replace(/br-v/g, "brv").split(/[^a-z0-9]+/).filter(Boolean).map(function (w) { return SYN[w] || w; }); }
  var STOP = { honda: 1, de: 1, la: 1, el: 1, un: 1, una: 1, en: 1, para: 1, del: 1, que: 1, y: 1, a: 1, me: 1, 2026: 0 };
  function findVeh(text) {
    var ut = toks(text).filter(function (w) { return !STOP[w]; }), fleet = LR.getFleet(), best = 0, out = [];
    fleet.forEach(function (v) {
      var vt = toks(v.name), s = 0;
      ut.forEach(function (w) { if (vt.indexOf(w) >= 0) s++; });
      if (s > best) { best = s; out = [v]; } else if (s === best && s > 0) out.push(v);
    });
    return best > 0 ? out : [];
  }
  function list(vs) { return vs.map(function (v) { return "• " + v.name + ": " + LR.money(v.price) + "/día" + (v.avail ? "" : " (no disponible)"); }).join("\n"); }

  var rules = {
    saludo: function () { return "Hola, soy el asistente de IA de Lovera Rent Car. Puedo darte precios y disponibilidad, contarte de la entrega en aeropuertos o tomarte los datos de una reserva. ¿Qué necesitas?"; },
    precio: function (t) {
      var vs = findVeh(t);
      if (vs.length && vs.length <= 4) return "Estos son los precios de ejemplo por día:\n" + list(vs) + "\nEl precio real te lo confirma el equipo. ¿Quieres reservar?";
      var f = LR.getFleet(), ps = f.map(function (v) { return v.price; });
      return "Los precios de ejemplo van desde " + LR.money(Math.min.apply(null, ps)) + " hasta " + LR.money(Math.max.apply(null, ps)) + " por día. Dime el modelo (CR-V, BR-V, Highlander o Wrangler) y te doy el exacto.";
    },
    disp: function (t) {
      var vs = findVeh(t);
      if (vs.length && vs.length <= 4) { return vs.map(function (v) { return v.name + (v.avail ? ": disponible." : ": no disponible por ahora."); }).join("\n") + "\nPara fechas exactas, dime desde y hasta qué día lo necesitas."; }
      var f = LR.getFleet().filter(function (v) { return v.avail; });
      return "Ahora mismo hay " + f.length + " vehículos disponibles. Dime el modelo y las fechas y te confirmo.";
    },
    aero: function () { return "Entregamos en cualquier aeropuerto del país: AILA Santo Domingo (SDQ), Cibao Santiago (STI), Punta Cana (PUJ), Puerto Plata (POP), La Romana (LRM) y Samaná El Catey (AZS). También donde tú elijas. ¿En cuál te lo dejamos?"; },
    horario: function () { return "Atendemos 24/7, también de madrugada y en feriados."; },
    req: function () { return "Eso te lo confirma el equipo por WhatsApp según tu caso, para darte la información correcta. ¿Te tomo tus datos para que te escriban?"; },
    humano: function () { return "Claro. En esta demo, una persona del equipo podría tomar la conversación desde el CRM y seguir contigo por aquí. Mientras tanto, puedo tomarte los datos de la reserva."; },
    gracias: function () { return "A ti. Si necesitas algo más, aquí estoy."; },
    otro: function () { return "Te puedo ayudar con precios, disponibilidad, entrega en aeropuertos y reservas. Prueba con \"precio del Wrangler\" o escribe \"reservar\"."; }
  };

  /* flujo de reserva guiado */
  var FLOW = ["veh", "fechas", "lugar", "nombre", "wa"];
  function ask(step) {
    return { veh: "Perfecto. ¿Qué vehículo quieres? Por ejemplo: CR-V 2026 EXL, BR-V, Highlander o Wrangler.",
      fechas: "¿Para qué fechas? Por ejemplo: del 20 al 27 de diciembre.",
      lugar: "¿Dónde te lo entregamos? Puede ser un aeropuerto o una dirección.",
      nombre: "¿A nombre de quién hacemos la reserva?",
      wa: "Último dato: tu número de WhatsApp para confirmarte." }[step];
  }
  function flow(text) {
    var d = state.data, s = state.step;
    if (s === "veh") { var vs = findVeh(text); if (!vs.length) return ask("veh") + "\nNo ubiqué ese modelo."; if (vs.length > 1) return "Tengo varias opciones:\n" + list(vs.slice(0, 5)) + "\n¿Cuál prefieres?"; if (!vs[0].avail) return vs[0].name + " no está disponible ahora. ¿Quieres otro?"; d.veh = { id: vs[0].id, name: vs[0].name, price: vs[0].price }; state.step = "fechas"; return d.veh.name + ", precio de ejemplo " + LR.money(d.veh.price) + " por día. " + ask("fechas"); }
    if (s === "fechas") { d.fechas = text.trim(); state.step = "lugar"; return ask("lugar"); }
    if (s === "lugar") { d.lugar = text.trim(); state.step = "nombre"; return ask("nombre"); }
    if (s === "nombre") { d.nombre = text.trim(); state.step = "wa"; return ask("wa"); }
    if (s === "wa") {
      var digits = text.replace(/\D/g, "");
      if (digits.length < 10) return "Ese número parece incompleto. Escríbelo con código de área, por ejemplo 809 555 0100.";
      d.wa = text.trim(); state.step = null;
      var r = LR.addReserva({ vehId: d.veh.id, vehName: d.veh.name, price: d.veh.price, fechasTxt: d.fechas, entrega: d.lugar, devolucion: "Por confirmar", nombre: d.nombre, whatsapp: d.wa, correo: "", origen: "Asistente IA", desde: "", hasta: "", dias: 0, total: 0 });
      state.data = { veh: d.veh, lugar: d.lugar, nombre: d.nombre, wa: d.wa };
      return "Listo, " + d.nombre + ". Quedó tu reserva de ejemplo " + r.num + ":\n" + d.veh.name + "\nFechas: " + d.fechas + "\nEntrega: " + d.lugar + "\nTe confirmamos por WhatsApp al " + d.wa + ". Precio de ejemplo, el total real lo confirma el equipo.";
    }
  }
  function respond(text) {
    var n = norm(text);
    if (state.step) { if (/cancel|salir|nada/.test(n)) { state.step = null; return "Sin problema, cancelé la reserva. ¿En qué más te ayudo?"; } return flow(text); }
    if (/humano|persona|asesor|fredy|agente/.test(n)) return rules.humano();
    if (/reserv|alquil|rentar|rento|quiero/.test(n)) { state.step = "veh"; var vs = findVeh(text); if (vs.length === 1 && vs[0].avail) { state.data.veh = { id: vs[0].id, name: vs[0].name, price: vs[0].price }; state.step = "fechas"; return vs[0].name + ", precio de ejemplo " + LR.money(vs[0].price) + " por día. " + ask("fechas"); } return ask("veh"); }
    if (/precio|cuanto|costo|tarifa|cuesta|valor/.test(n)) return rules.precio(text);
    if (/disponib|tienen|hay /.test(n)) return rules.disp(text);
    if (/aeropuert|entreg|recog|sdq|sti|puj|punta cana|puerto plata|romana|samana|catey/.test(n)) return rules.aero();
    if (/24|horario|hora|abiert|atienden/.test(n)) return rules.horario();
    if (/requisit|document|licencia|deposito|seguro|edad|politica/.test(n)) return rules.req();
    if (/gracias|ok|listo|perfecto/.test(n)) return rules.gracias();
    if (/hola|buen|saludos/.test(n)) return rules.saludo();
    if (findVeh(text).length) return rules.precio(text);
    return rules.otro();
  }
  function userSay(text) {
    text = text.trim(); if (!text) return;
    add("yo", text); var out = respond(text); save(); render();
    botSay(out);
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; userSay(v); input.focus(); });
  chips.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) userSay(b.textContent); });

  function open(o) {
    panel.classList.toggle("is-open", o); fab.setAttribute("aria-expanded", o); document.body.classList.toggle("chat-open", o);
    if (o) {
      render();
      if (state.msgs.length <= 3) box.scrollTop = 0;
      if (!coarse) setTimeout(function () { input.focus({ preventScroll: true }); }, 220);
      syncCRM();
    } else fab.focus();
  }
  fab.addEventListener("click", function () { open(!panel.classList.contains("is-open")); });
  document.getElementById("chat-x").addEventListener("click", function () { open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("is-open")) open(false); });
  document.getElementById("chat-reset").addEventListener("click", function () {
    state = seedState(); try { var c = LR.getConvs().filter(function (x) { return x.id !== "web-demo"; }); LR.saveConvs(c); } catch (e) {}
    save(); render();
  });
  document.addEventListener("click", function (e) { var a = e.target.closest("[data-open-chat]"); if (a) { e.preventDefault(); open(true); } });
  /* el botón flotante queda siempre visible (también en móvil); solo se oculta con el chat abierto (CSS) */
  if (/[?&]chat=1/.test(location.search)) open(true);
  render();
})();

/* Panel del dueño: edita la flota en localStorage. */
(function () {
  "use strict";
  var esc = LR.esc, list = document.getElementById("a-lista"), fleet = LR.getFleet();

  function persist(msg) { if (LR.saveFleet(fleet)) LR.toast(msg || "Guardado en este navegador"); else LR.toast("No se pudo guardar: el navegador se quedó sin espacio. Prueba con una foto más pequeña."); }
  function row(v) {
    var id = esc(v.id);
    return '<article class="adm-fila" data-id="' + id + '"><div><div class="adm-foto">' + (v.img ? '<img src="' + esc(LR.imgSrc(v.img)) + '" alt="Foto de ' + esc(v.name) + '">' : '<img class="mono" src="../logo/monograma.svg" alt="Sin foto">') + '</div>' +
      '<label class="btn btn-sec btn-sm btn-block" style="margin-top:var(--s-3);cursor:pointer" for="foto-' + id + '">Cambiar foto</label><input class="sr-only" type="file" accept="image/*" id="foto-' + id + '" data-f="foto"></div>' +
      '<div class="adm-campos"><div class="field nom"><label for="n-' + id + '">Nombre</label><input class="input" id="n-' + id + '" data-f="name" value="' + esc(v.name) + '"></div>' +
      '<div class="field"><label for="y-' + id + '">Año</label><input class="input" id="y-' + id + '" data-f="year" type="number" min="1990" max="2030" value="' + esc(v.year) + '"></div>' +
      '<div class="field"><label for="p-' + id + '">Pasajeros</label><input class="input" id="p-' + id + '" data-f="pax" type="number" min="1" max="15" value="' + esc(v.pax) + '"></div>' +
      '<div class="field"><label for="c-' + id + '">Precio de ejemplo (US$/día)</label><input class="input" id="c-' + id + '" data-f="price" type="number" min="0" step="1" value="' + esc(v.price) + '"></div>' +
      '<div class="field full"><span class="lbl">Disponibilidad</span><label class="switch"><input type="checkbox" data-f="avail"' + (v.avail ? " checked" : "") + '><span class="tr" aria-hidden="true"></span><span>' + (v.avail ? "Disponible" : "No disponible") + '</span></label></div></div>' +
      '<div class="adm-acc"><button type="button" class="btn btn-peligro btn-sm" data-del="' + id + '">Eliminar</button></div></article>';
  }
  function render() { list.innerHTML = fleet.length ? fleet.map(row).join("") : '<p class="vacio">No hay vehículos. Agrega el primero.</p>'; }

  function resize(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var im = new Image();
      im.onload = function () {
        var max = 900, k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", 0.82));
      };
      im.onerror = function () { LR.toast("No se pudo leer esa imagen."); };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  }

  list.addEventListener("change", function (e) {
    var t = e.target, f = t.getAttribute("data-f"); if (!f) return;
    var rowEl = t.closest("[data-id]"), v = fleet.filter(function (x) { return x.id === rowEl.getAttribute("data-id"); })[0];
    if (f === "foto") { if (!t.files[0]) return; resize(t.files[0], function (url) { v.img = url; v.real = false; persist("Foto actualizada"); render(); }); return; }
    if (f === "avail") { v.avail = t.checked; t.parentNode.querySelector("span:last-child").textContent = v.avail ? "Disponible" : "No disponible"; }
    else if (f === "name") { v.name = t.value.trim() || v.name; t.value = v.name; }
    else { var n = Number(t.value); v[f] = isFinite(n) && n >= 0 ? n : v[f]; t.value = v[f]; }
    persist();
  });
  list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-del]"); if (!b) return;
    var v = fleet.filter(function (x) { return x.id === b.getAttribute("data-del"); })[0];
    if (!confirm("¿Eliminar " + v.name + " de la flota?")) return;
    fleet = fleet.filter(function (x) { return x !== v; }); persist("Vehículo eliminado"); render();
  });
  document.getElementById("a-nuevo").addEventListener("click", function () {
    var v = { id: "nuevo-" + Date.now().toString(36), name: "Vehículo nuevo", brand: "Otro", year: new Date().getFullYear(), pax: 5, trans: "Automática", price: 70, avail: true, img: "", real: false, tag: "" };
    fleet.unshift(v); persist("Vehículo agregado"); render();
    var inp = document.getElementById("n-" + v.id); if (inp) { inp.focus(); inp.select(); }
  });
  document.getElementById("a-reset").addEventListener("click", function () {
    if (!confirm("¿Restablecer la demo? Se borran los cambios, reservas y conversaciones creadas en este navegador.")) return;
    LR.resetDemo(); fleet = LR.getFleet(); render(); LR.toast("Demo restablecida");
  });
  render();
})();

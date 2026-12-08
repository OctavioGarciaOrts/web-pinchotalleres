// Pincho Talleres tiene tres versiones del logotipo: coches, camiones y motos.
// - Las imágenes con data-alterna="a|b|c" cambian solas cada pocos segundos con un giro de moneda, y dentro
//   de su bloque (data-tipo-grupo) se resalta la palabra que toca (data-tipo-marca="0", "1" o "2").
// - Los botones de [data-tipos] fijan una versión (pulsándolo otra vez se suelta y vuelve a cambiar sola):
//   cambian también el logotipo de la cabecera (data-tipo-img) y los textos con data-tipo-texto="coches|camiones|motos".
// Quien tenga pedido «reducir movimiento» no ve cambios solos; los botones sí funcionan.
(function () {
  'use strict';
  var quieto = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var CADA = 4000;
  var cada = function (lista, fn) { Array.prototype.forEach.call(lista, fn); };

  function grupoDe(el) { return (el.closest && el.closest('[data-tipo-grupo]')) || document; }
  function marcar(grupo, i) {
    cada(grupo.querySelectorAll('[data-tipo-marca]'), function (m) { m.classList.toggle('activo', +m.getAttribute('data-tipo-marca') === i); });
    cada(grupo.querySelectorAll('[data-tipos] [data-tipo]'), function (b) { b.classList.toggle('activo', +b.getAttribute('data-tipo') === i); });
  }

  // Las imágenes se piden y se descodifican antes, para que el cambio a mitad del giro sea limpio
  var pedidas = {};
  function precargar(src) {
    if (!src || pedidas[src]) return;
    var im = new Image();
    im.src = src;
    pedidas[src] = im;
    if (im.decode) im.decode()['catch'](function () {});
  }

  // Gira la imagen como una moneda y cambia el dibujo cuando está de canto
  function voltear(img, src, alt, listo) {
    var fin = function () { if (listo) listo(); };
    if (quieto || !img.animate) { img.src = src; if (alt) img.alt = alt; fin(); return; }
    var caja = img.closest ? img.closest('[data-logo]') : null;
    if (caja) caja.classList.add('volteando');
    var P = 'perspective(600px) ';
    var a = img.animate([{ transform: P + 'rotateY(0deg)' }, { transform: P + 'rotateY(90deg)' }],
      { duration: 240, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    a.onfinish = function () {
      img.src = src;
      if (alt) img.alt = alt;
      var b = img.animate([
        { transform: P + 'rotateY(-90deg)' },
        { transform: P + 'rotateY(14deg)', offset: .7 },
        { transform: P + 'rotateY(0deg)' }
      ], { duration: 460, easing: 'cubic-bezier(.2,.6,.35,1)' });
      a.cancel();
      b.onfinish = b.oncancel = function () { if (caja) caja.classList.remove('volteando'); fin(); };
    };
  }

  var items = Array.prototype.map.call(document.querySelectorAll('img[data-alterna]'), function (img) {
    return {
      img: img, grupo: grupoDe(img), i: 0, fijo: -1, visible: true, ocupado: false, pendiente: -1,
      srcs: img.getAttribute('data-alterna').split('|'),
      alts: (img.getAttribute('data-alterna-alt') || '').split('|')
    };
  });
  items.forEach(function (it) { marcar(it.grupo, 0); });

  function ir(it, i) {
    if (it.ocupado) { it.pendiente = i; return; }
    if (i === it.i) return;
    it.ocupado = true;
    it.i = i;
    marcar(it.grupo, i);
    voltear(it.img, it.srcs[i], it.alts[i], function () {
      it.ocupado = false;
      var p = it.pendiente;
      it.pendiente = -1;
      if (p >= 0) ir(it, p);
    });
  }

  // Los textos y el logotipo de la cabecera, para el tipo de taller elegido
  function adaptar(i) {
    cada(document.querySelectorAll('[data-tipo-texto]'), function (el) {
      var v = el.getAttribute('data-tipo-texto').split('|');
      if (v[i] != null && el.textContent !== v[i]) el.textContent = v[i];
    });
    cada(document.querySelectorAll('img[data-tipo-img]'), function (img) {
      var v = img.getAttribute('data-tipo-img').split('|');
      if (v[i] && img.getAttribute('src') !== v[i]) voltear(img, v[i]);
    });
  }

  cada(document.querySelectorAll('[data-tipos]'), function (caja) {
    var grupo = grupoDe(caja), it = items.filter(function (x) { return x.grupo === grupo; })[0];
    var botones = caja.querySelectorAll('[data-tipo]');
    cada(botones, function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-tipo'), soltar = b.getAttribute('aria-pressed') === 'true';
        cada(botones, function (x) { x.setAttribute('aria-pressed', String(!soltar && x === b)); });
        if (soltar) { if (it) it.fijo = -1; return; }
        if (it) { it.fijo = i; ir(it, i); } else marcar(grupo, i);
        adaptar(i);
      });
    });
  });

  window.addEventListener('load', function () {
    items.forEach(function (it) { it.srcs.forEach(precargar); });
    cada(document.querySelectorAll('img[data-tipo-img]'), function (img) { img.getAttribute('data-tipo-img').split('|').forEach(precargar); });
  });

  if (quieto || !items.length) return;

  // Solo cambian las que se ven
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { items.forEach(function (it) { if (it.img === e.target) it.visible = e.isIntersecting; }); });
    });
    items.forEach(function (it) { obs.observe(it.img); });
  }

  setInterval(function () {
    if (document.hidden) return;
    items.forEach(function (it, n) {
      if (it.fijo >= 0 || !it.visible) return;
      var caja = it.img.closest ? it.img.closest('[data-logo]') : null;
      if (caja && caja.classList.contains('en-efecto')) return;
      setTimeout(function () { if (it.fijo < 0) ir(it, (it.i + 1) % it.srcs.length); }, n * 900);
    });
  }, CADA);
})();

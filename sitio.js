(function () {
  // Menú móvil
  var b = document.querySelector('.boton-menu');
  var m = document.getElementById('menu');
  if (b && m) {
    b.addEventListener('click', function () {
      var abierto = m.classList.toggle('abierto');
      b.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
  }

  // Desplegables: uno abierto a la vez, se abren al pasar el mouse en computadora y se cierran al hacer clic fuera.
  var desplegables = Array.prototype.slice.call(document.querySelectorAll('.desplegable'));
  var escritorio = window.matchMedia('(min-width: 1021px) and (hover: hover)');
  desplegables.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) desplegables.forEach(function (o) { if (o !== d) o.open = false; });
    });
    var t;
    d.addEventListener('mouseenter', function () { if (escritorio.matches) { clearTimeout(t); d.open = true; } });
    d.addEventListener('mouseleave', function () { if (escritorio.matches) t = setTimeout(function () { d.open = false; }, 180); });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.desplegable')) desplegables.forEach(function (d) { d.open = false; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') desplegables.forEach(function (d) { d.open = false; });
  });

  // Filtros del catálogo y del blog
  var filtros = document.querySelectorAll('.filtro');
  Array.prototype.forEach.call(filtros, function (f) {
    f.addEventListener('click', function () {
      var v = f.dataset.filtro;
      Array.prototype.forEach.call(filtros, function (x) { x.classList.toggle('activo', x === f); });
      var grupo = f.closest('section');
      Array.prototype.forEach.call(grupo.querySelectorAll('[data-tipo],[data-categoria]'), function (el) {
        var k = el.dataset.tipo || el.dataset.categoria;
        el.hidden = !(v === 'todos' || k === v);
      });
    });
  });

  // Cotizador: arma el mensaje y abre WhatsApp. No guarda nada.
  var f = document.getElementById('cotizador');
  var datos = document.getElementById('lineas-datos');
  if (f && datos) {
    var lineas = JSON.parse(datos.textContent);
    var tipo = f.elements.tipo, tam = f.elements.tamano;
    var llenar = function () {
      var l = lineas.find(function (x) { return x.c === tipo.value; });
      tam.innerHTML = l.t.map(function (t) { return '<option value="' + t + '">' + t + ' L</option>'; }).join('');
    };
    var q = new URLSearchParams(location.search);
    if (q.get('tipo')) tipo.value = q.get('tipo');
    llenar();
    if (q.get('tamano')) tam.value = q.get('tamano');
    tipo.addEventListener('change', llenar);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var l = lineas.find(function (x) { return x.c === tipo.value; });
      var cant = Math.max(1, parseInt(f.elements.cantidad.value, 10) || 1);
      var txt = 'Hola, quiero cotizar kits de derrame Triaxuss.\n' +
        '• Tipo: ' + l.n + '\n• Tamaño: ' + tam.value + ' L\n• Cantidad: ' + cant;
      if (f.elements.empresa.value.trim()) txt += '\n• Empresa: ' + f.elements.empresa.value.trim();
      if (f.elements.ciudad.value.trim()) txt += '\n• Ciudad: ' + f.elements.ciudad.value.trim();
      if (f.elements.liquido.value.trim()) txt += '\n• Líquido: ' + f.elements.liquido.value.trim();
      window.open('https://wa.me/' + f.dataset.wa + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
      if (window.gtag) gtag('event', 'generate_lead', { method: 'whatsapp_cotizador' });
    });
  }

  // Solicitud de distribuidor: WhatsApp de la marca si existe; si no, correo a info@.
  var fd = document.getElementById('form-distribuidor');
  if (fd) {
    fd.addEventListener('submit', function (e) {
      e.preventDefault();
      var el = fd.elements, err = fd.querySelector('.error');
      var falta = ['nombre', 'empresa', 'zona', 'telefono'].some(function (k) { return !el[k].value.trim(); });
      err.hidden = !falta;
      if (falta) return;
      var lineasTxt = [
        'Solicitud para ser distribuidor Triaxuss',
        '• Nombre: ' + el.nombre.value.trim(),
        '• Empresa: ' + el.empresa.value.trim(),
        '• Tipo de negocio: ' + el.tipo.value,
        '• Zona: ' + el.zona.value.trim(),
        '• WhatsApp: ' + el.telefono.value.trim()
      ];
      if (el.correo.value.trim()) lineasTxt.push('• Correo: ' + el.correo.value.trim());
      if (el.clientes.value.trim()) lineasTxt.push('• Clientes: ' + el.clientes.value.trim());
      var txt = lineasTxt.join('\n');
      if (fd.dataset.wa) window.open('https://wa.me/' + fd.dataset.wa + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
      else location.href = 'mailto:' + fd.dataset.correo + '?subject=' + encodeURIComponent('Quiero ser distribuidor Triaxuss: ' + el.empresa.value.trim()) + '&body=' + encodeURIComponent(txt);
      if (window.gtag) gtag('event', 'generate_lead', { method: 'solicitud_distribuidor' });
    });
  }

  // Selector de kits: 3 preguntas → versión recomendada.
  Array.prototype.forEach.call(document.querySelectorAll('.selector'), function (sec) {
    var form = sec.querySelector('.selector-form'), out = sec.querySelector('.selector-resultado');
    var datos = JSON.parse(sec.querySelector('#selector-datos').textContent);
    var pasos = form.querySelectorAll('fieldset');
    var valor = function (n) { var r = form.querySelector('input[name=' + n + ']:checked'); return r ? r.value : null; };
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    form.addEventListener('change', function (e) {
      var paso = Number(e.target.closest('fieldset').dataset.paso);
      if (pasos[paso]) { pasos[paso].disabled = false; pasos[paso].classList.add('activo'); }
      var tipo = valor('liquido'), rec = valor('recipiente'), lugar = valor('lugar');
      if (!(tipo && rec && lugar)) return;
      var notas = [], litros;
      if (lugar === 'movil') {
        litros = tipo === 'hidrocarburos' ? 20 : 120;
        if (tipo !== 'hidrocarburos') notas.push('La versión más compacta de este tipo es la de 120 L.');
      } else {
        litros = { '5': tipo === 'hidrocarburos' ? 20 : 120, '30': 120, '50': 200, '55': 240 }[rec];
        if (rec === '5' && tipo !== 'hidrocarburos') notas.push('La versión más pequeña de este tipo es la de 120 L.');
      }
      if (rec === '55') notas.push('Si hay varios tambores o tanques juntos, considera más de un kit.');
      if (tipo === 'quimicos') notas.push('Revisa la hoja de seguridad (SDS) del químico o escríbenos su nombre para confirmar.');
      var v = datos.v.filter(function (x) { return x.t === tipo && x.l === litros; })[0];
      var msg = 'Hola, el selector de la web me recomendó el ' + v.n + '. Quiero cotizarlo. Cantidad: ___.';
      out.innerHTML = '<img src="' + v.i + '" width="150" height="150" alt="">' +
        '<div><p class="antetitulo">Tu kit recomendado</p><h3>' + esc(v.n) + '</h3><p class="selector-gal">' + v.l + ' litros · ' + v.g + ' galones US</p>' +
        (notas.length ? '<ul>' + notas.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
        '<div class="acciones"><a class="btn btn-wa" target="_blank" rel="noopener" data-evento="whatsapp" href="https://wa.me/' + datos.wa + '?text=' + encodeURIComponent(msg) + '">Cotizar este kit</a>' +
        '<a class="btn btn-claro" href="' + v.r + '">Ver el kit</a><button type="button" class="btn btn-texto">Empezar de nuevo</button></div></div>';
      out.hidden = false;
      out.querySelector('.btn-texto').addEventListener('click', function () {
        form.reset(); out.hidden = true;
        for (var i = 1; i < pasos.length; i++) { pasos[i].disabled = true; pasos[i].classList.remove('activo'); }
        pasos[0].querySelector('input').focus();
      });
      if (window.gtag) gtag('event', 'selector_resultado', { kit: v.c });
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  });

  if (window.gtag) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-evento]');
      if (a) gtag('event', a.dataset.evento === 'llamada' ? 'click_llamada' : a.dataset.evento === 'correo' ? 'click_correo' : 'click_whatsapp', { pagina: location.pathname });
    });
  }
})();

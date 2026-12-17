// Disuadir el guardado casual de fotos sin bloquear el texto ni la navegación.
const selectorFotosUZ = ".gallery img, .card img, .hero-image img";
for (const foto of document.querySelectorAll(selectorFotosUZ)) foto.draggable = false;
for (const tipo of ["contextmenu", "dragstart", "selectstart"]) {
  document.addEventListener(tipo, evento => {
    if (evento.target instanceof Element && evento.target.closest(selectorFotosUZ)) {
      evento.preventDefault();
    }
  }, true);
}


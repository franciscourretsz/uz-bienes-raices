const datosFotos = document.querySelector('#property-photos');
const galeriaInicial = document.querySelector('#property-gallery');
if (datosFotos && galeriaInicial) {
  const fotos = JSON.parse(datosFotos.textContent);
  galeriaInicial.replaceWith(galeriaPropiedad(fotos));
}

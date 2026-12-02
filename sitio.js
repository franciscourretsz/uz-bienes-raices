const catalogo = window.catalogoUZ.filter(propiedad => propiedad.activa);
const filtros = {
  operacion: document.querySelector("#operation"),
  tipo: document.querySelector("#type"),
  barrio: document.querySelector("#area")
};
const tarjetas = document.querySelector("#cards");
const contador = document.querySelector("#count");
const ficha = document.querySelector("#detail");
const contenido = document.querySelector("#detail-content");
let enlaceActivo;

function elemento(etiqueta, texto, clase) {
  const nodo = document.createElement(etiqueta);
  if (texto) nodo.textContent = texto;
  if (clase) nodo.className = clase;
  return nodo;
}

function whatsapp(mensaje) {
  return "https://wa.me/5493516133282?text=" + encodeURIComponent(mensaje);
}

function imagen(foto) {
  const img = elemento("img");
  img.src = foto.src;
  img.alt = foto.alt;
  img.loading = "lazy";
  img.draggable = false;
  return img;
}

function galeriaPropiedad(fotos) {
  const galeria = elemento("section", "", "gallery photo-carousel");
  galeria.setAttribute("aria-label", "Fotos de la propiedad");
  galeria.setAttribute("aria-roledescription", "carrusel");
  if (!fotos.length) {
    galeria.append(elemento("p", "Consultanos por las fotos de esta propiedad."));
    return galeria;
  }
  let indice = 0;
  const visor = elemento("div", "", "photo-viewport");
  const foto = imagen(fotos[0]);
  foto.loading = "eager";
  visor.append(foto);
  galeria.append(visor);
  const controles = elemento("div", "", "photo-controls");
  const anterior = elemento("button", "Anterior", "button outline");
  const siguiente = elemento("button", "Siguiente", "button outline");
  for (const boton of [anterior, siguiente]) boton.type = "button";
  anterior.setAttribute("aria-label", "Ver foto anterior");
  siguiente.setAttribute("aria-label", "Ver foto siguiente");
  const estado = elemento("span", "", "photo-count");
  estado.setAttribute("role", "status");
  estado.setAttribute("aria-live", "polite");
  estado.setAttribute("aria-atomic", "true");
  function mostrar(nuevoIndice) {
    indice = (nuevoIndice + fotos.length) % fotos.length;
    foto.src = fotos[indice].src;
    foto.alt = fotos[indice].alt;
    estado.textContent = (indice + 1) + " / " + fotos.length;
  }
  mostrar(0);
  if (fotos.length === 1) {
    controles.append(estado);
    galeria.append(controles);
    return galeria;
  }
  controles.append(anterior, estado, siguiente);
  galeria.append(controles);
  anterior.addEventListener("click", () => mostrar(indice - 1));
  siguiente.addEventListener("click", () => mostrar(indice + 1));
  galeria.tabIndex = 0;
  galeria.addEventListener("keydown", evento => {
    if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    if (evento.key === "ArrowLeft") mostrar(indice - 1);
    else if (evento.key === "ArrowRight") mostrar(indice + 1);
    else if (evento.key === "Home") mostrar(0);
    else if (evento.key === "End") mostrar(fotos.length - 1);
    else return;
    evento.preventDefault();
  });
  let inicio = null;
  visor.addEventListener("pointerdown", evento => {
    if (!evento.isPrimary || evento.button !== 0) return;
    inicio = { x: evento.clientX, y: evento.clientY, id: evento.pointerId };
    visor.setPointerCapture(evento.pointerId);
  });
  visor.addEventListener("pointerup", evento => {
    if (!inicio || inicio.id !== evento.pointerId) return;
    const dx = evento.clientX - inicio.x;
    const dy = evento.clientY - inicio.y;
    inicio = null;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      mostrar(indice + (dx < 0 ? 1 : -1));
    }
  });
  visor.addEventListener("pointercancel", () => { inicio = null; });
  visor.addEventListener("lostpointercapture", () => { inicio = null; });
  return galeria;
}

function abrirFicha(propiedad, enlace) {
  enlaceActivo = enlace;
  const etiqueta = elemento("p", propiedad.operacion + (propiedad.ejemplo ? " · Ficha de muestra" : ""), "label");
  const titulo = elemento("h2", propiedad.titulo);
  titulo.id = "detail-title";
  const galeria = galeriaPropiedad(propiedad.fotos);
  const detalles = elemento("ul", "", "facts");
  detalles.append(...propiedad.detalles.map(dato => elemento("li", dato)));
  const consulta = elemento("a", propiedad.textoConsulta || (propiedad.ejemplo ? "Consultar por propiedades similares" : "Consultar por WhatsApp"), "button");
  const mensaje = propiedad.ejemplo
    ? "Hola, busco una propiedad similar a la ficha de muestra «" + propiedad.titulo + "» en " + propiedad.barrio + "."
    : "Hola, vi " + propiedad.titulo + " en " + propiedad.barrio + " en la web de UZ. Quisiera hacer una consulta.";
  consulta.href = whatsapp(propiedad.mensajeConsulta || mensaje);
  contenido.replaceChildren(etiqueta, titulo, elemento("p", propiedad.ubicacion || propiedad.barrio + " · Córdoba Capital"), consulta.cloneNode(true), galeria,
    elemento("p", propiedad.precio, "price"), elemento("p", propiedad.descripcion), detalles, consulta);
  if (!ficha.open) ficha.showModal();
}

function tarjeta(propiedad) {
  const article = elemento("article", "", "card");
  const cuerpo = elemento("div", "", "card-body");
  const enlace = elemento("a", "Ver propiedad");
  enlace.href = "#ficha-" + propiedad.id;
  enlace.setAttribute("aria-label", "Ver propiedad de " + propiedad.titulo);
  enlace.addEventListener("click", evento => {
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    evento.preventDefault();
    if (location.hash !== enlace.hash) history.pushState(null, "", enlace.hash);
    abrirFicha(propiedad, enlace);
  });
  cuerpo.append(
    elemento("p", propiedad.operacion + (propiedad.ejemplo ? " · Ejemplo" : ""), "label"),
    elemento("h3", propiedad.titulo),
    elemento("p", propiedad.tipo + " · " + propiedad.barrio),
    elemento("p", propiedad.precio, "price"),
    enlace
  );
  if (propiedad.fotos.length) article.append(imagen(propiedad.fotos[0]));
  article.append(cuerpo);
  return article;
}

function mostrarCatalogo() {
  const resultados = catalogo.filter(propiedad =>
    Object.entries(filtros).every(([campo, filtro]) => !filtro.value || filtro.value === propiedad[campo])
  );
  contador.textContent = resultados.length === 1 ? "1 propiedad" : resultados.length + " propiedades";
  tarjetas.replaceChildren(...resultados.map(tarjeta));
  if (!resultados.length) {
    const consulta = elemento("a", "Contanos qué estás buscando");
    consulta.href = whatsapp("Hola, estoy buscando una propiedad en Córdoba.");
    const vacio = elemento("div");
    vacio.append(elemento("p", "Por ahora no tenemos propiedades publicadas con esos filtros."), consulta);
    tarjetas.append(vacio);
  }
}

for (const campo of ["tipo", "barrio"]) {
  const valores = [...new Set(catalogo.map(propiedad => propiedad[campo]))];
  valores.sort((a, b) => a.localeCompare(b, "es"));
  for (const valor of valores) filtros[campo].add(new Option(valor));
}
for (const filtro of Object.values(filtros)) filtro.addEventListener("change", mostrarCatalogo);
document.querySelector("#reset").addEventListener("click", () => {
  for (const filtro of Object.values(filtros)) filtro.value = "";
  mostrarCatalogo();
});
for (const enlace of document.querySelectorAll("[data-operation]")) {
  enlace.addEventListener("click", () => {
    filtros.operacion.value = enlace.dataset.operation;
    filtros.tipo.value = "";
    filtros.barrio.value = "";
    mostrarCatalogo();
  });
}
for (const enlace of document.querySelectorAll("[data-message]")) {
  enlace.href = whatsapp(enlace.dataset.message);
}

function sincronizarFicha() {
  const propiedad = catalogo.find(item => "#ficha-" + item.id === location.hash);
  if (propiedad) abrirFicha(propiedad, tarjetas.querySelector('a[href="' + location.hash + '"]'));
  else if (ficha.open) ficha.close();
}

ficha.addEventListener("close", () => {
  if (location.hash.startsWith("#ficha-")) history.replaceState(null, "", "#propiedades");
  if (enlaceActivo) enlaceActivo.focus();
});
window.addEventListener("hashchange", sincronizarFicha);
document.querySelector("#listing-note").hidden = !catalogo.some(propiedad => propiedad.ejemplo);
mostrarCatalogo();
sincronizarFicha();

document.addEventListener("click", evento => {
  const enlace = evento.target.closest("a[href]");
  if (!enlace) return;
  const destino = new URL(enlace.href, location.href);
  if ((destino.protocol === "https:" || destino.protocol === "http:")
      && destino.origin !== location.origin) {
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
  }
}, true);

function fueraDeFicha(evento) {
  const limites = ficha.getBoundingClientRect();
  return evento.target === ficha && (
    evento.clientX < limites.left || evento.clientX > limites.right
    || evento.clientY < limites.top || evento.clientY > limites.bottom
  );
}

let inicioEnFondo = false;
ficha.addEventListener("pointerdown", evento => {
  inicioEnFondo = evento.button === 0 && fueraDeFicha(evento);
});
ficha.addEventListener("pointercancel", () => {
  inicioEnFondo = false;
});
ficha.addEventListener("click", evento => {
  if (inicioEnFondo && fueraDeFicha(evento)) ficha.close();
  inicioEnFondo = false;
});

// Disuadir el guardado casual de fotos sin bloquear el texto ni la navegación.
const selectorFotosUZ = ".gallery img, .card img, .hero-image img";
const estiloFotosUZ = document.createElement("style");
estiloFotosUZ.textContent = selectorFotosUZ + " { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; -webkit-user-drag: none; }";
document.head.append(estiloFotosUZ);
for (const foto of document.querySelectorAll(selectorFotosUZ)) foto.draggable = false;
for (const tipo of ["contextmenu", "dragstart", "selectstart"]) {
  document.addEventListener(tipo, evento => {
    if (evento.target instanceof Element && evento.target.closest(selectorFotosUZ)) {
      evento.preventDefault();
    }
  }, true);
}

function elemento(etiqueta, texto, clase) {
  const nodo = document.createElement(etiqueta);
  if (texto) nodo.textContent = texto;
  if (clase) nodo.className = clase;
  return nodo;
}

function imagen(foto) {
  const img = elemento("img");
  img.src = foto.src;
  img.alt = foto.alt;
  img.loading = "lazy";
  img.decoding = "async";
  if (foto.width && foto.height) { img.width = foto.width; img.height = foto.height; }
  if (foto.srcset) { img.srcset = foto.srcset; img.sizes = "(max-width:900px) 100vw, 900px"; }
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
    const actual = fotos[indice];
    foto.srcset = actual.srcset || "";
    if (actual.width && actual.height) { foto.width = actual.width; foto.height = actual.height; }
    foto.src = actual.src;
    foto.alt = actual.alt;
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



const catalogo = window.catalogoUZ.filter(propiedad => propiedad.activa);
const filtros = {
  operacion: document.querySelector("#operation"),
  tipo: document.querySelector("#type"),
  barrio: document.querySelector("#area")
};
const tarjetas = document.querySelector("#cards");
const contador = document.querySelector("#count");

function whatsapp(mensaje) {
  return "https://wa.me/5493516133282?text=" + encodeURIComponent(mensaje);
}

function tarjeta(propiedad) {
  const article = elemento("article", "", "card");
  const cuerpo = elemento("div", "", "card-body");
  const enlace = elemento("a", "Ver propiedad");
  enlace.href = "/propiedades/" + propiedad.id + "/";
  enlace.setAttribute("aria-label", "Ver propiedad de " + propiedad.titulo);
  cuerpo.append(
    elemento("p", propiedad.operacion + (propiedad.ejemplo ? " · Ejemplo" : ""), "label"),
    elemento("h3", propiedad.titulo),
    elemento("p", propiedad.tipo + " · " + propiedad.barrio),
    elemento("p", propiedad.precio, "price"),
    enlace
  );
  if (propiedad.fotos.length) {
    const portada = imagen(propiedad.fotos[0]);
    portada.sizes = "(max-width:480px) 100vw, (max-width:760px) 50vw, 430px";
    article.append(portada);
  }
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
    const consulta = elemento("a", "Recibir opciones por WhatsApp");
    consulta.href = whatsapp("Hola, estoy buscando una propiedad en Córdoba.");
    const vacio = elemento("div");
    vacio.append(elemento("p", "No todas las propiedades que podemos ofrecerte están publicadas acá. También trabajamos con inmobiliarias asociadas. Contanos qué buscás y tu presupuesto: te acercamos opciones por WhatsApp."), consulta);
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

document.querySelector("#listing-note").hidden = !catalogo.some(propiedad => propiedad.ejemplo);
mostrarCatalogo();
// Mantener los enlaces antiguos compartidos con #ficha-.
const antiguaFicha = catalogo.find(p => "#ficha-" + p.id === location.hash);
if (antiguaFicha) location.replace("/propiedades/" + antiguaFicha.id + "/");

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


// ======================================================
// PDF.JS
// ======================================================

import * as pdfjsLib from "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs";

// Worker do PDF.js

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";

// ======================================================
// MARCAS
// ======================================================

const brands = ["SAMSUNG"];

const tree = document.getElementById("tree");

// ======================================================
// PDFs
// ======================================================

let pdfs = [];

let currentPdfIndex = -1;

// ======================================================
// CONTROLE DA PASTA SAMSUNG
// ======================================================

let samsungOpen = false;

// ======================================================
// CONTROLE DO PDF ATUAL
// ======================================================

let currentPdf = null;

let currentPage = 1;

let totalPages = 0;

let zoom = 1;

// ======================================================
// RENDERIZAR ÁRVORE
// ======================================================

function renderTree(items = brands) {
  tree.innerHTML = "";

  items.forEach((name) => {
    // ==================================================
    // PASTA
    // ==================================================

    const row = document.createElement("div");

    row.className = "tree-row";

    row.dataset.name = name.toLowerCase();

    // ÍCONE

    const icon = document.createElement("span");

    icon.className = "folder";

    icon.textContent = samsungOpen ? "▼" : "▶";

    // NOME

    const text = document.createElement("span");

    text.textContent = name;

    row.append(icon, text);

    // ==================================================
    // CLICK NA PASTA
    // ==================================================

    row.onclick = () => {
      document
        .querySelectorAll(".tree-row")
        .forEach((element) => element.classList.remove("selected"));

      row.classList.add("selected");

      if (name === "SAMSUNG") {
        samsungOpen = !samsungOpen;

        renderTree();

        notify(samsungOpen ? "Pasta SAMSUNG aberta" : "Pasta SAMSUNG fechada");
      }
    };

    tree.appendChild(row);

    // ==================================================
    // CONTEÚDO DA PASTA
    // ==================================================

    if (name === "SAMSUNG" && samsungOpen) {
      const folderContent = document.createElement("div");

      folderContent.className = "folder-content";

      // ==================================================
      // ADICIONAR PDF
      // ==================================================

      const addButton = document.createElement("button");

      addButton.className = "add-pdf-button";

      addButton.textContent = "+ Adicionar PDF";

      addButton.onclick = (event) => {
        event.stopPropagation();

        document.getElementById("pdfInput").click();
      };

      folderContent.appendChild(addButton);

      // ==================================================
      // LISTA DE PDFs
      // ==================================================

      pdfs.forEach((pdf, index) => {
        const pdfRow = document.createElement("div");

        pdfRow.className = "pdf-tree-row";

        if (index === currentPdfIndex) {
          pdfRow.classList.add("selected");
        }

        // ÍCONE

        const pdfIcon = document.createElement("span");

        pdfIcon.className = "pdf-icon";

        pdfIcon.textContent = "📄";

        // NOME

        const pdfName = document.createElement("span");

        pdfName.className = "pdf-name";

        pdfName.textContent = pdf.name;

        pdfRow.title = pdf.name;

        pdfRow.append(pdfIcon, pdfName);

        // ==================================================
        // CLICK PDF
        // ==================================================

        pdfRow.onclick = (event) => {
          event.stopPropagation();

          abrirPdf(index);
        };

        folderContent.appendChild(pdfRow);
      });

      tree.appendChild(folderContent);
    }
  });
}

// ======================================================
// PESQUISA
// ======================================================

function filterTree() {
  const search = document.getElementById("search").value.toLowerCase();

  const filtered = brands.filter((brand) =>
    brand.toLowerCase().includes(search),
  );

  renderTree(filtered);
}

// ======================================================
// MÓDULOS
// ======================================================

function selectModule(element, name) {
  document
    .querySelectorAll(".module")
    .forEach((module) => module.classList.remove("active"));

  element.classList.add("active");

  notify("Módulo " + name + " selecionado");
}

// ======================================================
// NOTIFICAÇÃO
// ======================================================

function notify(text) {
  const toast = document.getElementById("toast");

  toast.textContent = text;

  toast.style.display = "block";

  clearTimeout(window.toastTimer);

  window.toastTimer = setTimeout(() => {
    toast.style.display = "none";
  }, 1800);
}

// ======================================================
// ADICIONAR PDFs
// ======================================================

document.getElementById("pdfInput").addEventListener("change", function () {
  const files = Array.from(this.files);

  if (files.length === 0) {
    return;
  }

  let adicionados = 0;

  files.forEach((file) => {
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      return;
    }

    // Evitar duplicados

    const existe = pdfs.some((pdf) => pdf.name === file.name);

    if (existe) {
      return;
    }

    // URL temporária

    const url = URL.createObjectURL(file);

    pdfs.push({
      name: file.name,

      file: file,

      url: url,
    });

    adicionados++;
  });

  samsungOpen = true;

  renderTree();

  if (adicionados === 1) {
    notify("PDF adicionado à pasta SAMSUNG");
  } else if (adicionados > 1) {
    notify(adicionados + " PDFs adicionados");
  } else {
    notify("Nenhum PDF novo foi adicionado");
  }

  this.value = "";
});

// ======================================================
// ABRIR PDF
// ======================================================

async function abrirPdf(index) {
  if (index < 0 || index >= pdfs.length) {
    return;
  }

  currentPdfIndex = index;

  const pdf = pdfs[index];

  // Mostrar visualizador

  document.getElementById("homeContent").style.display = "none";

  document.getElementById("pdfViewer").style.display = "flex";

  // Título

  document.getElementById("pdfTitle").textContent = pdf.name;

  // Contador de PDFs

  document.getElementById("pdfCounter").textContent =
    `PDF ${index + 1} de ${pdfs.length}`;

  // Resetar página

  currentPage = 1;

  // Resetar zoom

  zoom = 1;

  atualizarZoom();

  samsungOpen = true;

  renderTree();

  try {
    notify("Carregando PDF...");

    // Carregar PDF

    currentPdf = await pdfjsLib.getDocument(pdf.url).promise;

    totalPages = currentPdf.numPages;

    atualizarPagina();

    await renderPage();
  } catch (error) {
    console.error("Erro ao carregar PDF:", error);

    notify("Erro ao abrir o PDF");
  }
}

// ======================================================
// RENDERIZAR PÁGINA
// ======================================================

async function renderPage() {
  if (!currentPdf) {
    return;
  }

  const page = await currentPdf.getPage(currentPage);

  const viewport = page.getViewport({
    scale: zoom,
  });

  const pagesContainer = document.getElementById("pdfPages");

  pagesContainer.innerHTML = "";

  const canvas = document.createElement("canvas");

  const context = canvas.getContext("2d");

  canvas.width = viewport.width;

  canvas.height = viewport.height;

  canvas.className = "pdf-canvas";

  pagesContainer.appendChild(canvas);

  await page.render({
    canvasContext: context,

    viewport: viewport,
  }).promise;

  atualizarPagina();
}

// ======================================================
// ATUALIZAR PÁGINA
// ======================================================

function atualizarPagina() {
  document.getElementById("pageCounter").textContent =
    `Página ${currentPage} de ${totalPages}`;
}

// ======================================================
// PÁGINA ANTERIOR
// ======================================================

function previousPage() {
  if (!currentPdf) {
    return;
  }

  if (currentPage <= 1) {
    return;
  }

  currentPage--;

  renderPage();
}

// ======================================================
// PRÓXIMA PÁGINA
// ======================================================

function nextPage() {
  if (!currentPdf) {
    return;
  }

  if (currentPage >= totalPages) {
    return;
  }

  currentPage++;

  renderPage();
}

// ======================================================
// ZOOM +
//
// Limite máximo: 300%
// ======================================================

function zoomIn() {
  if (zoom >= 3) {
    return;
  }

  zoom += 0.25;

  atualizarZoom();

  renderPage();
}

// ======================================================
// ZOOM -
//
// Limite mínimo: 50%
// ======================================================

function zoomOut() {
  if (zoom <= 0.5) {
    return;
  }

  zoom -= 0.25;

  atualizarZoom();

  renderPage();
}

// ======================================================
// ATUALIZAR TEXTO DO ZOOM
// ======================================================

function atualizarZoom() {
  const percentage = Math.round(zoom * 100);

  document.getElementById("zoomValue").textContent = `${percentage}%`;
}

// ======================================================
// PDF ANTERIOR
// ======================================================

function previousPdf() {
  if (pdfs.length === 0) {
    return;
  }

  if (currentPdfIndex <= 0) {
    notify("Este é o primeiro PDF");

    return;
  }

  abrirPdf(currentPdfIndex - 1);
}

// ======================================================
// PDF PRÓXIMO
// ======================================================

function nextPdf() {
  if (pdfs.length === 0) {
    return;
  }

  if (currentPdfIndex >= pdfs.length - 1) {
    notify("Este é o último PDF");

    return;
  }

  abrirPdf(currentPdfIndex + 1);
}

// ======================================================
// TECLADO
//
// ↑ = PDF anterior
// ↓ = PDF próximo
// ======================================================

document.addEventListener("keydown", (event) => {
  if (currentPdfIndex === -1) {
    return;
  }

  // Evita interferência enquanto
  // estiver digitando na pesquisa

  if (document.activeElement.tagName === "INPUT") {
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();

    previousPdf();
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();

    nextPdf();
  }
});

// ======================================================
// 104 PADS
// ======================================================

for (let i = 0; i < 104; i++) {
  const d = document.createElement("i");

  document.getElementById("pads").appendChild(d);
}

// ======================================================
// INICIALIZAÇÃO
// ======================================================

renderTree();

// ======================================================
// BLOQUEAR BOTÃO DIREITO DO MOUSE
// ======================================================

document.addEventListener("contextmenu", (event) => {
  event.preventDefault();

  notify("Clique com o botão direito desativado");
});

// ======================================================
// DISPONIBILIZAR FUNÇÕES PARA OS BOTÕES DO HTML
// ======================================================

window.notify = notify;
window.selectModule = selectModule;
window.filterTree = filterTree;

window.previousPage = previousPage;
window.nextPage = nextPage;

window.zoomIn = zoomIn;
window.zoomOut = zoomOut;

window.previousPdf = previousPdf;
window.nextPdf = nextPdf;

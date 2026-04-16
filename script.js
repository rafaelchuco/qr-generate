const form = document.getElementById("qr-form");
const linkInput = document.getElementById("link-input");
const amountInput = document.getElementById("amount-input");
const errorText = document.getElementById("error");
const grid = document.getElementById("qr-grid");
const clearButton = document.getElementById("clear-btn");
const downloadAllButton = document.getElementById("download-all-btn");

const makeFileName = (index) => `qr-${String(index + 1).padStart(2, "0")}.png`;

const findQrImageSource = (container) => {
  const canvas = container.querySelector("canvas");
  if (canvas) {
    return canvas.toDataURL("image/png");
  }

  const img = container.querySelector("img");
  if (img?.src) {
    return img.src;
  }

  return null;
};

const triggerDownload = (dataUrl, fileName) => {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const dataUrlToBlob = async (dataUrl) => {
  const response = await fetch(dataUrl);
  return response.blob();
};

const getValidatedValues = () => {
  const link = linkInput.value.trim();
  const amount = Number(amountInput.value);

  if (!link) {
    return { error: "Debes ingresar un enlace." };
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(link);
  } catch {
    return { error: "El enlace no es valido." };
  }

  if (!(parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:")) {
    return { error: "Solo se permiten enlaces http o https." };
  }

  if (!Number.isInteger(amount) || amount < 1 || amount > 20) {
    return { error: "La cantidad debe estar entre 1 y 20." };
  }

  return { value: { link: parsedUrl.toString(), amount } };
};

const createQrCard = (link, index) => {
  const card = document.createElement("article");
  card.className = "qr-item";
  card.style.animationDelay = `${index * 50}ms`;

  const qrContainer = document.createElement("div");
  qrContainer.className = "qr-canvas";

  const caption = document.createElement("small");
  caption.textContent = `QR ${index + 1}`;

  const downloadButton = document.createElement("button");
  downloadButton.type = "button";
  downloadButton.className = "download-btn";
  downloadButton.textContent = "Descargar PNG";

  downloadButton.addEventListener("click", () => {
    const source = findQrImageSource(qrContainer);
    if (!source) {
      errorText.textContent = "No se pudo preparar este QR para descargar.";
      return;
    }

    errorText.textContent = "";
    triggerDownload(source, makeFileName(index));
  });

  card.append(qrContainer, caption, downloadButton);

  // La libreria inserta el canvas o imagen dentro del contenedor destino.
  new QRCode(qrContainer, {
    text: link,
    width: 128,
    height: 128,
    correctLevel: QRCode.CorrectLevel.M,
  });

  return card;
};

const renderQrs = (link, amount) => {
  grid.innerHTML = "";

  const fragment = document.createDocumentFragment();
  for (let i = 0; i < amount; i += 1) {
    fragment.appendChild(createQrCard(link, i));
  }

  grid.appendChild(fragment);
  downloadAllButton.disabled = false;
};

const downloadAllAsZip = async () => {
  const containers = Array.from(grid.querySelectorAll(".qr-canvas"));

  if (!containers.length) {
    errorText.textContent = "Primero genera al menos un QR.";
    return;
  }

  downloadAllButton.disabled = true;
  const previousText = downloadAllButton.textContent;
  downloadAllButton.textContent = "Preparando ZIP...";

  try {
    const zip = new JSZip();

    for (let i = 0; i < containers.length; i += 1) {
      const source = findQrImageSource(containers[i]);
      if (!source) {
        throw new Error("No se pudo exportar uno de los QR.");
      }

      const blob = await dataUrlToBlob(source);
      zip.file(makeFileName(i), blob);
    }

    const zipBlob = await zip.generateAsync({ type: "blob" });
    const zipUrl = URL.createObjectURL(zipBlob);
    triggerDownload(zipUrl, "qrs.zip");
    URL.revokeObjectURL(zipUrl);
    errorText.textContent = "";
  } catch {
    errorText.textContent = "No se pudo generar el ZIP. Intenta nuevamente.";
  } finally {
    downloadAllButton.disabled = false;
    downloadAllButton.textContent = previousText;
  }
};

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const validation = getValidatedValues();
  if (validation.error) {
    errorText.textContent = validation.error;
    return;
  }

  errorText.textContent = "";
  renderQrs(validation.value.link, validation.value.amount);
});

downloadAllButton.addEventListener("click", () => {
  downloadAllAsZip();
});

clearButton.addEventListener("click", () => {
  grid.innerHTML = "";
  errorText.textContent = "";
  form.reset();
  amountInput.value = "4";
  downloadAllButton.disabled = true;
});

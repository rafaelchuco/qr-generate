const form = document.getElementById("qr-form");
const linkInput = document.getElementById("link-input");
const amountInput = document.getElementById("amount-input");
const errorText = document.getElementById("error");
const grid = document.getElementById("qr-grid");
const clearButton = document.getElementById("clear-btn");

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

  card.append(qrContainer, caption);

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

clearButton.addEventListener("click", () => {
  grid.innerHTML = "";
  errorText.textContent = "";
  form.reset();
  amountInput.value = "4";
});

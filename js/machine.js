
/* ==========================
   ELEMENTOS DAS TELAS
========================== */

const startScreen = document.getElementById("start-screen");
const dialogueScreen = document.getElementById("dialogue-screen");
const machineScreen = document.getElementById("machine-screen");

const startButton = document.getElementById("start-button");
const nextButton = document.getElementById("next-button");

const sceneImage = document.getElementById("scene-image");
const dialogueTitle = document.getElementById("dialogue-title");
const dialogueText = document.getElementById("dialogue-text");


/* ==========================
   NAVEGAÇÃO DOS DIÁLOGOS
========================== */

let currentScene = 0;
let typingInterval;
let isTyping = false;


// Começar experiência
startButton.addEventListener("click", () => {
  startScreen.classList.add("hidden");
  dialogueScreen.classList.remove("hidden");

  showScene();
});


// Mostrar diálogo
function showScene() {
  const scene = scenes[currentScene];

  clearInterval(typingInterval);

  sceneImage.src = scene.image;
  sceneImage.alt = scene.title;

  dialogueTitle.textContent = scene.title;
  dialogueText.textContent = "";

  nextButton.style.opacity = "0";

  let index = 0;
  isTyping = true;

  typingInterval = setInterval(() => {

    dialogueText.textContent += scene.text[index];
    index++;

    if (index >= scene.text.length) {
      clearInterval(typingInterval);
      isTyping = false;
      nextButton.style.opacity = "1";
    }

  }, 40);
}


// Próximo diálogo
nextButton.addEventListener("click", () => {

  if (isTyping) {
    clearInterval(typingInterval);

    dialogueText.textContent = scenes[currentScene].text;

    isTyping = false;
    nextButton.style.opacity = "1";

    return;
  }

  currentScene++;

  if (currentScene < scenes.length) {
    showScene();
  } else {
    dialogueScreen.classList.add("hidden");
    showShop();

    initializeMachine();
  }

});


/* ==========================
   ELEMENTOS DA MÁQUINA
========================== */

const drawButton = document.getElementById("draw-button");

const collectionCounter = document.getElementById("collection-counter");

const machineMessage = document.getElementById("machine-message");

const giftOverlay = document.getElementById("gift-overlay");
const giftCardClosed = document.getElementById("gift-card-closed");
const letterClosed = document.getElementById("letter-closed");
const letterAction = document.getElementById("letter-action");
const letterHint = document.getElementById("letter-hint");
const giftCardOpen = document.getElementById("gift-card-open");

const giftImage = document.getElementById("gift-image");
const giftName = document.getElementById("gift-name");
const giftDescription = document.getElementById("gift-description");

const collectionButtons = document.querySelectorAll("[data-open-collection]");

const collectionPanel = document.getElementById("collection-panel");
const collectionGrid = document.getElementById("collection-grid");
const heartDialog = document.getElementById("heart-dialog");

const closeResult = document.getElementById("close-result");
const closeCollection = document.getElementById("close-collection");


/* ==========================
   ESTADOS
========================== */

let isDrawing = false;
let currentCollection = [];
let pendingDraw = null;
let collectionNeedsRefresh = false;
const giftCount = Object.keys(gifts).length;
const apiTimeoutMs = 8000;


/* ==========================
   INICIALIZAR MÁQUINA
========================== */

function initializeMachine() {

  renderCollection();
  drawButton.disabled = true;
  machineMessage.textContent = "Carregando a coleção...";
  loadCollection();

}


/* ==========================
   BUSCAR COLEÇÃO
========================== */

async function loadCollection() {

  try {

    const response = await fetch("/api/collection", {
      signal: AbortSignal.timeout(apiTimeoutMs)
    });

    if (!response.ok) {
      throw new Error("Erro ao carregar coleção");
    }

    const data = await response.json();

    updateMachine(data);

  } catch (error) {

    console.error(error);

    machineMessage.textContent =
      "Não foi possível carregar a coleção. Puxe a alavanca para tentar novamente.";
    drawButton.disabled = false;

  }

}


/* ==========================
   ATUALIZAR MÁQUINA
========================== */

function updateMachine(data) {
  currentCollection = data.draws;
  heartCollected = data.heartCollected === true;
  alfajorEaten ||= data.alfajorEaten === true;
  updateShop();
  collectionNeedsRefresh = false;

  collectionCounter.textContent =
    `${data.total} / ${giftCount} PRESENTES`;

  machineScreen.classList.toggle("collection-complete", data.completed);
  drawButton.disabled = data.completed;
  machineMessage.textContent = data.completed
    ? (heartCollected ? "Você coletou todos os presentes!" : "Você encontrou todos os presentes. Ainda há um segredo na loja.")
    : "Uma surpresa espera por você...";

  renderCollection();

}


/* ==========================
   SORTEAR PRESENTE
========================== */

async function drawGift() {

  if (isDrawing || pendingDraw || drawButton.disabled || hasCompleteCollection()) return;

  isDrawing = true;
  backToShop.disabled = true;

  drawButton.disabled = true;

  machineMessage.textContent =
    "A máquina está pensando...";


  try {
    playSound("lever");
    playSound("machine");

    const startedAt = performance.now();
    machineScreen.classList.add("drawing");
    const response = await fetch("/api/draw", {
      method: "POST",
      signal: AbortSignal.timeout(apiTimeoutMs)
    });

    const data = await response.json();

    if (response.status === 409 && data.completed) {
      if (data.draws) {
        updateMachine(data);
      } else {
        await loadCollection();
      }
      backToShop.disabled = false;
      backToShop.focus();
      return;
    }

    if (!response.ok) {
      throw new Error(data.message || "Erro no sorteio");
    }

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const remaining = 500 - (performance.now() - startedAt);
      if (remaining > 0) {
        await new Promise(resolve => setTimeout(resolve, remaining));
      }
    }

    // Versões anteriores da API retornam o ID e o total, sem a lista de sorteios.
    const draws = data.draws ?? [
      ...currentCollection,
      { giftId: data.giftId }
    ];
    pendingDraw = { ...data, draws };
    try {
      revealGift(data.giftId);
    } catch (error) {
      pendingDraw = null;
      throw error;
    }
    machineMessage.textContent = "Seu presente chegou!";

    playSound("reveal");

  } catch (error) {

    console.error(error);

    collectionNeedsRefresh = true;
    machineMessage.textContent = error.name === "TimeoutError"
      ? "A máquina demorou para responder. Confira seus presentes antes de tentar novamente."
      : "Não foi possível concluir o sorteio. Tente novamente.";

  } finally {

    machineScreen.classList.remove("drawing");
    isDrawing = false;
    backToShop.disabled = false;

    if (!pendingDraw && !hasCompleteCollection()) {

      drawButton.disabled = false;

      drawButton.textContent = "PUXAR ALAVANCA";

    }

  }

}


/* ==========================
   REVELAR PRESENTE
========================== */


/* ==========================
   REVELAR CARTA
========================== */

function createGiftVisual(gift, imagePath = gift.image) {
  const icon = document.createElement("span");
  icon.className = "gift-icon";
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", gift.name);
  icon.textContent = gift.icon ?? gift.collectionName ?? gift.name;

  if (!imagePath) return icon;

  const image = document.createElement("img");
  image.alt = gift.name;
  image.addEventListener("error", () => {
    image.replaceWith(icon);
  }, { once: true });
  image.src = imagePath;
  return image;
}

function canReadFinalLetter() {
  return heartCollected && hasCompleteCollection();
}

function showFinalLetter() {
  showShop();
  revealGift("letter", true);
  closeResult.textContent = "VOLTAR À LOJA";
}

function revealGift(giftId, revisit = false) {

  const gift = gifts[giftId];
  const isLetter = giftId === "letter";
  const letterLocked = isLetter && !canReadFinalLetter();
  letterHint.classList.toggle("hidden", !letterLocked);
  letterAction.textContent = letterLocked ? (revisit ? "Voltar" : "Guardar carta") : "Abrir carta";

  // Prepara o presente
  giftImage.replaceChildren(createGiftVisual(gift));
  giftCardOpen.classList.toggle("letter-card", isLetter);

  giftName.textContent = revisit ? (gift.collectionName ?? gift.name) : gift.name;
  giftDescription.textContent = letterLocked ? "" :
    (revisit ? (gift.collectionDescription ?? gift.description) : gift.description);

  // Mostra a carta fechada
  giftOverlay.classList.toggle("gift-preview", revisit);
  giftCardClosed.classList.toggle("hidden", revisit || isLetter);
  letterClosed.classList.toggle("hidden", !isLetter);
  giftCardOpen.classList.toggle("hidden", !revisit || isLetter);
  closeResult.textContent = revisit ? (isLetter ? "VOLTAR" : "VOLTAR AOS PRESENTES") : "PEGAR";

  // Abre a camada
  giftOverlay.showModal();

}


/* ==========================
   ABRIR CARTA
========================== */

function openGiftCard(event) {

  playSound("open");

  event.currentTarget.classList.add("hidden");

  giftCardOpen.classList.remove("hidden");
  closeResult.focus();

}

giftCardClosed.addEventListener("click", openGiftCard);
letterClosed.addEventListener("click", event => {
  if (canReadFinalLetter()) {
    openGiftCard(event);
  } else {
    giftOverlay.close();
  }
});


/* ==========================
   FECHAR CARTA
========================== */

closeResult.addEventListener("click", () => {
  giftOverlay.close();
});

giftOverlay.addEventListener("close", () => {
  const draw = pendingDraw;
  if (!draw) return;

  pendingDraw = null;
  updateMachine(draw);
  if (draw.completed && canReadFinalLetter()) {
    showFinalLetter();
  } else if (draw.completed) {
    backToShop.focus();
  } else {
    showShop(draw.giftId);
  }
  if (draw.draws.length !== draw.total) {
    drawButton.disabled = true;
    loadCollection();
  }
});


/* ==========================
   MOSTRAR COLEÇÃO
========================== */

function renderCollection() {
  collectionGrid.replaceChildren();
  Object.entries(gifts).forEach(([id, gift]) => {
    const received = hasGift(id);
    const item = document.createElement(received ? "button" : "div");

    item.className = received
      ? "collection-item unlocked"
      : "collection-item locked";


    if (received) {
      item.type = "button";
      item.setAttribute("aria-label", gift.collectionName ?? gift.name);
      item.append(createGiftVisual(gift, gift.closedImage));

      item.addEventListener("click", () => revealGift(id, true));
    } else {
      item.textContent = "?";
    }

    collectionGrid.appendChild(item);
  });
}


/* ==========================
   EVENTOS DOS BOTÕES
========================== */

// Puxar alavanca
drawButton.addEventListener("click", drawGift);


let collectionOpener;

collectionButtons.forEach(button => {
  button.addEventListener("click", async () => {
    collectionOpener = button;
    collectionPanel.classList.remove("hidden");
    closeCollection.focus();

    if (collectionNeedsRefresh && !isDrawing && !pendingDraw) {
      drawButton.disabled = true;
      await loadCollection();
    }
  });
});


// Fechar coleção
closeCollection.addEventListener("click", () => {

  collectionPanel.classList.add("hidden");
  collectionOpener?.focus();

});


/* ==========================
   SONS DA MÁQUINA
========================== */

const sounds = {
  lever: new Audio("assets/sounds/lever.mp3"),
  machine: new Audio("assets/sounds/machine.mp3"),
  reveal: new Audio("assets/sounds/reveal.mp3"),
  open: new Audio("assets/sounds/open.mp3")
};

async function playSound(name) {
  const sound = sounds[name];

  if (!sound) return;

  try {
    sound.currentTime = 0;
    await sound.play();
  } catch (error) {
    console.log("Áudio indisponível:", error);
  }
}

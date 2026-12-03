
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

  nextButton.style.opacity = "0.65";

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
  playSound("shopClick");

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
const letterPreview = document.getElementById("letter-preview");
const closeLetterPreview = document.getElementById("close-letter-preview");
const letterHint = document.getElementById("letter-hint");
const giftCardOpen = document.getElementById("gift-card-open");

const giftImage = document.getElementById("gift-image");
const giftName = document.getElementById("gift-name");
const giftDescription = document.getElementById("gift-description");

const collectionButtons = document.querySelectorAll("[data-open-collection]");
const shopCollectionButton = document.querySelector(".shop-collection-button");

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
  shopCollectionButton.textContent = `VER PRESENTES ${data.total}/${giftCount}`;

  machineScreen.classList.toggle("collection-complete", data.completed);
  drawButton.disabled = data.completed;
  machineMessage.textContent = data.completed
    ? (heartCollected ? "Você coletou todos os presentes!" : "Você encontrou todos os presentes. Ainda há um segredo na loja.")
    : "";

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

  machineMessage.textContent = "";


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

function revealGift(giftId, revisit = false) {

  const gift = gifts[giftId];
  const isLetter = giftId === "letter";
  const letterLocked = isLetter && !canReadFinalLetter();
  letterHint.classList.toggle("hidden", !letterLocked);
  letterClosed.textContent = letterLocked ? (revisit ? "Voltar" : "Guardar carta") : "Abrir carta";
  closeLetterPreview.classList.toggle("hidden", letterLocked);

  // Prepara o presente
  giftImage.replaceChildren(createGiftVisual(gift));
  giftCardOpen.classList.toggle("letter-card", isLetter);

  giftName.textContent = revisit ? (gift.collectionName ?? gift.name) : gift.name;
  giftDescription.textContent = letterLocked ? "" :
    (revisit ? (gift.collectionDescription ?? gift.description) : gift.description);

  // Mostra a carta fechada
  giftOverlay.classList.toggle("gift-preview", revisit);
  giftCardClosed.classList.toggle("hidden", revisit || isLetter);
  letterPreview.classList.toggle("hidden", !isLetter);
  giftCardOpen.classList.toggle("hidden", !revisit || isLetter);
  closeResult.textContent = revisit ? (isLetter ? "VOLTAR" : "VOLTAR AOS PRESENTES") : "PEGAR";
  closeResult.classList.toggle("action-button-blue", !revisit && !isLetter);

  // Abre a camada
  giftOverlay.showModal();

}


/* ==========================
   ABRIR CARTA
========================== */

function openGiftCard(closedCard) {

  playSound("open");

  closedCard.classList.add("hidden");

  giftCardOpen.classList.remove("hidden");
  closeResult.focus({ preventScroll: true });

}

const letterPages = giftCardOpen.querySelectorAll(".final-letter-page");
const nextLetterPage = document.getElementById("next-letter-page");
const previousLetterPage = document.getElementById("previous-letter-page");
let letterPage = 0;

function showLetterPage(page) {
  const lastPage = page === letterPages.length - 1;
  letterPage = page;
  letterPages.forEach((element, index) => element.classList.toggle("hidden", index !== page));
  nextLetterPage.classList.toggle("hidden", lastPage);
  previousLetterPage.classList.toggle("hidden", page === 0);
  closeResult.textContent = lastPage ? "VER PRESENTES" : "VOLTAR";
}

nextLetterPage.addEventListener("click", () => {
  playSound("shopClick");
  showLetterPage(letterPage + 1);
  if (nextLetterPage.classList.contains("hidden")) closeResult.focus({ preventScroll: true });
});

previousLetterPage.addEventListener("click", () => {
  playSound("shopClick");
  showLetterPage(letterPage - 1);
  if (letterPage === 0) nextLetterPage.focus({ preventScroll: true });
});

giftCardClosed.addEventListener("click", () => openGiftCard(giftCardClosed));
closeLetterPreview.addEventListener("click", () => giftOverlay.close());
letterClosed.addEventListener("click", () => {
  if (canReadFinalLetter()) {
    finalLetterRead = true;
    updateShopLetter();
    showLetterPage(0);
    openGiftCard(letterPreview);
    nextLetterPage.focus({ preventScroll: true });
  } else {
    giftOverlay.close();
  }
});


/* ==========================
   FECHAR CARTA
========================== */

closeResult.addEventListener("click", () => {
  const finishedLetter = giftCardOpen.classList.contains("letter-card") &&
    letterPage === letterPages.length - 1;
  giftOverlay.close();
  if (finishedLetter) {
    document.getElementById("collection-birthday").classList.remove("hidden");
    if (collectionPanel.classList.contains("hidden")) openCollection(shopCollectionButton);
  }
});

giftOverlay.addEventListener("close", () => {
  const draw = pendingDraw;
  if (!draw) return;

  pendingDraw = null;
  updateMachine(draw);
  if (draw.completed && canReadFinalLetter()) {
    showShop();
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

const albumArt = {
  amuleto: "amuleto1.png",
  ursinho: "bear1.png",
  rosa: "rose1.png",
  alfajor: "alfajor1.png",
  mini_astra: "astra1.png",
  disco_vinil: "disk1.png",
  chave_dourada: "key1.png",
  tulipas: "tulipas1.png"
};

function renderCollection() {
  collectionGrid.replaceChildren();
  const collectionComplete = hasCompleteCollection();
  Object.entries(gifts).forEach(([id, gift]) => {
    if (!hasGift(id)) return;

    const item = document.createElement("button");
    item.type = "button";
    item.className = "collection-item";
    item.dataset.gift = id;
    item.classList.toggle("collection-final-letter", id === "letter" && collectionComplete);
    item.setAttribute("aria-label", gift.collectionName ?? gift.name);
    item.addEventListener("click", () => revealGift(id, true));

    if (albumArt[id]) {
      const image = document.createElement("img");
      image.className = "collection-art";
      image.src = `assets/backgrounds/${albumArt[id]}`;
      image.alt = "";
      collectionGrid.appendChild(image);
    } else {
      item.append(createGiftVisual(gift, gift.closedImage));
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

async function openCollection(button) {
  collectionOpener = button;
  collectionPanel.classList.remove("hidden");
  closeCollection.focus({ preventScroll: true });

  if (collectionNeedsRefresh && !isDrawing && !pendingDraw) {
    drawButton.disabled = true;
    await loadCollection();
  }
}

collectionButtons.forEach(button => {
  button.addEventListener("click", () => openCollection(button));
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
  open: new Audio("assets/sounds/open.mp3"),
  shopClick: new Audio("assets/sounds/shop-click.wav")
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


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

const machineGrid = document.getElementById("machine-grid");
const vendingMachine = document.querySelector(".vending-machine");

const collectionCounter = document.getElementById("collection-counter");

const machineMessage = document.getElementById("machine-message");

const giftOverlay = document.getElementById("gift-overlay");
const giftCardClosed = document.getElementById("gift-card-closed");
const giftCardOpen = document.getElementById("gift-card-open");

const giftImage = document.getElementById("gift-image");
const giftName = document.getElementById("gift-name");
const giftDescription = document.getElementById("gift-description");

const collectionButton = document.getElementById("collection-button");

const collectionPanel = document.getElementById("collection-panel");
const collectionGrid = document.getElementById("collection-grid");
const collectionHint = document.getElementById("collection-hint");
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

  createMachineSlots();
  renderCollection();
  drawButton.disabled = true;
  machineMessage.textContent = "Carregando a coleção...";
  loadCollection();

}


/* ==========================
   CRIAR VITRINE
========================== */

function createMachineSlots() {

  machineGrid.innerHTML = "";

  Object.keys(gifts).forEach(() => {

    const slot = document.createElement("div");

    slot.className = "machine-slot locked";

    slot.textContent = "?";

    machineGrid.appendChild(slot);

  });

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
  updateShop();
  collectionNeedsRefresh = false;
  vendingMachine.classList.toggle("collection-complete", data.completed);

  collectionCounter.textContent =
    `${data.total} / ${giftCount} PRESENTES`;

  const unlocked = data.draws.map(draw => draw.giftId);

  const slots = machineGrid.children;

  Object.keys(gifts).forEach((id, index) => {

    const slot = slots[index];

    const gift = gifts[id];

    if (unlocked.includes(id)) {

      slot.className = "machine-slot unlocked";

      slot.replaceChildren(createGiftVisual(gift));

    }

  });


  if (data.completed) {

    machineMessage.textContent =
      "Coleção completa! O ursinho está esperando em Meus presentes. ♥";

    drawButton.disabled = true;

    drawButton.textContent = "COLEÇÃO COMPLETA";

  } else {

    machineMessage.textContent =
      "Uma surpresa espera por você...";

    drawButton.disabled = false;

    drawButton.textContent = "PUXAR ALAVANCA";

  }

  renderCollection();

}


/* ==========================
   SORTEAR PRESENTE
========================== */

async function drawGift() {

  if (isDrawing || pendingDraw || drawButton.disabled) return;

  isDrawing = true;
  backToShop.disabled = true;

  drawButton.disabled = true;

  machineMessage.textContent =
    "A máquina está pensando...";


  try {
    playSound("lever");
    playSound("machine");

    const startedAt = performance.now();
    vendingMachine.classList.add("drawing");
    const response = await fetch("/api/draw", {
      method: "POST",
      signal: AbortSignal.timeout(apiTimeoutMs)
    });

    const data = await response.json();

    if (response.status === 409 && data.completed) {
      await loadCollection();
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
    vendingMachine.classList.toggle("collection-complete", data.completed);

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

    vendingMachine.classList.remove("drawing");
    isDrawing = false;
    backToShop.disabled = false;

    if (!pendingDraw && currentCollection.length < giftCount) {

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

function createGiftVisual(gift) {
  const icon = document.createElement("span");
  icon.className = "gift-icon";
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", gift.name);
  icon.textContent = gift.icon;

  if (!gift.image) return icon;

  const image = document.createElement("img");
  image.alt = gift.name;
  image.addEventListener("error", () => {
    image.replaceWith(icon);
  }, { once: true });
  image.src = gift.image;
  return image;
}

function revealGift(giftId, revisit = false) {

  const gift = gifts[giftId];

  // Prepara o presente
  giftImage.replaceChildren(createGiftVisual(gift));

  giftName.textContent = gift.name;
  giftDescription.textContent = gift.description;

  // Mostra a carta fechada
  giftCardClosed.classList.toggle("hidden", revisit);
  giftCardOpen.classList.toggle("hidden", !revisit);
  closeResult.textContent = revisit ? "VOLTAR AOS PRESENTES" : "GUARDAR PRESENTE";

  // Abre a camada
  giftOverlay.showModal();

}


/* ==========================
   ABRIR CARTA
========================== */

giftCardClosed.addEventListener("click", () => {

  playSound("open");

  giftCardClosed.classList.add("hidden");

  giftCardOpen.classList.remove("hidden");
  closeResult.focus();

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
  showShop(draw.giftId);
  if (draw.draws.length !== draw.total) {
    drawButton.disabled = true;
    loadCollection();
  }
});


/* ==========================
   MOSTRAR COLEÇÃO
========================== */

function renderCollection() {

  collectionGrid.innerHTML = "";
  const canOpenHeart = hasCompleteCollection();
  const instructions = "Arraste a chave até o ursinho ou selecione a chave e depois o ursinho.";
  collectionHint.textContent = canOpenHeart ? instructions : "";
  collectionHint.classList.toggle("hidden", !canOpenHeart);

  let keySelected = false;
  let keyItem;

  function selectKey(selected) {
    keySelected = selected;
    keyItem.setAttribute("aria-pressed", String(selected));
    collectionHint.textContent = selected
      ? "Chave selecionada. Agora toque no ursinho."
      : instructions;
  }

  function openHeart(bearItem) {
    selectKey(false);
    bearItem.focus();
    showHeart();
  }

  Object.keys(gifts).forEach(id => {

    const gift = gifts[id];

    const received = hasGift(id);

    const isKey = id === "chave_dourada";
    const isBear = id === "bussola";
    const interactive = canOpenHeart && (isKey || isBear);
    const item = document.createElement(received ? "button" : "div");

    item.className = received
      ? "collection-item unlocked"
      : "collection-item locked";


    if (received) {
      item.type = "button";

      const name = document.createElement("span");
      name.className = "collection-item-name";

      name.textContent = gift.name;

      item.append(createGiftVisual(gift), name);

      if (isBear) {
        const lock = document.createElement("span");
        lock.className = "bear-lock";
        lock.setAttribute("aria-hidden", "true");
        lock.textContent = "🔒";
        item.appendChild(lock);
      }

      if (!interactive) {
        item.addEventListener("click", () => revealGift(id, true));
      }

      if (interactive && isKey) {
        keyItem = item;
        item.draggable = true;
        item.setAttribute("aria-pressed", "false");
        item.addEventListener("click", () => selectKey(!keySelected));
        item.addEventListener("dragstart", event => {
          event.dataTransfer.setData("text/plain", id);
          event.dataTransfer.effectAllowed = "move";
          selectKey(true);
        });
        item.addEventListener("dragend", () => selectKey(false));
      }

      if (interactive && isBear) {
        item.addEventListener("click", () => {
          if (keySelected) {
            openHeart(item);
          } else {
            collectionHint.textContent = "O coração está trancado. Use a chave dourada.";
          }
        });
        item.addEventListener("dragover", event => {
          if (keySelected) event.preventDefault();
        });
        item.addEventListener("drop", event => {
          event.preventDefault();
          if (keySelected && event.dataTransfer.getData("text/plain") === "chave_dourada") {
            openHeart(item);
          }
        });
      }

    } else {

      item.textContent = "?";

    }

    if (interactive) {
      const cell = document.createElement("div");
      cell.className = "collection-interactive-cell";
      const letter = document.createElement("button");
      letter.type = "button";
      letter.className = "collection-letter";
      letter.textContent = "✉";
      letter.setAttribute("aria-label", `Reabrir carta: ${gift.name}`);
      letter.addEventListener("click", () => revealGift(id, true));
      cell.append(item, letter);
      collectionGrid.appendChild(cell);
    } else {
      collectionGrid.appendChild(item);
    }

  });

}


/* ==========================
   EVENTOS DOS BOTÕES
========================== */

// Puxar alavanca
drawButton.addEventListener("click", drawGift);


// Abrir coleção
collectionButton.addEventListener("click", async () => {

  collectionPanel.classList.remove("hidden");

  if (collectionNeedsRefresh && !isDrawing && !pendingDraw) {
    drawButton.disabled = true;
    await loadCollection();
  }

});


// Fechar coleção
closeCollection.addEventListener("click", () => {

  collectionPanel.classList.add("hidden");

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

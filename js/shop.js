const shopScreen = document.getElementById("shop-screen");
const machineTitle = document.getElementById("machine-title");
const backToShop = document.getElementById("back-to-shop");
const shopHeart = document.getElementById("shop-heart");
const shopKey = document.getElementById("shop-key");
const shopKeyStatus = document.getElementById("shop-key-status");
const shopMachine = document.getElementById("shop-machine");
const shopPolaroid = document.getElementById("shop-polaroid");
const shopTurntable = document.getElementById("shop-turntable");
const shopRecord = document.getElementById("shop-record");
const shopPlayRecord = document.getElementById("shop-play-record");
const shopGiftProps = shopScreen.querySelectorAll("[data-shop-gift]");
document.getElementById("shop-alfajor").append(createGiftVisual(gifts.alfajor));
document.getElementById("shop-rose").append(createGiftVisual(gifts.rosa_redoma));
const shopChair = document.getElementById("shop-chair");
const shopBear = document.getElementById("shop-bear");
const shopWindow = document.getElementById("shop-window");
const shopCat = document.getElementById("shop-cat");
const shopCatBubble = document.getElementById("shop-cat-bubble");
const shopDialog = document.getElementById("shop-dialog");
const shopDialogTitle = document.getElementById("shop-dialog-title");
const shopDialogText = document.getElementById("shop-dialog-text");
const shopPhoto = document.getElementById("shop-photo");
const shopShelf = document.getElementById("shop-shelf");
const shopShelfCar = document.getElementById("shop-shelf-car");
const shopAstraTrack = document.getElementById("shop-astra-track");
const shopDriveAstra = document.getElementById("shop-drive-astra");
const recordAudio = new Audio("assets/sounds/shop-record.wav");
recordAudio.loop = true;
recordAudio.preload = "none";
let recordInserted = false;
let photoExamined = false;
let astraStep = 0;
let heartCollected = false;
let collectingHeart = false;
let shopKeySelected = false;

document.addEventListener("click", event => {
  const showBubble = shopCat.contains(event.target);
  shopCatBubble.classList.toggle("hidden", !showBubble);
  shopCat.setAttribute("aria-expanded", String(showBubble));
}, { capture: true });

shopScreen.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;

  const ripple = document.createElement("span");
  ripple.className = "shop-tap-ripple";
  ripple.classList.toggle("shop-tap-ripple-active", Boolean(event.target.closest(".shop-spot, .shop-tool")));
  ripple.setAttribute("aria-hidden", "true");
  ripple.style.left = `${event.clientX}px`;
  ripple.style.top = `${event.clientY}px`;
  ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
  document.body.appendChild(ripple);
});

const astraSteps = [
  { text: "O Astra está na estante. Quer dar uma volta?", action: "SAIR COM O ASTRA" },
  { text: "Uma curva pequena leva até a garagem.", action: "IR ATÉ A GARAGEM" },
  { text: "Chegou. Tem alguma coisa no escuro ao lado da garagem.", action: "ACENDER FARÓIS" },
  { text: "Uma tulipa vermelha apareceu na luz dos faróis.", action: "DAR OUTRA VOLTA" }
];

function hasGift(id) {
  return currentCollection.some(draw => draw.giftId === id);
}

function hasCompleteCollection() {
  return Object.keys(gifts).every(hasGift);
}

function selectShopKey(selected) {
  shopKeySelected = selected;
  shopKey.setAttribute("aria-pressed", String(selected));
  shopKeyStatus.textContent = selected ? "Chave selecionada. Onde quer usar?" : "";
}

function updateShop() {
  const hasBear = hasGift("bussola");
  if (heartCollected || !hasGift("chave_dourada")) selectShopKey(false);
  shopHeart.classList.toggle("hidden", !heartCollected);
  shopBear.classList.toggle("hidden", !hasBear);
  shopChair.setAttribute("aria-label", hasBear ? "Ursinho" : "Cadeira");
  shopShelfCar.classList.toggle("hidden", !hasGift("mini_astra"));
  shopWindow.classList.toggle("hidden", !photoExamined || !hasGift("polaroid"));
  shopGiftProps.forEach(prop => {
    const id = prop.dataset.shopGift;
    prop.classList.toggle("hidden", !hasGift(id) || (id === "chave_dourada" && heartCollected));
  });
}

function showShop(giftId) {
  machineScreen.classList.add("hidden");
  shopScreen.classList.remove("hidden");
  shopScreen.focus({ preventScroll: true });
  if (!giftId) return;

  const shopTargets = {
    bussola: shopBear,
    mini_astra: shopShelfCar,
    mascara_opera: shopTurntable
  };
  const target = shopTargets[giftId] ||
    Array.from(shopGiftProps).find(prop => prop.dataset.shopGift === giftId);
  if (target) {
    target.classList.add("shop-new-gift");
    setTimeout(() => target.classList.remove("shop-new-gift"), 950);
  }
}

function describeShopObject(title, description, { photo = false, astra = false, record = false } = {}) {
  shopDialogTitle.textContent = title;
  shopDialogText.textContent = description;
  shopPhoto.classList.toggle("hidden", !photo);
  shopAstraTrack.classList.toggle("hidden", !astra);
  shopDriveAstra.classList.toggle("hidden", !astra);
  shopPlayRecord.classList.toggle("hidden", !record);
}

function showTurntable() {
  const hasRecord = hasGift("mascara_opera");
  if (!hasRecord) {
    describeShopObject("Toca-discos", "Tem espaço para um disco aqui.");
    return;
  }

  const playing = !recordAudio.paused;
  describeShopObject("Toca-discos", recordInserted
    ? (playing ? "A música está tocando na loja." : "O disco está no toca-discos.")
    : "O disco que você encontrou cabe aqui.", { record: true });
  shopPlayRecord.textContent = recordInserted
    ? (playing ? "PAUSAR MÚSICA" : "TOCAR MÚSICA")
    : "COLOCAR DISCO";
}

function showAstraStep() {
  const { text, action } = astraSteps[astraStep];
  describeShopObject("Mini Astra vermelho", text, { astra: true });
  shopAstraTrack.dataset.step = astraStep;
  shopDriveAstra.textContent = action;
}

function showShopPhoto() {
  describeShopObject("A loja em outro dia",
    "Na foto, tem uma tulipa vermelha junto à janela. Vale olhar ali na loja.",
    { photo: true });
}

async function collectHeart() {
  if (collectingHeart || !shopKeySelected || heartCollected || !hasCompleteCollection()) return;

  collectingHeart = true;
  try {
    const response = await fetch("/api/collection/heart", {
      method: "POST",
      signal: AbortSignal.timeout(apiTimeoutMs)
    });
    if (!response.ok) throw new Error("Não foi possível guardar o coração.");

    updateMachine(await response.json());
    if (!shopScreen.classList.contains("hidden")) {
      if (shopDialog.open) shopDialog.close();
      shopChair.focus();
      showHeart();
    }
  } catch (error) {
    console.error(error);
    shopKeyStatus.textContent = "Não foi possível guardar o coração. Toque no ursinho para tentar de novo.";
  } finally {
    collectingHeart = false;
  }
}

function showHeart() {
  heartDialog.showModal();
  playSound("open");
}

shopHeart.addEventListener("click", showHeart);
shopKey.addEventListener("click", () => {
  if (!collectingHeart) selectShopKey(!shopKeySelected);
});

shopMachine.addEventListener("click", () => {
  selectShopKey(false);
  shopScreen.classList.add("hidden");
  machineScreen.classList.remove("hidden");
  machineTitle.focus();
});

backToShop.addEventListener("click", () => showShop());

shopShelf.addEventListener("click", () => {
  if (hasGift("mini_astra")) {
    astraStep = 0;
    showAstraStep();
  } else {
    describeShopObject("Estante", "Tem uma pista em miniatura aqui e um espaço vazio.");
  }
  shopDialog.showModal();
});

shopDriveAstra.addEventListener("click", () => {
  astraStep = (astraStep + 1) % astraSteps.length;
  showAstraStep();
});

shopPolaroid.addEventListener("click", () => {
  photoExamined = true;
  shopWindow.classList.remove("hidden");
  showShopPhoto();
  shopDialog.showModal();
});

shopScreen.querySelectorAll(".shop-tool[data-shop-gift]:not(#shop-key)").forEach(button => {
  button.addEventListener("click", () => {
    const gift = gifts[button.dataset.shopGift];
    describeShopObject(gift.name, gift.description);
    shopDialog.showModal();
  });
});

shopTurntable.addEventListener("click", () => {
  showTurntable();
  shopDialog.showModal();
});

shopPlayRecord.addEventListener("click", async () => {
  if (!hasGift("mascara_opera") || shopPlayRecord.disabled) return;

  recordInserted = true;
  shopRecord.classList.remove("hidden");
  shopPlayRecord.disabled = true;
  try {
    if (recordAudio.paused) {
      await recordAudio.play();
    } else {
      recordAudio.pause();
    }
    if (!shopPlayRecord.classList.contains("hidden")) showTurntable();
  } catch (error) {
    console.error(error);
    if (!shopPlayRecord.classList.contains("hidden")) {
      showTurntable();
      shopDialogText.textContent = "Não foi possível tocar a música. Tente novamente.";
    }
  } finally {
    shopPlayRecord.disabled = false;
  }
});

shopWindow.addEventListener("click", () => {
  describeShopObject("Uma tulipa na janela",
    "Naquele dia a loja fechou mais cedo. Deixei uma tulipa no parapeito, caso você passasse por aqui.");
  shopDialog.showModal();
});

shopChair.addEventListener("click", () => {
  if (shopKeySelected && hasCompleteCollection()) {
    collectHeart();
    return;
  }

  if (heartCollected && hasGift("bussola")) {
    describeShopObject("Ursinho com fechadura", "O coração está na barra de itens da loja.");
  } else if (hasGift("bussola")) {
    describeShopObject("Ursinho com fechadura", hasCompleteCollection()
      ? "Selecione a chave dourada no topo da loja e toque no ursinho."
      : "O ursinho espera que você encontre todos os presentes.");
  } else {
    describeShopObject("Cadeira vazia", "Parece que alguém guardou este lugar para um convidado pequeno.");
  }
  shopDialog.showModal();
});

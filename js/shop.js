const shopScreen = document.getElementById("shop-screen");
const machineTitle = document.getElementById("machine-title");
const backToShop = document.getElementById("back-to-shop");
const shopHeart = document.getElementById("shop-heart");
const heartMessage = document.getElementById("heart-message");
const shopKey = document.getElementById("shop-key");
const shopUseKey = document.getElementById("shop-use-key");
const shopKeyStatus = document.getElementById("shop-key-status");
const shopMachine = document.getElementById("shop-machine");
const shopTurntable = document.getElementById("shop-turntable");
const shopRecord = document.getElementById("shop-record");
const shopPlayRecord = document.getElementById("shop-play-record");
const shopGiftProps = shopScreen.querySelectorAll("[data-shop-gift]");
const shopChair = document.getElementById("shop-chair");
const shopBear = document.getElementById("shop-bear");
const shopCat = document.getElementById("shop-cat");
const shopCatBubble = document.getElementById("shop-cat-bubble");
const shopDialog = document.getElementById("shop-dialog");
const shopDialogTitle = document.getElementById("shop-dialog-title");
const shopGiftPreview = document.getElementById("shop-gift-preview");
const shopDialogText = document.getElementById("shop-dialog-text");
const shopShelf = document.getElementById("shop-shelf");
const shopShelfCar = document.getElementById("shop-shelf-car");
const shopAstraTrack = document.getElementById("shop-astra-track");
const shopDriveAstra = document.getElementById("shop-drive-astra");
// Bach, Prelúdio em dó maior (BWV 846), piano de Kimiko Ishizaka (CC0).
const recordAudio = new Audio("assets/sounds/bach-preludio-bwv846.mp3");
recordAudio.loop = true;
recordAudio.preload = "none";
let recordInserted = false;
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
  shopUseKey.textContent = selected ? "DESELECIONAR CHAVE" : "SELECIONAR CHAVE";
  shopKeyStatus.textContent = selected ? "Chave selecionada. Onde quer usar?" : "";
}

function updateShop() {
  const hasBear = hasGift("ursinho");
  if (heartCollected || !hasGift("chave_dourada")) selectShopKey(false);
  shopHeart.classList.toggle("hidden", !heartCollected);
  shopBear.classList.toggle("hidden", !hasBear);
  shopChair.setAttribute("aria-label", hasBear ? "Ursinho" : "Cadeira");
  const hasAstra = hasGift("mini_astra");
  shopShelfCar.classList.toggle("hidden", !hasAstra);
  shopShelf.setAttribute("aria-label", hasAstra ? gifts.mini_astra.name : "Estante de livros");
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
    ursinho: shopBear,
    mini_astra: shopShelfCar,
    disco_vinil: shopTurntable
  };
  const target = shopTargets[giftId] ||
    Array.from(shopGiftProps).find(prop => prop.dataset.shopGift === giftId);
  if (target) {
    target.classList.add("shop-new-gift");
    setTimeout(() => target.classList.remove("shop-new-gift"), 950);
  }
}

function describeShopObject(title, description, { astra = false, record = false, gift = null } = {}) {
  shopDialogTitle.textContent = title;
  shopDialogText.textContent = description;
  shopDialogText.classList.toggle("hidden", !description);
  shopDialog.classList.toggle("shop-item-dialog", Boolean(gift));
  shopGiftPreview.replaceChildren();
  shopGiftPreview.classList.toggle("hidden", !gift);
  if (gift) shopGiftPreview.append(createGiftVisual(gift));
  shopAstraTrack.classList.toggle("hidden", !astra);
  shopDriveAstra.classList.toggle("hidden", !astra);
  shopPlayRecord.classList.toggle("hidden", !record);
  shopUseKey.classList.toggle("hidden", gift !== gifts.chave_dourada);
}

function showTurntable() {
  const hasRecord = hasGift("disco_vinil");
  if (!hasRecord) {
    describeShopObject("Toca-discos", "Tem espaço para um disco aqui.");
    return;
  }

  const playing = !recordAudio.paused;
  const gift = gifts.disco_vinil;
  describeShopObject(gift.name, recordInserted
    ? (playing ? "A música está tocando na loja." : "O disco está no toca-discos.")
    : "O disco que você encontrou cabe aqui.", { record: true, gift });
  shopPlayRecord.textContent = recordInserted
    ? (playing ? "PAUSAR MÚSICA" : "TOCAR MÚSICA")
    : "COLOCAR DISCO";
}

function showAstraStep() {
  const { text, action } = astraSteps[astraStep];
  const gift = gifts.mini_astra;
  describeShopObject(gift.name, text, { astra: true, gift });
  shopAstraTrack.dataset.step = astraStep;
  shopDriveAstra.textContent = action;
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
      showHeart("Você encontrou meu coração. Agora ele é seu.");
    }
  } catch (error) {
    console.error(error);
    shopKeyStatus.textContent = "Não foi possível guardar o coração. Toque no ursinho para tentar de novo.";
  } finally {
    collectingHeart = false;
  }
}

function showHeart(message = "Ele é seu agora.") {
  heartMessage.textContent = message;
  heartDialog.showModal();
  playSound("open");
}

shopHeart.addEventListener("click", () => showHeart());
shopKey.addEventListener("click", () => {
  const gift = gifts.chave_dourada;
  describeShopObject(gift.name, "", { gift });
  shopDialog.showModal();
});

shopUseKey.addEventListener("click", () => {
  if (collectingHeart) return;
  selectShopKey(!shopKeySelected);
  shopDialog.close();
});

shopMachine.addEventListener("click", () => {
  selectShopKey(false);
  shopScreen.classList.add("hidden");
  machineScreen.classList.remove("hidden");
  const focusTarget = machineScreen.classList.contains("collection-complete") ? backToShop : machineTitle;
  focusTarget.focus();
});

backToShop.addEventListener("click", () => showShop());

shopShelf.addEventListener("click", () => {
  if (hasGift("mini_astra")) {
    astraStep = 0;
    showAstraStep();
  } else {
    describeShopObject("Estante de livros", "Há um espaço livre em cima dos livros.");
  }
  shopDialog.showModal();
});

shopDriveAstra.addEventListener("click", () => {
  astraStep = (astraStep + 1) % astraSteps.length;
  showAstraStep();
});

shopGiftProps.forEach(button => {
  if (button === shopKey) return;
  button.addEventListener("click", () => {
    const giftId = button.dataset.shopGift;
    if (giftId === "letter") {
      revealGift(giftId, true);
      return;
    }
    const gift = gifts[giftId];
    describeShopObject(gift.name, giftId === "amuleto" ? gift.description : "", { gift });
    shopDialog.showModal();
  });
});

shopTurntable.addEventListener("click", () => {
  showTurntable();
  shopDialog.showModal();
});

shopPlayRecord.addEventListener("click", async () => {
  if (!hasGift("disco_vinil") || shopPlayRecord.disabled) return;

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

shopChair.addEventListener("click", () => {
  if (shopKeySelected && hasCompleteCollection()) {
    collectHeart();
    return;
  }

  if (hasGift("ursinho")) {
    describeShopObject(gifts.ursinho.name, "", { gift: gifts.ursinho });
  } else {
    describeShopObject("Cadeira vazia", "Parece que alguém guardou este lugar para um convidado pequeno.");
  }
  shopDialog.showModal();
});

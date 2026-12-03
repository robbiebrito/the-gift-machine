const shopScreen = document.getElementById("shop-screen");
const machineTitle = document.getElementById("machine-title");
const backToShop = document.getElementById("back-to-shop");
const shopHeart = document.getElementById("shop-heart");
const heartMessage = document.getElementById("heart-message");
const shopKey = document.getElementById("shop-key");
const shopUseKey = document.getElementById("shop-use-key");
const shopUnlockBear = document.getElementById("shop-unlock-bear");
const shopEatAlfajor = document.getElementById("shop-eat-alfajor");
const shopSaveAlfajor = document.getElementById("shop-save-alfajor");
const shopKeyStatus = document.getElementById("shop-key-status");
const shopMachine = document.getElementById("shop-machine");
const shopTurntable = document.getElementById("shop-turntable");
const shopRecord = document.getElementById("shop-record");
const shopPlayRecord = document.getElementById("shop-play-record");
const shopRecordItem = document.getElementById("shop-record-item");
const shopSelectRecord = document.getElementById("shop-select-record");
const shopGiftProps = shopScreen.querySelectorAll("[data-shop-gift]");
const shopLetter = shopScreen.querySelector('[data-shop-gift="letter"]');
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
// Bach, Prelúdio em dó maior (BWV 846), piano de Kimiko Ishizaka (CC0).
const recordAudio = new Audio("assets/sounds/bach-preludio-bwv846.mp3");
recordAudio.loop = true;
recordAudio.preload = "none";
let recordInserted = false;
let heartCollected = false;
let alfajorEaten = false;
let collectingHeart = false;
let selectedShopItem = null;
let finalLetterRead = false;

document.addEventListener("click", event => {
  const showBubble = shopCat.contains(event.target);
  shopCatBubble.classList.toggle("hidden", !showBubble);
  shopCat.setAttribute("aria-expanded", String(showBubble));
}, { capture: true });

shopScreen.addEventListener("click", event => {
  if (event.target.closest("button.shop-spot, button.shop-tool, button.shop-collection-button")) {
    playSound("shopClick");
  }
}, { capture: true });

document.addEventListener("click", event => {
  const sparkle = document.createElement("span");
  sparkle.className = "click-sparkle";
  sparkle.setAttribute("aria-hidden", "true");

  const bounds = event.detail === 0 ? event.target.getBoundingClientRect?.() : null;
  sparkle.style.left = `${bounds ? bounds.left + bounds.width / 2 : event.clientX}px`;
  sparkle.style.top = `${bounds ? bounds.top + bounds.height / 2 : event.clientY}px`;
  (document.querySelector("dialog[open]") ?? document.body).appendChild(sparkle);
  setTimeout(() => sparkle.remove(), 300);
});

function hasGift(id) {
  return currentCollection.some(draw => draw.giftId === id);
}

function hasCompleteCollection() {
  return Object.keys(gifts).every(hasGift);
}

function updateShopLetter() {
  const ready = canReadFinalLetter() && !finalLetterRead;
  shopLetter.classList.toggle("shop-letter-ready", ready);
  shopLetter.setAttribute("aria-label", ready ? "Carta pronta para ler" : "Examinar carta");
}

function selectShopItem(id) {
  selectedShopItem = id;
  shopKey.setAttribute("aria-pressed", String(id === "chave_dourada"));
  shopRecordItem.setAttribute("aria-pressed", String(id === "disco_vinil"));
  shopUseKey.textContent = id === "chave_dourada" ? "DESELECIONAR CHAVE" : "SELECIONAR CHAVE";
  shopSelectRecord.textContent = id === "disco_vinil" ? "DESELECIONAR DISCO" : "SELECIONAR DISCO";
  shopKeyStatus.textContent = {
    chave_dourada: "Chave selecionada. Onde quer usar?",
    disco_vinil: "Disco selecionado. Toque no toca-discos."
  }[id] ?? "";
}

function updateShop() {
  const hasBear = hasGift("ursinho");
  if ((selectedShopItem === "chave_dourada" && heartCollected) ||
      (selectedShopItem && !hasGift(selectedShopItem))) selectShopItem(null);
  shopHeart.classList.toggle("hidden", !heartCollected);
  shopBear.classList.toggle("hidden", !hasBear);
  shopChair.setAttribute("aria-label", hasBear ? "Ursinho" : "Cadeira");
  const hasAstra = hasGift("mini_astra");
  shopShelfCar.classList.toggle("hidden", !hasAstra);
  shopShelf.setAttribute("aria-label", hasAstra ? gifts.mini_astra.name : "Estante de livros");
  shopGiftProps.forEach(prop => {
    const id = prop.dataset.shopGift;
    const removed = (id === "chave_dourada" && heartCollected) ||
      (id === "alfajor" && alfajorEaten) || (id === "disco_vinil" && recordInserted);
    prop.classList.toggle("hidden", !hasGift(id) || removed);
  });
  updateShopLetter();
}

function showShop(giftId) {
  machineScreen.classList.add("hidden");
  shopScreen.classList.remove("hidden");
  shopScreen.focus({ preventScroll: true });
  if (!giftId) return;

  const shopTargets = {
    ursinho: shopBear,
    mini_astra: shopShelfCar
  };
  const target = shopTargets[giftId] ||
    Array.from(shopGiftProps).find(prop => prop.dataset.shopGift === giftId);
  if (target) {
    target.classList.add("shop-new-gift");
    setTimeout(() => target.classList.remove("shop-new-gift"), 950);
  }
}

function describeShopObject(title, description, { record = false, gift = null } = {}) {
  shopDialogTitle.textContent = title;
  shopDialogText.textContent = description;
  shopDialogText.classList.toggle("hidden", !description);
  shopDialog.classList.toggle("shop-item-dialog", Boolean(gift));
  shopGiftPreview.replaceChildren();
  shopGiftPreview.classList.toggle("hidden", !gift);
  if (gift) shopGiftPreview.append(createGiftVisual(gift));
  shopPlayRecord.classList.toggle("hidden", !record);
  shopUseKey.classList.toggle("hidden", gift !== gifts.chave_dourada);
  shopUnlockBear.classList.toggle("hidden", gift !== gifts.ursinho || !canUnlockBear());
  shopSelectRecord.classList.toggle("hidden", gift !== gifts.disco_vinil || record || recordInserted);
  shopEatAlfajor.classList.toggle("hidden", gift !== gifts.alfajor || alfajorEaten);
  shopSaveAlfajor.classList.toggle("hidden", gift !== gifts.alfajor || alfajorEaten);
}

shopSaveAlfajor.addEventListener("click", () => shopDialog.close());

shopEatAlfajor.addEventListener("click", async () => {
  shopEatAlfajor.disabled = true;
  shopSaveAlfajor.disabled = true;
  try {
    const response = await fetch("/api/collection/alfajor/eat", {
      method: "POST",
      signal: AbortSignal.timeout(apiTimeoutMs)
    });
    if (!response.ok) throw new Error("Falha ao registrar o consumo do alfajor.");

    updateMachine(await response.json());
    if (!shopEatAlfajor.classList.contains("hidden")) {
      shopDialog.close();
      if (!shopScreen.classList.contains("hidden")) shopMachine.focus();
    }
  } catch (error) {
    console.error(error);
    if (!shopEatAlfajor.classList.contains("hidden")) {
      shopDialogText.textContent = "Não foi possível comer o alfajor. Tente novamente.";
      shopDialogText.classList.remove("hidden");
    }
  } finally {
    shopEatAlfajor.disabled = false;
    shopSaveAlfajor.disabled = false;
  }
});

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

function canUnlockBear() {
  return !heartCollected && hasGift("chave_dourada") && hasGift("ursinho");
}

async function collectHeart() {
  if (collectingHeart || !canUnlockBear()) return;

  collectingHeart = true;
  shopUnlockBear.disabled = true;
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
    const message = "Não foi possível guardar o coração. Tente novamente.";
    if (shopDialog.open && !shopUnlockBear.classList.contains("hidden")) {
      shopDialogText.textContent = message;
      shopDialogText.classList.remove("hidden");
    } else {
      shopKeyStatus.textContent = message;
    }
  } finally {
    collectingHeart = false;
    shopUnlockBear.disabled = false;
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
  describeShopObject(gift.name, gift.description, { gift });
  shopDialog.showModal();
});

shopUseKey.addEventListener("click", () => {
  if (collectingHeart) return;
  selectShopItem(selectedShopItem === "chave_dourada" ? null : "chave_dourada");
  shopDialog.close();
});

shopSelectRecord.addEventListener("click", () => {
  selectShopItem(selectedShopItem === "disco_vinil" ? null : "disco_vinil");
  shopDialog.close();
});

shopUnlockBear.addEventListener("click", collectHeart);

shopMachine.addEventListener("click", () => {
  selectShopItem(null);
  shopScreen.classList.add("hidden");
  machineScreen.classList.remove("hidden");
  const focusTarget = machineScreen.classList.contains("collection-complete") ? backToShop : machineTitle;
  focusTarget.focus();
});

backToShop.addEventListener("click", () => showShop());

shopShelf.addEventListener("click", () => {
  if (hasGift("mini_astra")) {
    const gift = gifts.mini_astra;
    describeShopObject(gift.name, gift.description, { gift });
  } else {
    describeShopObject("Estante de livros", "Há um espaço livre em cima dos livros.");
  }
  shopDialog.showModal();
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
    describeShopObject(gift.name, gift.description, { gift });
    shopDialog.showModal();
  });
});

shopTurntable.addEventListener("click", () => {
  showTurntable();
  shopDialog.showModal();
  if (selectedShopItem === "disco_vinil" && !recordInserted) toggleRecordPlayback();
});

async function toggleRecordPlayback() {
  if (!hasGift("disco_vinil") || shopPlayRecord.disabled) return;

  if (!recordInserted) {
    recordInserted = true;
    if (selectedShopItem === "disco_vinil") selectShopItem(null);
    shopRecord.classList.remove("hidden");
    updateShop();
  }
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
}

shopPlayRecord.addEventListener("click", toggleRecordPlayback);

shopChair.addEventListener("click", () => {
  if (selectedShopItem === "chave_dourada" && canUnlockBear()) {
    collectHeart();
    return;
  }

  if (hasGift("ursinho")) {
    const gift = gifts.ursinho;
    describeShopObject(gift.name, gift.description, { gift });
  } else {
    describeShopObject("Cadeira vazia", "Parece que alguém guardou este lugar para um convidado pequeno.");
  }
  shopDialog.showModal();
});

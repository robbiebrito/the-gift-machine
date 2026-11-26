const shopScreen = document.getElementById("shop-screen");
const shopArt = shopScreen.querySelector(".shop-art");
const machineTitle = document.getElementById("machine-title");
const backToShop = document.getElementById("back-to-shop");
const heartClose = document.getElementById("heart-close");
const shopMachine = document.getElementById("shop-machine");
const shopPolaroid = document.getElementById("shop-polaroid");
const shopTurntable = document.getElementById("shop-turntable");
const shopRecord = document.getElementById("shop-record");
const shopPlayRecord = document.getElementById("shop-play-record");
const shopGiftProps = shopScreen.querySelectorAll("[data-shop-gift]");
const shopChair = document.getElementById("shop-chair");
const shopChairLabel = document.getElementById("shop-chair-label");
const shopBear = document.getElementById("shop-bear");
const shopWindow = document.getElementById("shop-window");
const shopDialog = document.getElementById("shop-dialog");
const shopDialogTitle = document.getElementById("shop-dialog-title");
const shopDialogText = document.getElementById("shop-dialog-text");
const shopPhoto = document.getElementById("shop-photo");
const shopUseKey = document.getElementById("shop-use-key");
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

function updateShopAspectRatio() {
  if (shopArt?.naturalWidth && shopArt.naturalHeight) {
    shopScreen.style.setProperty("--shop-ratio", `${shopArt.naturalWidth} / ${shopArt.naturalHeight}`);
  }
}

shopArt?.addEventListener("load", updateShopAspectRatio);
updateShopAspectRatio();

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

function updateShop() {
  const hasBear = hasGift("bussola");
  shopBear.classList.toggle("hidden", !hasBear);
  shopChairLabel.textContent = hasBear ? "Ursinho" : "Cadeira";
  shopShelfCar.classList.toggle("hidden", !hasGift("mini_astra"));
  shopWindow.classList.toggle("hidden", !photoExamined || !hasGift("polaroid"));
  shopGiftProps.forEach(prop => {
    prop.classList.toggle("hidden", !hasGift(prop.dataset.shopGift));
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

function describeShopObject(title, description, { photo = false, key = false, astra = false, record = false } = {}) {
  shopDialogTitle.textContent = title;
  shopDialogText.textContent = description;
  shopPhoto.classList.toggle("hidden", !photo);
  shopUseKey.classList.toggle("hidden", !key);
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

function showHeart(fromShop = false) {
  heartClose.textContent = fromShop ? "VOLTAR À LOJA" : "VOLTAR AOS PRESENTES";
  heartDialog.showModal();
  playSound("open");
}

shopMachine.addEventListener("click", () => {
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
    describeShopObject("Estante", "Tem uma pista em miniatura aqui e um espaço vazio para um carrinho.");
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

shopScreen.querySelectorAll(".shop-tool[data-shop-gift]").forEach(button => {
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
  if (hasGift("bussola")) {
    const ready = hasCompleteCollection();
    describeShopObject("Ursinho com fechadura", ready
      ? "A chave dourada cabe na fechadura do coração."
      : "O ursinho espera que você encontre todos os presentes.", { key: ready });
  } else {
    describeShopObject("Cadeira vazia", "Parece que alguém guardou este lugar para um convidado pequeno.");
  }
  shopDialog.showModal();
});

shopUseKey.addEventListener("click", () => {
  if (!hasCompleteCollection()) return;
  shopDialog.close();
  shopChair.focus();
  showHeart(true);
});

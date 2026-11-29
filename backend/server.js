
const express = require("express");
const fs = require("fs");
const path = require("path");
const { randomInt } = require("crypto");
const cors = require("cors");

const app = express();
app.use(cors({
  origin: "http://127.0.0.1:5500"
}));

const PORT = 3000;


app.use(express.json());

// Arquivo que guarda a coleção
const database = path.join(__dirname, "collection.json");

// Catálogo de presentes
const presents = [
  "letter",
  "ursinho",
  "rosa",
  "alfajor",
  "mini_astra",
  "disco_vinil",
  "chave_dourada",
  "amuleto",
  "tulipas"
];

const legacyGiftIds = new Map([
  ["mensagem_garrafa", "letter"],
  ["bussola", "ursinho"],
  ["rosa_redoma", "rosa"],
  ["mascara_opera", "disco_vinil"],
  ["polaroid", "tulipas"]
]);

// Lê a coleção salva
function getCollection() {
  if (!fs.existsSync(database)) {
    return { draws: [] };
  }

  const collection = JSON.parse(fs.readFileSync(database, "utf8"));
  const draws = new Map();
  for (const draw of collection.draws) {
    const giftId = legacyGiftIds.get(draw.giftId) ?? draw.giftId;
    if (presents.includes(giftId) && !draws.has(giftId)) {
      draws.set(giftId, { ...draw, giftId });
    }
  }
  collection.draws = [...draws.values()];
  return collection;
}

// Salva a coleção
function saveCollection(collection) {
  fs.writeFileSync(
    database,
    JSON.stringify(collection, null, 2)
  );
}

// Consulta a coleção
function collectionStatus(collection) {
  const completed = presents.every(id => collection.draws.some(draw => draw.giftId === id));
  return {
    draws: collection.draws,
    total: collection.draws.length,
    remaining: presents.length - collection.draws.length,
    completed,
    heartCollected: collection.heartCollected === true && hasHeartGifts(collection),
    alfajorEaten: collection.alfajorEaten === true
  };
}

function hasHeartGifts(collection) {
  return ["chave_dourada", "ursinho"].every(id =>
    collection.draws.some(draw => draw.giftId === id)
  );
}

app.get("/api/collection", (req, res) => {
  res.json(collectionStatus(getCollection()));
});

app.post("/api/collection/alfajor/eat", (req, res) => {
  const collection = getCollection();
  if (!collection.draws.some(draw => draw.giftId === "alfajor")) {
    return res.status(409).json(collectionStatus(collection));
  }

  if (!collection.alfajorEaten) {
    collection.alfajorEaten = true;
    saveCollection(collection);
  }
  res.json(collectionStatus(collection));
});

app.post("/api/collection/heart", (req, res) => {
  const collection = getCollection();
  if (!hasHeartGifts(collection)) return res.status(409).json(collectionStatus(collection));

  if (!collection.heartCollected) {
    collection.heartCollected = true;
    saveCollection(collection);
  }
  res.json(collectionStatus(collection));
});

// Realiza um sorteio
app.post("/api/draw", (req, res) => {
  const collection = getCollection();

  // Presentes que ainda não foram recebidos
  const available = presents.filter(id =>
    !collection.draws.some(draw => draw.giftId === id)
  );

  // Verifica se terminou a coleção
  if (available.length === 0) {
    return res.status(409).json({
      message: "Você já encontrou todos os presentes!",
      ...collectionStatus(collection)
    });
  }

  // Sorteia um presente disponível
  const index = randomInt(available.length);
  const giftId = available[index];

  // Registra o presente
  collection.draws.push({
    giftId,
    drawnAt: new Date().toISOString()
  });

  saveCollection(collection);

  res.json({
    giftId,
    ...collectionStatus(collection)
  });
});

// Servir o frontend e a API na mesma origem
const publicRoot = path.join(__dirname, "..");
app.get(["/", "/index.html"], (req, res) => res.sendFile(path.join(publicRoot, "index.html")));
for (const directory of ["assets", "css", "js"]) {
  app.use(`/${directory}`, express.static(path.join(publicRoot, directory)));
}

app.listen(PORT, () => {
  console.log(`The Gift Machine: http://localhost:${PORT}`);
});

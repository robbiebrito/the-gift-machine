# The Gift Machine

A pixel-art exploration game made as a gift. Pull the machine's lever to discover nine presents, explore the shop, and revisit your discoveries in the **My Gifts** album.

## Gameplay

- Advance through the opening dialogue to enter the shop.
- Pull the lever to draw a random gift from the remaining collection. Each gift can be drawn once.
- Inspect collected gifts in the shop. Play the vinyl on the turntable, decide when to eat the alfajor, and look for a hidden interaction.
- Open the album to track progress and revisit gift cards. Each collected gift adds its artwork to the album.
- Complete the collection and discover the shop's secret to unlock the final letter.

## Run locally

With Node.js and npm installed, run these commands from the project directory.

```sh
npm install
npm start
```

Then open [the game in your browser](http://localhost:3000).

## Implementation and saves

The frontend uses plain HTML, CSS, and JavaScript. An Express server serves the game and handles collection state, gift draws, and persistent shop interactions through a small HTTP API.

- **Local server.** Progress is saved in `backend/collection.json`. Players connected to the same server share one collection.
- **itch.io build.** The standalone HTML build runs without the Express server and stores progress in the browser using `localStorage`.

The repository includes a placeholder for the final letter. The personal message is kept in a local file excluded from Git.

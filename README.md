# Pokémon Card Lab

A colorful Pokémon TCG companion built with vanilla HTML, CSS, and JavaScript. Browse cards, open random booster packs, and keep a personal collection in your browser.

> Fan-made learning project. Pokémon and Pokémon TCG are trademarks of their respective owners. This project is not affiliated with or endorsed by Nintendo, Game Freak, Creatures, or The Pokémon Company.

## Features

- **Card Explorer** — browse the card catalogue, search by name or card ID, and filter by card category.
- **Booster Lab** — open a virtual booster pack with five random cards.
- **My Collection** — save cards to a personal collection stored in `localStorage`.
- **Card Details** — view additional information and card artwork where available.
- **Responsive interface** — a playful, Pokémon-inspired visual style.

## Built with

- HTML5
- CSS3
- Vanilla JavaScript
- [TCGdex API](https://tcgdex.dev/) for Pokémon TCG card data and artwork

## Run locally

No build tools or package installation are required.

1. Clone or download this repository.
2. Open the project folder in Visual Studio Code.
3. Open `index.html` with the **Live Server** extension, or serve the folder with any static web server.
4. The app will load card data from TCGdex, so an internet connection is required.

## Project structure

```text
pokemon-card-lab/
├── index.html
├── style.css
├── script.js
└── README.md
```

## Data and artwork

Card data and available card images are provided by TCGdex. Some cards may not have artwork available in the source catalogue, so the app only displays cards with an available image.

- API documentation: https://tcgdex.dev/
- API: https://api.tcgdex.net/v2/en

## Notes

- The personal collection is saved in the current browser using `localStorage`.
- Clearing browser site data may clear the saved collection.
- This is a fan-made educational project and is not an official Pokémon product.

# DeckWise

A flashcard study app built with plain HTML, CSS, and JavaScript. No build step, no dependencies. Cards live in `localStorage` and your review session is kept in memory for the page visit.

## Run it

Open `index.html` directly in a browser, or serve the folder:

```bash
cd starter-kit/deckwise
python3 -m http.server 8000
```

Then visit http://localhost:8000

## Features

- Add a card with a front and back
- Study the deck one card at a time
- Click the card (or press Space) to flip
- Previous / next navigation, with wrap-around
- Shuffle the deck
- Reset review order
- Rate a card: Still shaky / Got it / Easy
- Count of cards in the deck

## How it works

- `app.js` stores cards as `{ id, front, back }` in `localStorage` under `deckwise.cards.v1`.
- `buildDeck()` copies the cards into a study queue and tracks an `index`.
- Flipping toggles a CSS 3D `rotateY` transform on `.flashcard`.
- Rating buttons show feedback and advance to the next card (a simple review loop; it does not yet schedule repeats by interval).

## Ideas to extend it

1. Add spaced-repetition scheduling: keep a per-card `nextReview` timestamp and sort the queue by it.
2. Add multiple decks and let users create/rename them.
3. Add a “missed cards” session that repeats cards rated “Again”.
4. Import/export cards as CSV or JSON.
5. Add keyboard shortcuts for rating (1/2/3) and navigation.

## Files

- `index.html` — structure
- `style.css` — layout and 3D flip animation
- `app.js` — state, deck logic, persistence
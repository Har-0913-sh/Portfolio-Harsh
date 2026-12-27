(function () {
  "use strict";

  const STORAGE_KEY = "deckwise.cards.v1";
  const AI_ENDPOINT = "/api/generate";

  let cards = load();
  let deck = [];
  let index = 0;
  let flipped = false;
  let generatedCards = [];

  const deckForm = document.getElementById("deckForm");
  const frontInput = document.getElementById("frontInput");
  const backInput = document.getElementById("backInput");
  const deckSelect = document.getElementById("deckSelect");
  const flashcard = document.getElementById("flashcard");
  const frontText = document.getElementById("frontText");
  const backText = document.getElementById("backText");
  const progressEl = document.getElementById("progress");
  const deckCountEl = document.getElementById("deckCount");
  const feedbackEl = document.getElementById("feedback");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const resetBtn = document.getElementById("resetBtn");

  const aiForm = document.getElementById("aiForm");
  const aiSourceInput = document.getElementById("aiSourceInput");
  const aiCountSelect = document.getElementById("aiCountSelect");
  const aiDifficultySelect = document.getElementById("aiDifficultySelect");
  const aiGenerateBtn = document.getElementById("aiGenerateBtn");
  const aiStatus = document.getElementById("aiStatus");
  const aiResults = document.getElementById("aiResults");
  const aiResultsCount = document.getElementById("aiResultsCount");
  const aiAddAllBtn = document.getElementById("aiAddAllBtn");
  const aiClearResultsBtn = document.getElementById("aiClearResultsBtn");
  const aiList = document.getElementById("aiList");

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
  }

  function renderDeckOptions() {
    deckSelect.innerHTML = "";
    if (cards.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No cards yet";
      deckSelect.appendChild(option);
      deckCountEl.textContent = "0 cards";
      return;
    }

    cards.forEach(function (card, i) {
      const option = document.createElement("option");
      option.value = String(i);
      option.textContent = (card.front.length > 42 ? card.front.slice(0, 42) + "…" : card.front);
      deckSelect.appendChild(option);
    });
    deckCountEl.textContent = cards.length + (cards.length === 1 ? " card" : " cards");
  }

  function buildDeck() {
    if (cards.length === 0) {
      deck = [];
      index = 0;
      return;
    }
    deck = cards.slice().sort(function (a, b) { return a.id - b.id; });
    index = 0;
    flipped = false;
  }

  function renderCard() {
    if (deck.length === 0) {
      frontText.textContent = "No card yet.";
      backText.textContent = "Add a card to start.";
      progressEl.textContent = "0 / 0";
      prevBtn.disabled = true;
      nextBtn.disabled = true;
      flashcard.classList.remove("is-flipped");
      return;
    }

    const card = deck[index];
    frontText.textContent = card.front;
    backText.textContent = card.back;
    progressEl.textContent = (index + 1) + " / " + deck.length;
    flashcard.classList.toggle("is-flipped", flipped);
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === deck.length - 1;
    feedbackEl.textContent = "Rate yourself to build a simple review queue.";
  }

  function nextCard() {
    if (deck.length === 0) return;
    index = (index + 1) % deck.length;
    flipped = false;
    renderCard();
  }

  function prevCard() {
    if (deck.length === 0) return;
    index = (index - 1 + deck.length) % deck.length;
    flipped = false;
    renderCard();
  }

  function flip() {
    if (deck.length === 0) return;
    flipped = !flipped;
    flashcard.classList.toggle("is-flipped", flipped);
  }

  deckForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const front = frontInput.value.trim();
    const back = backInput.value.trim();
    if (!front || !back) return;

    cards.unshift({ id: Date.now(), front: front, back: back });
    save();
    frontInput.value = "";
    backInput.value = "";
    frontInput.focus();
    renderDeckOptions();
    buildDeck();
    renderCard();
  });

  flashcard.addEventListener("click", flip);
  flashcard.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      flip();
    }
  });

  prevBtn.addEventListener("click", prevCard);
  nextBtn.addEventListener("click", nextCard);
  shuffleBtn.addEventListener("click", function () {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = deck[i];
      deck[i] = deck[j];
      deck[j] = temp;
    }
    index = 0;
    flipped = false;
    renderCard();
  });

  resetBtn.addEventListener("click", function () {
    if (!window.confirm("Reset the review order? This does not delete cards.")) return;
    buildDeck();
    renderCard();
  });

  deckSelect.addEventListener("change", function () {
    index = Number(deckSelect.value) || 0;
    flipped = false;
    renderCard();
  });

  document.querySelectorAll(".rate").forEach(function (button) {
    button.addEventListener("click", function () {
      if (deck.length === 0) return;
      const rating = button.dataset.rating;
      feedbackEl.textContent =
        rating === "again" ? "Marked shaky — review this one again soon." :
        rating === "ok" ? "Marked as known — move on." :
        "Marked as easy — good recall.";
      nextCard();
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.target && /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
    if (event.code === "Space") {
      event.preventDefault();
      flip();
    }
  });

  /* ---------- AI card generator (via backend /api/generate) ---------- */
  function setAiStatus(message, type) {
    if (!aiStatus) return;
    aiStatus.textContent = message || "";
    aiStatus.className = "ai-status" + (type ? " is-" + type : "");
  }

  function addCardsToDeck(items) {
    const baseId = Date.now();
    items.forEach(function (item, i) {
      cards.unshift({
        id: baseId + i,
        front: item.question,
        back: item.answer
      });
    });
    save();
    renderDeckOptions();
    buildDeck();
    renderCard();
  }

  function renderGeneratedCards() {
    if (!aiResults || !aiList || !aiResultsCount) return;
    aiList.innerHTML = "";
    if (generatedCards.length === 0) {
      aiResults.hidden = true;
      return;
    }

    aiResults.hidden = false;
    aiResultsCount.textContent =
      generatedCards.length + (generatedCards.length === 1 ? " generated card" : " generated cards");

    generatedCards.forEach(function (item, i) {
      const cardEl = document.createElement("article");
      cardEl.className = "ai-card";

      const qWrap = document.createElement("div");
      qWrap.className = "ai-qa";
      const qLabel = document.createElement("span");
      qLabel.className = "ai-qa-label";
      qLabel.textContent = "Question " + (i + 1);
      const qText = document.createElement("p");
      qText.textContent = item.question;
      qWrap.appendChild(qLabel);
      qWrap.appendChild(qText);

      const aWrap = document.createElement("div");
      aWrap.className = "ai-qa";
      const aLabel = document.createElement("span");
      aLabel.className = "ai-qa-label is-answer";
      aLabel.textContent = "Answer";
      const aText = document.createElement("p");
      aText.textContent = item.answer;
      aWrap.appendChild(aLabel);
      aWrap.appendChild(aText);

      const actions = document.createElement("div");
      actions.className = "ai-card-actions";
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "ghost";
      addBtn.textContent = "Add to deck";
      addBtn.addEventListener("click", function () {
        addCardsToDeck([item]);
        generatedCards.splice(i, 1);
        renderGeneratedCards();
        setAiStatus("Card added to your study deck.", "ok");
      });

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "ghost";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", function () {
        generatedCards.splice(i, 1);
        renderGeneratedCards();
      });

      actions.appendChild(addBtn);
      actions.appendChild(removeBtn);

      cardEl.appendChild(qWrap);
      cardEl.appendChild(aWrap);
      cardEl.appendChild(actions);
      aiList.appendChild(cardEl);
    });
  }

  async function generateFlashcards(sourceText, count, difficulty) {
    if (window.location.protocol === "file:") {
      throw new Error("Start the local server (python3 server.py) and open this page at http://127.0.0.1:8000.");
    }

    const response = await fetch(AI_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sourceText: sourceText,
        count: count,
        difficulty: difficulty
      })
    });

    let data = null;
    try {
      data = await response.json();
    } catch (e) {}

    if (!response.ok) {
      const message =
        data && typeof data.error === "string"
          ? data.error
          : "AI request failed (HTTP " + response.status + "). Make sure python3 server.py is running.";
      throw new Error(message);
    }

    const list = Array.isArray(data && data.cards) ? data.cards : [];
    const valid = list
      .filter(function (c) {
        return c && typeof c.question === "string" && typeof c.answer === "string" &&
          c.question.trim() && c.answer.trim();
      })
      .map(function (c) {
        return { question: c.question.trim(), answer: c.answer.trim() };
      });

    if (valid.length === 0) {
      throw new Error("No valid flashcards were returned. Try rephrasing your input.");
    }
    return valid;
  }

  if (aiForm) {
    aiForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const sourceText = aiSourceInput.value.trim();
      if (!sourceText) {
        setAiStatus("Paste some notes or a topic first.", "error");
        aiSourceInput.focus();
        return;
      }

      const count = Number(aiCountSelect.value) || 5;
      const difficulty = aiDifficultySelect.value || "mixed";

      aiGenerateBtn.disabled = true;
      aiGenerateBtn.textContent = "Generating…";
      setAiStatus("Generating " + count + " Q&A flashcards…", "");

      try {
        generatedCards = await generateFlashcards(sourceText, count, difficulty);
        renderGeneratedCards();
        setAiStatus("Generated " + generatedCards.length + " flashcards. Review them below and add to your deck.", "ok");
      } catch (err) {
        setAiStatus(err && err.message ? err.message : "Could not generate flashcards.", "error");
      } finally {
        aiGenerateBtn.disabled = false;
        aiGenerateBtn.textContent = "Generate Q&A";
      }
    });
  }

  if (aiAddAllBtn) {
    aiAddAllBtn.addEventListener("click", function () {
      if (generatedCards.length === 0) return;
      const added = generatedCards.length;
      addCardsToDeck(generatedCards);
      generatedCards = [];
      renderGeneratedCards();
      setAiStatus("Added " + added + " flashcards to your study deck.", "ok");
    });
  }

  if (aiClearResultsBtn) {
    aiClearResultsBtn.addEventListener("click", function () {
      generatedCards = [];
      renderGeneratedCards();
      setAiStatus("", "");
    });
  }

  renderDeckOptions();
  buildDeck();
  renderCard();
})();
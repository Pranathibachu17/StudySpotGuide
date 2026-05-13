(function () {
  /** @returns {Record<string, number>} counts */
  function readNeeds() {
    const map = {};
    document.querySelectorAll('input[name="need"]:checked').forEach((input) => {
      map[input.value] = (map[input.value] ?? 0) + 1;
    });
    return map;
  }

  /** @returns {string[]} */
  function readFlags() {
    return [...document.querySelectorAll('input[name="flag"]:checked')].map((i) => i.value);
  }

  /**
   * @param {typeof UMD_SPOTS[0]} spot
   * @param {Record<string, number>} n
   */
  function scoreSpot(spot, n) {
    const keys = Object.keys(n);
    const effective =
      keys.length === 0 ? { quiet: 1, solo: 1 } : { ...n };
    let s = 0;
    for (const key of Object.keys(spot.scoreBase)) {
      if (effective[key]) {
        s += spot.scoreBase[key] * Math.min(effective[key], 2);
      }
    }
    return s;
  }

  function dedupeById(pool) {
    const seen = new Set();
    return pool.filter((s) => {
      if (seen.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });
  }

  /** @returns {typeof UMD_SPOTS} */
  function recommend(needsMap) {
    const merged = { ...needsMap };

    /** @type {typeof UMD_SPOTS} */
    let pool = [...UMD_SPOTS];

    if (merged.design) {
      pool = [...pool.sort((a, b) => b.scoreBase.design - a.scoreBase.design)].slice(0, 10);
      pool = dedupeById(pool);
    }
    if (merged.outdoor) {
      const bump = UMD_SPOTS.filter((s) => s.tags.includes("outdoor") || s.scoreBase.outdoor >= 6);
      pool = dedupeById([...bump, ...UMD_SPOTS]);
    }
    if (!Object.keys(merged).length) {
      return ["mckeldin", "hornbake", "stem-lib", "stamp"]
        .map((id) => UMD_SPOTS.find((s) => s.id === id))
        .filter(Boolean);
    }

    const scored = dedupeById(pool).map((spot) => ({ spot, score: scoreSpot(spot, merged) }));
    scored.sort((a, b) => b.score - a.score);
    const picks = [];
    const seen = new Set();
    for (const row of scored) {
      if (seen.has(row.spot.id)) continue;
      seen.add(row.spot.id);
      picks.push(row.spot);
      if (picks.length >= 4) break;
    }
    while (picks.length < 3) {
      const fallback = UMD_SPOTS.find((s) => !seen.has(s.id));
      if (!fallback) break;
      picks.push(fallback);
      seen.add(fallback.id);
    }
    return picks.slice(0, 4);
  }

  function render(spots, { flags, accessibilityOn }) {
    const placeholder = document.getElementById("results-placeholder");
    const cardsWrap = document.getElementById("results-cards");

    placeholder.hidden = true;
    cardsWrap.hidden = false;

    cardsWrap.innerHTML = "";
    const unreasonable = flags.includes("hidden") || flags.includes("marathon");
    if (unreasonable || accessibilityOn) {
      const banner = document.createElement("div");
      banner.className = "banner";
      banner.innerHTML = unreasonable
        ? "<strong>You’ve got agency here.</strong> We’re rooting for sustainable study — not burnout or secrecy. Practical alternatives below; ADS (ads.umd.edu) connects you to accommodations and support."
        : "<strong>Accessibility-aware picks.</strong> If something still doesn’t fit, ADS at ads.umd.edu and McKeldin Tech Desk (2nd floor) are your pros.";
      cardsWrap.appendChild(banner);
    }

    spots.forEach((spot) => {
      const article = document.createElement("article");
      article.className = "card";
      const heading = `<h3>${escapeHtml(spot.spotName)}</h3><span class="badge">${escapeHtml(
        spot.category
      )}</span><p>${escapeHtml(spot.vibes[0])}</p>`;
      const tipList = spot.tips.slice(0, 5).map((t) => `<li>${escapeHtml(t)}</li>`).join("");
      const acc = spot.accessibility
        ? `<div class="acc"><strong>Accessibility:</strong> ${escapeHtml(spot.accessibility)}</div>`
        : "";
      article.innerHTML = `${heading}<ul>${tipList}</ul>${acc}`;
      cardsWrap.appendChild(article);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  document.getElementById("btn-recommend").addEventListener("click", () => {
    const n = readNeeds();
    const flags = readFlags();
    const accessibilityOn = Boolean(n.accessibility);
    const spots = Object.keys(n).length === 0 ? recommend({}) : recommend(n);
    render(spots, { flags, accessibilityOn });
  });

  document.getElementById("btn-sample").addEventListener("click", () => {
    document.querySelectorAll('input[name="need"]').forEach((input) => {
      input.checked = false;
    });
    document.querySelectorAll('input[name="flag"]').forEach((input) => {
      input.checked = false;
    });
    const spots = ["mckeldin", "hornbake", "stem-lib", "stamp"].map((id) =>
      UMD_SPOTS.find((s) => s.id === id)
    );
    render(spots.filter(Boolean), { flags: [], accessibilityOn: false });
  });
})();

/* Personal site: interactions. No dependencies. Every feature checks that its elements exist. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Light / dark theme ---------- */
  const root = document.documentElement;
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const savedTheme = store.get("theme");
  if (savedTheme) root.dataset.theme = savedTheme;

  const toast = (msg) => {
    let t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("is-visible");
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove("is-visible"), 1800);
  };

  const toggleTheme = () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    store.set("theme", next);
    toast(next === "dark" ? "Lights off" : "Lights on");
  };
  $$("[data-theme-btn]").forEach((b) => b.addEventListener("click", toggleTheme));

  /* ---------- Wobbly word: letters sit slightly off, and reshuffle on hover ---------- */
  $$("[data-wiggle]").forEach((el) => {
    const text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    const spans = [...text].map((ch) => {
      const s = document.createElement("span");
      s.textContent = ch === " " ? "\u00a0" : ch;
      s.setAttribute("aria-hidden", "true");
      el.appendChild(s);
      return s;
    });
    const jiggle = () => spans.forEach((s) => {
      const r = (Math.random() * 14 - 7).toFixed(1);
      const y = (Math.random() * 10 - 5).toFixed(1);
      s.style.transform = `translateY(${y}px) rotate(${r}deg)`;
    });
    jiggle();
    if (!reduced) el.addEventListener("pointerenter", jiggle);
  });

  /* ---------- Corner character: blinks at random, eyes follow the cursor, click to talk ---------- */
  const buddy = $("[data-buddy]");
  if (buddy) {
    const btn = $("[data-buddy-btn]", buddy);
    const bubble = $(".bubble", buddy);
    const blink = (twice) => {
      buddy.classList.add("blink");
      setTimeout(() => {
        buddy.classList.remove("blink");
        if (twice) setTimeout(() => blink(false), 160);
      }, 130);
    };
    const loop = () => {
      blink(Math.random() < 0.2);
      setTimeout(loop, 2200 + Math.random() * 3800);
    };
    setTimeout(loop, 1600);

    if (!reduced) {
      let raf = null;
      document.addEventListener("pointermove", (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const r = btn.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width * 0.5);
          const dy = e.clientY - (r.top + r.height * 0.45);
          const d = Math.hypot(dx, dy) || 1;
          buddy.style.setProperty("--ex", ((dx / d) * 2.2).toFixed(2) + "px");
          buddy.style.setProperty("--ey", ((dy / d) * 1.6).toFixed(2) + "px");
          raf = null;
        });
      });
    }

    const setOpen = (open) => {
      bubble.hidden = !open;
      btn.setAttribute("aria-expanded", open);
      if (open) blink(true);
    };
    btn.addEventListener("click", () => setOpen(bubble.hidden));
    $("[data-buddy-close]", buddy)?.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  /* ---------- Confetti ---------- */
  const confetti = (n = 70) => {
    if (reduced) return;
    const wrap = document.createElement("div");
    wrap.className = "confetti";
    const cs = getComputedStyle(root);
    const colors = ["--ink", "--tint-ink", "--muted", "--clay"].map((v) => cs.getPropertyValue(v).trim());
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = colors[i % colors.length];
      p.style.setProperty("--x", (Math.random() * 200 - 100) + "px");
      p.style.setProperty("--rot", (Math.random() * 1080 - 540) + "deg");
      p.style.setProperty("--t", (1.8 + Math.random() * 1.6) + "s");
      p.style.animationDelay = Math.random() * 0.3 + "s";
      if (i % 3 === 0) p.style.borderRadius = "50%";
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 4000);
  };
  window.confetti = confetti;

  /* ---------- Header: scrolled state + mobile menu ---------- */
  const header = $(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const toggle = $(".menu-toggle", header);
    toggle?.addEventListener("click", () => {
      const open = header.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", open);
    });
    $$(".nav-links a, .mobile-menu a", header).forEach((a) => a.addEventListener("click", () => header.classList.remove("menu-open")));
  }

  /* ---------- Rotating word ---------- */
  $$("[data-rotator]").forEach((el) => {
    const words = $$("span", el);
    if (words.length < 2 || reduced) return;
    let i = 0;
    setInterval(() => {
      const cur = words[i];
      cur.classList.remove("is-active");
      cur.classList.add("is-leaving");
      i = (i + 1) % words.length;
      words[i].classList.remove("is-leaving");
      words[i].classList.add("is-active");
      setTimeout(() => cur.classList.remove("is-leaving"), 600);
    }, 2300);
  });

  /* ---------- Hero: pointer-reactive blob + parallax shapes ---------- */
  $$("[data-hero]").forEach((hero) => {
    if (reduced) return;
    let raf = null;
    hero.addEventListener("pointermove", (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        hero.style.setProperty("--mx", (x * 100).toFixed(1));
        hero.style.setProperty("--my", (y * 100).toFixed(1));
        hero.style.setProperty("--px", ((x - 0.5) * 40).toFixed(1));
        hero.style.setProperty("--py", ((y - 0.5) * 40).toFixed(1));
        raf = null;
      });
    });
  });

  /* ---------- Interactive to-do card (home hero) ---------- */
  const todo = $("[data-todo]");
  if (todo) {
    const items = $$("li", todo);
    const foot = $(".todo-foot");
    const msgs = [
      "Go on, tick one off.",
      "One down. Feels good, right?",
      "Momentum. This is what I do all week.",
      "Almost there…",
      "Inbox zero energy. Imagine this every week.",
    ];
    const update = () => {
      const done = items.filter((li) => li.classList.contains("done")).length;
      foot.textContent = msgs[Math.min(done, msgs.length - 1)];
      if (done === items.length) confetti(90);
    };
    items.forEach((li) => {
      li.setAttribute("role", "checkbox");
      li.setAttribute("tabindex", "0");
      li.setAttribute("aria-checked", "false");
      const flip = () => {
        li.classList.toggle("done");
        li.setAttribute("aria-checked", li.classList.contains("done"));
        update();
      };
      li.addEventListener("click", flip);
      li.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } });
    });
    update();
  }

  /* ---------- Tilt cards ---------- */
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    $$("[data-tilt]").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => (card.style.transform = ""));
    });
  }

  /* ---------- Generic single-select chip groups -> panels ---------- */
  $$("[data-picker]").forEach((picker) => {
    const chips = $$("[data-pick]", picker);
    const panels = $$("[data-panel]", picker);
    const select = (key) => {
      chips.forEach((c) => c.setAttribute("aria-pressed", c.dataset.pick === key));
      panels.forEach((p) => p.classList.toggle("is-active", p.dataset.panel === key));
    };
    chips.forEach((c) => c.addEventListener("click", () => select(c.dataset.pick)));
    if (chips[0]) select(chips[0].dataset.pick);
  });

  /* ---------- Tabs ---------- */
  $$("[data-tabs]").forEach((wrap) => {
    const tabs = $$('[role="tab"]', wrap);
    const panels = $$('[role="tabpanel"]', wrap);
    const activate = (tab) => {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p) => p.classList.toggle("is-active", p.id === tab.getAttribute("aria-controls")));
    };
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => activate(t));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
        n.focus(); activate(n);
      });
    });
    if (tabs[0]) activate(tabs[0]);
  });

  /* ---------- Fit finder quiz ---------- */
  const quiz = $("[data-quiz]");
  if (quiz) {
    const steps = $$(".quiz-step", quiz);
    const bar = $(".quiz-progress span", quiz);
    const result = $(".quiz-result", quiz);
    let scores = {}, idx = 0;
    const show = (i) => {
      steps.forEach((s, j) => s.classList.toggle("is-active", j === i));
      bar.style.width = `${(i / steps.length) * 100}%`;
    };
    const finish = () => {
      steps.forEach((s) => s.classList.remove("is-active"));
      bar.style.width = "100%";
      const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
      $$("[data-result]", result).forEach((r) => (r.hidden = r.dataset.result !== best));
      result.hidden = false;
      $$("[data-plan]").forEach((p) => {
        const on = p.dataset.plan === best;
        p.classList.toggle("is-recommended", on);
        $(".badge", p)?.toggleAttribute("hidden", !on);
      });
      confetti();
    };
    $$(".option", quiz).forEach((opt) => {
      opt.addEventListener("click", () => {
        opt.dataset.points.split(",").forEach((pair) => {
          const [k, v] = pair.split(":");
          scores[k] = (scores[k] || 0) + Number(v);
        });
        idx++;
        idx < steps.length ? show(idx) : finish();
      });
    });
    $("[data-quiz-reset]", quiz)?.addEventListener("click", () => {
      scores = {}; idx = 0; result.hidden = true; show(0);
      $$("[data-plan]").forEach((p) => { p.classList.remove("is-recommended"); $(".badge", p)?.setAttribute("hidden", ""); });
    });
    show(0);
  }

  /* ---------- Content filter + search ---------- */
  const lib = $("[data-library]");
  if (lib) {
    const chips = $$("[data-filter]", lib);
    const search = $("[data-search]", lib);
    const posts = $$(".post", lib);
    const empty = $(".empty", lib);
    let type = "all";
    const apply = () => {
      const q = (search?.value || "").trim().toLowerCase();
      let shown = 0;
      posts.forEach((p) => {
        const okType = type === "all" || p.dataset.type === type;
        const okQ = !q || p.textContent.toLowerCase().includes(q);
        const on = okType && okQ;
        p.classList.toggle("is-hidden", !on);
        if (on) shown++;
      });
      empty?.classList.toggle("is-visible", shown === 0);
    };
    chips.forEach((c) => c.addEventListener("click", () => {
      type = c.dataset.filter;
      chips.forEach((x) => x.setAttribute("aria-pressed", x === c));
      apply();
    }));
    search?.addEventListener("input", apply);
    // Allow deep links to a filter, e.g. page.html#filter-name
    const hash = location.hash.replace("#", "");
    const fromHash = chips.find((c) => c.dataset.filter === hash);
    if (fromHash) fromHash.click(); else apply();
  }

  /* ---------- Timeline accordion ---------- */
  $$(".tl-item").forEach((item) => {
    const btn = $(".tl-head", item);
    btn?.addEventListener("click", () => {
      const open = item.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open);
    });
  });

  /* ---------- Flip cards ---------- */
  $$(".flip").forEach((card) => {
    card.addEventListener("click", () => {
      const on = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", on);
    });
  });

  /* ---------- Roll a fact ---------- */
  const dice = $("[data-dice]");
  if (dice) {
    const out = $("[data-fact]");
    const facts = JSON.parse($("#facts")?.textContent || "[]");
    let last = -1;
    dice.addEventListener("click", () => {
      let i;
      do { i = Math.floor(Math.random() * facts.length); } while (facts.length > 1 && i === last);
      last = i;
      dice.classList.remove("rolling"); void dice.offsetWidth; dice.classList.add("rolling");
      out.style.opacity = 0;
      setTimeout(() => { out.textContent = facts[i]; out.style.opacity = 1; }, 250);
    });
  }

  /* ---------- Contact form ---------- */
  const form = $("[data-contact]");
  if (form) {
    const intentInput = $('input[name="intent"]', form);
    const msg = $("textarea", form);
    const status = $(".form-status", form);
    const prompts = {
      "Hire me": "What's on your plate right now? Stage, team size, and the one thing you'd hand off tomorrow if you could.",
      "Content collab": "What are you making, and where would I fit in?",
      "Speaking / podcast": "Tell me about the event or show, the audience, and the date.",
      "Just saying hi": "Hello is a perfectly good reason. What's on your mind?",
    };
    $$("[data-intent]").forEach((chip) => chip.addEventListener("click", () => {
      $$("[data-intent]").forEach((c) => c.setAttribute("aria-pressed", c === chip));
      intentInput.value = chip.dataset.intent;
      msg.placeholder = prompts[chip.dataset.intent] || msg.placeholder;
    }));
    // Preselect from URL, e.g. contact.html?intent=hire
    const pre = new URLSearchParams(location.search).get("intent");
    const map = { hire: "Hire me", content: "Content collab", speaking: "Speaking / podcast", hi: "Just saying hi" };
    const chip = $$("[data-intent]").find((c) => c.dataset.intent === (map[pre] || "Hire me"));
    chip?.click();

    const say = (text, kind) => { status.textContent = text; status.className = `form-status is-visible ${kind}`; };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.action.includes("YOUR_FORM_ID")) {
        say("This form isn't connected yet. Add your Formspree form ID in contact.html (see README) and it will start delivering to your inbox.", "warn");
        return;
      }
      const btn = $('button[type="submit"]', form);
      btn.disabled = true;
      try {
        const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error();
        form.reset();
        say("Got it. I'll reply within two working days.", "ok");
        confetti();
      } catch {
        say("Something went wrong sending that. Please try again, or reach me on LinkedIn.", "warn");
      } finally {
        btn.disabled = false;
      }
    });
  }

  /* ---------- Newsletter (placeholder until wired) ---------- */
  $$("[data-newsletter]").forEach((f) => f.addEventListener("submit", (e) => {
    if (!f.action || f.action.includes("YOUR_NEWSLETTER")) {
      e.preventDefault();
      toast("Newsletter not connected yet (see README)");
    }
  }));

  /* ---------- Carousel arrows ---------- */
  $$("[data-carousel]").forEach((wrap) => {
    const track = $("[data-car-track]", wrap);
    if (!track) return;
    const step = (dir) => {
      const card = track.firstElementChild;
      const w = card ? card.getBoundingClientRect().width + 20 : 300;
      track.scrollBy({ left: dir * w, behavior: reduced ? "auto" : "smooth" });
    };
    $("[data-car-prev]", wrap)?.addEventListener("click", () => step(-1));
    $("[data-car-next]", wrap)?.addEventListener("click", () => step(1));
  });

  /* ---------- Reveal on scroll ---------- */
  const io = "IntersectionObserver" in window && new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach((el) => (io ? io.observe(el) : el.classList.add("is-in")));

  /* ---------- Keyboard shortcuts ---------- */
  const routes = { h: "index.html", r: "resume.html", b: "builds.html", o: "opeds.html", w: "work-with-me.html", s: "resources.html", m: "contact.html" };
  let gPressed = false;
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "t") toggleTheme();
    if (gPressed && routes[e.key]) location.href = routes[e.key];
    gPressed = e.key === "g";
    if (gPressed) setTimeout(() => (gPressed = false), 900);
  });

  /* ---------- Snake plant grows as the pointer comes closer ---------- */
  const plant = $("[data-plant]");
  if (plant) {
    const setGrow = (g) => plant.style.setProperty("--grow", g.toFixed(2));
    const touch = window.matchMedia("(hover: none)").matches;
    if (reduced || touch) {
      // No hover to react to: let it grow once it is on screen.
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { setTimeout(() => setGrow(1), 400); io.disconnect(); } }), { threshold: .4 });
      io.observe(plant);
    } else {
      let raf = 0, last = -1;
      document.addEventListener("pointermove", (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = plant.getBoundingClientRect();
          const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height * .45));
          const g = Math.max(0, Math.min(1, 1 - (d - 70) / 380));
          const q = Math.round(g * 20) / 20; // step so leaves settle rather than jitter
          if (q !== last) { last = q; setGrow(q); }
        });
      }, { passive: true });
    }
  }

  /* ---------- Portrait on the laptop blinks ---------- */
  const face = $("[data-blink]");
  if (face && !reduced) {
    const shut = (twice) => { face.classList.add("blink"); setTimeout(() => { face.classList.remove("blink"); if (twice) setTimeout(() => shut(false), 170); }, 140); };
    const loop = () => { shut(Math.random() < .25); setTimeout(loop, 2400 + Math.random() * 3600); };
    setTimeout(loop, 1800);
  }

  /* ---------- Laptop chart draws itself when visible ---------- */
  const chart = $(".chart");
  if (chart) {
    if (reduced) chart.classList.add("is-on");
    else new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { setTimeout(() => chart.classList.add("is-on"), 500); o.disconnect(); } }), { threshold: .5 }).observe(chart);
  }

  /* ---------- Interactive resume: highlight by skill ---------- */
  const resume = $("[data-resume]");
  if (resume) {
    const chips = $$("[data-skill]", resume);
    const items = $$("[data-skills]", resume);
    const roles = items.filter((i) => i.classList.contains("tl-item"));
    const count = $("[data-resume-count]", resume);
    const pick = (skill) => {
      chips.forEach((c) => c.setAttribute("aria-pressed", c.dataset.skill === skill));
      let n = 0;
      items.forEach((i) => {
        const hit = skill === "all" || i.dataset.skills.split(" ").includes(skill);
        i.classList.toggle("is-dim", !hit);
        i.classList.toggle("is-match", hit && skill !== "all");
        if (hit && i.classList.contains("tl-item")) n++;
      });
      if (count) count.textContent = skill === "all" ? `${roles.length} chapters` : `${n} of ${roles.length} chapters show this`;
    };
    chips.forEach((c) => c.addEventListener("click", () => pick(c.dataset.skill)));
    pick("all");
  }

  /* ---------- Footer year ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
})();

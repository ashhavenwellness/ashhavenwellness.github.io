// Ash Haven Wellness. Plain JavaScript, no libraries. The only network call is the visitor pressing Send.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const canopy = $("[data-canopy]");
  const start = $("[data-start-scene]");
  const roomy = matchMedia("(min-height: 30rem) and (min-width: 22rem)"); // same gate as site.css

  /* ───────── Depth lives in site.css as scroll-driven animations.
     Browsers without them keep the page still, except the two pinned scenes, which are
     read straight from the scroll position here: no smoothing, no momentum. ───────── */
  const native = CSS.supports("animation-timeline: view()");
  let queued = false;
  // 0 to 1 across a pinned scene: lead is how early it begins, share is how much of the pin it uses
  const through = (el, lead, share) => {
    const vh = innerHeight, r = el.getBoundingClientRect();
    return clamp((vh * lead - r.top) / (vh * lead + (r.height - vh) * share), 0, 1);
  };
  function paint() {
    queued = false;
    if (calm.matches) return;
    if (canopy) {
      const t = through(canopy, 0.3, 0.62);
      canopy.style.setProperty("--p", (t * t * (3 - 2 * t)).toFixed(4));
    }
    if (start && roomy.matches) start.style.setProperty("--g", through(start, 0.1, 0.8).toFixed(4));
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  function motion() {
    start?.classList.toggle("is-live", !calm.matches);
    if (native) return;
    start?.classList.toggle("is-var", !calm.matches);
    canopy?.classList.toggle("is-live", !calm.matches);
    if (calm.matches || !roomy.matches) start?.style.removeProperty("--g");
    if (calm.matches) canopy?.style.removeProperty("--p");
    else ask();
  }
  calm.addEventListener("change", motion);
  roomy.addEventListener("change", motion);
  motion();
  if (!native) {
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    addEventListener("load", ask);
  }

  /* ───────── Header and phone dock ───────── */
  const header = $("[data-header]");
  const dock = $("[data-dock]");
  const watch = (el, opts, fn) => el && new IntersectionObserver((es) => fn(es[es.length - 1]), opts).observe(el);
  let heroSeen = true, contactSeen = false;
  const dockState = () => {
    const up = !heroSeen && !contactSeen;
    dock?.classList.toggle("is-up", up);
    header?.classList.toggle("has-dock", up);
  };
  const stuck = () => header?.classList.toggle("is-stuck", scrollY > 24);
  addEventListener("scroll", stuck, { passive: true });
  stuck();
  watch($(".hero .actions"), { rootMargin: "-72px 0px 0px" }, (e) => { heroSeen = e.isIntersecting; dockState(); });
  watch($("#contact"), { rootMargin: "0px 0px -35%" }, (e) => { contactSeen = e.isIntersecting || e.boundingClientRect.top < 0; dockState(); });
  const dark = new Set();
  for (const s of [canopy, $("#contact")]) {
    watch(s, { rootMargin: "-40px 0px -94% 0px" }, (e) => {
      if (e.isIntersecting) dark.add(s); else dark.delete(s);
      header?.classList.toggle("is-dark", dark.size > 0);
    });
  }

  // The menu opens, closes, and handles Escape natively; this closes it after a link or a tap outside the panel.
  const menu = $("#menu");
  // While it is open the page behind it is inert, so keyboard and screen-reader users stay inside it.
  const behind = $$(".skip, header, main, footer, .dock");
  menu?.addEventListener("beforetoggle", (e) => { if (e.newState === "closed") for (const el of behind) el.inert = false; });
  menu?.addEventListener("toggle", (e) => { if (e.newState === "open") for (const el of behind) el.inert = true; });
  menu?.addEventListener("click", (e) => { if (e.target === menu || e.target.closest("a")) menu.hidePopover?.(); });
  matchMedia("(min-width: 64rem)").addEventListener("change", () => { if (menu?.matches(":popover-open")) menu.hidePopover(); });

  /* ───────── A ghost pointer taps one statement, then untaps it, once ─────────
     Only a drawing: nothing is selected, announced, or added to the email. It lasts under four seconds,
     never runs with reduced motion, and gives way the moment someone taps or tabs into the list. */
  const board = $("[data-topics]");
  const ghost = $("[data-ghost]");
  const sample = $("[data-topic='feeling behind everyone else']");
  if (board && ghost && sample && ghost.animate) {
    let state = "idle", run = null, soon = 0, steps = [];
    const stop = (done) => {
      clearTimeout(soon);
      steps.forEach(clearTimeout);
      steps = [];
      run?.cancel();
      sample.classList.remove("is-demo");
      ghost.classList.remove("is-down");
      state = done ? "done" : "idle";
    };
    const at = (ms, fn) => steps.push(setTimeout(fn, ms));
    const press = (ms, on) => {
      at(ms, () => ghost.classList.add("is-down"));
      at(ms + 130, () => sample.classList.toggle("is-demo", on));
      at(ms + 330, () => ghost.classList.remove("is-down"));
    };
    const play = () => {
      if (state !== "idle" || calm.matches || document.hidden || board.querySelector("[aria-pressed='true']")) return;
      state = "playing";
      const r = sample.getBoundingClientRect(), o = ghost.offsetParent.getBoundingClientRect();
      const x = r.left - o.left + Math.min(r.width * 0.5, 250), y = r.top - o.top + r.height * 0.56;
      const spot = `translate(${x}px, ${y}px)`, away = `translate(${x + Math.min(90, r.width * 0.2)}px, ${y + 130}px)`;
      const glide = "cubic-bezier(.35, 0, .15, 1)";
      run = ghost.animate([
        { transform: away, opacity: 0, offset: 0 },
        { transform: away, opacity: 1, offset: 0.07, easing: glide },
        { transform: spot, opacity: 1, offset: 0.34 },
        { transform: spot, opacity: 1, offset: 0.84, easing: glide },
        { transform: away, opacity: 0, offset: 1 },
      ], { duration: 3900, fill: "both" });
      press(1400, true);
      press(2850, false);
      at(3900, () => stop(true));
    };
    let inView = false;
    const consider = () => {
      clearTimeout(soon);
      if (state === "done") return;
      if (inView && !document.hidden) soon = setTimeout(play, 700);
      else if (state === "playing") stop(false);
    };
    watch(sample, { rootMargin: "-18% 0px -30% 0px", threshold: 1 }, (e) => { inView = e.isIntersecting; consider(); });
    document.addEventListener("visibilitychange", consider);
    board.addEventListener("pointerdown", () => stop(true));
    board.addEventListener("focusin", () => stop(true));
  }

  /* ───────── The half-written email ───────── */
  const builder = $("[data-builder]");
  const msg = $("[data-msg]");
  if (builder && msg) {
    const send = $("[data-send]");
    const address = send.getAttribute("href").replace(/^mailto:|\?.*$/g, "");
    const off = $("[data-letter]")?.dataset.to === "off"; // the shareable preview: nothing may reach Amanda
    const reset = $("[data-reset]");
    const copied = $("[data-copied]");
    const paySel = $("[data-pay]");
    const planGroup = $("[data-pay-plans]");
    const chipBox = $("[data-topic-chips]");
    const startLabel = $("[data-start-label]");
    const startText = startLabel?.textContent;
    const restore = $("[data-restore]");
    const blankBtn = $("[data-blank]");
    const picked = new Set();
    let edited = false;
    let unsure = false; // set by the "send exactly that" leaf in the questions
    let mine = ""; // the visitor's own words, kept safe if that leaf replaces them
    let changed = () => {}; // set by Send below

    const topics = $$("[data-topics] button").map((button) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      const span = document.createElement("span");
      input.type = "checkbox";
      input.name = "topic";
      span.textContent = button.dataset.topic.replace(/^./, (c) => c.toUpperCase()).replace("myself", "yourself");
      label.append(input, span);
      chipBox.append(label);
      const topic = { me: button.dataset.topic, them: button.dataset.topicThem || button.dataset.topic, button, input };
      button.addEventListener("click", () => toggle(topic, !picked.has(topic)));
      input.addEventListener("change", () => toggle(topic, input.checked));
      return topic;
    });

    for (const li of $$("#plan-list li")) {
      const o = document.createElement("option");
      o.value = "plan:" + li.textContent.trim();
      o.textContent = li.textContent.trim();
      planGroup.append(o);
    }

    function toggle(topic, on) {
      on ? picked.add(topic) : picked.delete(topic);
      topic.button.setAttribute("aria-pressed", String(on));
      topic.input.checked = on;
      if (startLabel) startLabel.textContent = picked.size ? "Put this in an email" : startText;
      write();
    }

    const list = (a) => a.length < 2 ? a.join("") : a.length === 2 ? a.join(" and ") : a.slice(0, -1).join(", ") + ", and " + a[a.length - 1];

    function compose() {
      const teen = builder.elements.who.value === "teen";
      const meet = builder.elements.meet.value;
      const pay = paySel.value;
      const name = $("[data-first]").value.trim();
      const on = topics.filter((t) => picked.has(t));
      const lines = ["Hi Amanda,", ""];
      const found = unsure ? "I found you through your website. I don’t really know what to say, but " : "I found you through your website and ";
      lines.push(found + (teen ? "I’m looking for a therapist for my teen or young adult." : "I’d like to talk about starting therapy."));
      if (on.length) lines.push("", teen
        ? `Lately they’ve been dealing with ${list(on.map((t) => t.them))}.`
        : `Lately I’ve been dealing with ${list(on.map((t) => t.me))}.`);
      const extra = [];
      const us = teen ? "We’d" : "I’d";
      if (meet) extra.push(meet.startsWith("both") ? `${us} like a mix of in-person and online sessions.` : `${us} prefer to meet ${meet}.`);
      if (pay === "self") extra.push(teen ? "We’d be paying on our own." : "I’d be paying on my own.");
      else if (pay === "sliding") extra.push("Could you tell me about your sliding scale?");
      else if (pay === "other") extra.push("Could you tell me how out-of-network insurance works with you?");
      else if (pay.startsWith("plan:")) extra.push(`${teen ? "We’re" : "I’m"} hoping to use ${pay.slice(5)}.`);
      if (extra.length) lines.push("", extra.join(" "));
      lines.push("", "Do you have any openings?", "", name ? `Thank you!\n${name}` : "Thank you!");
      return lines.join("\n");
    }

    function link() {
      if (off) return;
      send.href = `mailto:${address}?subject=${encodeURIComponent("NEW INTAKE INQUIRY [WEB FORM]")}&body=${encodeURIComponent(msg.value.replace(/\r?\n/g, "\r\n"))}`;
    }

    function write() {
      if (!edited) msg.value = compose();
      reset.hidden = !edited && !unsure;
      restore.hidden = !mine;
      blankBtn.hidden = edited; // once the words are theirs, the way back is "Start over from my answers"
      copied.textContent = "";
      changed();
      link();
    }

    builder.addEventListener("submit", (e) => e.preventDefault());
    builder.addEventListener("input", (e) => { if (e.target.name !== "topic") write(); });
    msg.addEventListener("input", () => { edited = true; reset.hidden = false; blankBtn.hidden = true; link(); });

    // writing from scratch: the answers stop shaping the message until "Start over from my answers"
    const blank = () => { edited = true; unsure = false; msg.value = ""; write(); };
    blankBtn.addEventListener("click", () => { blank(); msg.focus(); });
    $("[data-write-own]")?.addEventListener("click", () => {
      if (!edited) blank(); // never clears words the visitor has typed
      (matchMedia("(min-width: 60rem)").matches ? $("#contact") : letter).scrollIntoView();
      msg.focus({ preventScroll: true });
    });
    reset.addEventListener("click", () => { edited = unsure = false; mine = ""; write(); msg.focus(); });
    restore.addEventListener("click", () => { msg.value = mine; mine = ""; edited = true; unsure = false; write(); msg.focus(); });

    $("[data-say-unsure]")?.addEventListener("click", (e) => {
      e.preventDefault();
      if (edited) mine = msg.value;
      edited = false;
      unsure = true;
      write();
      copied.textContent = "Your message is filled in. Send it as it is, or change anything.";
      // side by side on wide screens; on a phone the message sits below the choices, so go straight to it
      (matchMedia("(min-width: 60rem)").matches ? $("#contact") : letter).scrollIntoView();
      if (e.detail === 0) msg.focus({ preventScroll: true }); // keyboard and screen-reader users land in the message
      letter.classList.remove("is-filled");
      void letter.offsetWidth;
      letter.classList.add("is-filled");
    });
    if (off) send.addEventListener("click", (e) => {
      e.preventDefault();
      copied.textContent = "Email is switched off in this preview. Nothing was sent.";
    });
    $("[data-copy]").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(msg.value);
        copied.textContent = "Copied.";
      } catch {
        msg.focus();
        msg.select();
        copied.textContent = "Selected and ready to copy.";
      }
    });

    /* ───────── Send ───────── */
    const letter = $("[data-letter]");
    letter.addEventListener("submit", (e) => e.preventDefault());
    if (letter.dataset.to) {
      const page = $("[data-compose]"), sent = $("[data-sent]"), go = $("[data-go]"), problem = $("[data-problem]");
      const email = $("[data-email]"), phone = $("[data-phone]"), first = $("[data-first]");
      const goText = go.textContent;
      let ticket = ""; // the same words keep the same ticket, so pressing Send twice delivers once
      let busy = false;

      // the same rules as delivery/Code.gs
      const EMAIL = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;
      // a US number: 10 digits (a leading 1 is fine), and neither the area code nor the next three start with 0 or 1
      const usPhone = (p) => {
        if (/[^\d\s().+-]/.test(p)) return "";
        const d = p.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
        return /^[2-9]\d\d[2-9]\d{6}$/.test(d) ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : "";
      };
      const says = new Map([
        [email, "Enter an email like name@example.com."],
        [phone, "Enter 10 digits, like 610-555-0123."],
      ]);
      const valid = (f) => {
        const v = f.value.trim();
        return !v || (f === email ? EMAIL.test(v) : usPhone(v) !== "");
      };
      const flag = (f, on) => {
        f.parentElement.querySelector("[data-field-problem]").textContent = on ? says.get(f) : "";
        on ? f.setAttribute("aria-invalid", "true") : f.removeAttribute("aria-invalid");
      };
      // a field is checked when the visitor leaves it, not while they are still typing
      for (const f of [email, phone]) {
        f.addEventListener("change", () => {
          f.value = f === phone ? usPhone(f.value) || f.value.trim() : f.value.trim();
          flag(f, !valid(f));
        });
        f.addEventListener("input", () => { if (f.hasAttribute("aria-invalid")) flag(f, false); });
      }

      let blamed = null; // the field a message under the form points at
      const firstProblem = () => {
        if (!msg.value.trim()) return [msg, "Write a line or two first."];
        if (!email.value.trim() && !phone.value.trim()) return [email, "Add an email or a phone number so Amanda can reply."];
      };
      const clear = () => {
        problem.textContent = "";
        blamed?.removeAttribute("aria-invalid");
        blamed = null;
      };
      const working = (on) => {
        busy = on;
        go.setAttribute("aria-disabled", String(on));
        go.textContent = on ? "Sending…" : goText;
        for (const f of [msg, email, phone]) f.readOnly = on;
      };
      const show = (done) => {
        page.hidden = done;
        sent.hidden = !done;
      };
      changed = () => { ticket = ""; clear(); if (!sent.hidden) show(false); };
      letter.addEventListener("input", changed);

      letter.addEventListener("submit", async () => {
        if (busy) return;
        clear();
        const bad = firstProblem();
        if (bad) {
          problem.textContent = bad[1];
          blamed = bad[0];
          blamed.setAttribute("aria-invalid", "true");
          blamed.focus();
          return;
        }
        const wrong = [email, phone].filter((f) => !valid(f));
        for (const f of [email, phone]) flag(f, wrong.includes(f));
        if (wrong.length) {
          wrong[0].focus(); // its note under the field says what to fix
          return;
        }
        if (phone.value.trim()) phone.value = usPhone(phone.value);
        if (off) {
          problem.textContent = "Sending is switched off in this preview, so nothing was sent.";
          go.focus();
          return;
        }
        ticket ||= crypto.randomUUID();
        const note = { id: ticket, name: first.value.trim(), email: email.value.trim(), phone: phone.value.trim(), message: msg.value };
        working(true);
        let ok = false;
        try {
          const r = await fetch(letter.dataset.to, {
            method: "POST",
            body: JSON.stringify(note), // sent as plain text: Google's scripts refuse the extra request a JSON type triggers
            credentials: "omit",
            referrerPolicy: "no-referrer",
            cache: "no-store",
            signal: AbortSignal.timeout(25000),
          });
          ok = (await r.json()).ok === true;
        } catch { /* offline, blocked, or too slow: all handled below */ }
        working(false);
        if (!ok) {
          problem.textContent = "That didn’t go through. Your message is still here, so you can try again or use your own email instead.";
          go.focus();
          return;
        }
        // nothing stays on the screen of a shared computer
        builder.reset();
        for (const t of [...picked]) toggle(t, false);
        email.value = phone.value = mine = "";
        edited = unsure = false;
        write();
        $("[data-sent-to]").textContent = note.email || note.phone;
        $("[data-sent-to]").classList.toggle("nowrap", !note.email);
        show(true);
        sent.focus();
        document.dispatchEvent(new Event("ash:sent")); // counted by analytics.js when it is loaded; carries nothing
      });
      $("[data-again]").addEventListener("click", () => { show(false); msg.focus(); });
    }

    /* ───────── Insurance check ───────── */
    const plan = $("#plan");
    const planList = $("#plan-list");
    const result = $("#plan-result");
    const words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
    const rows = $$("li", planList).map((li) => {
      const name = li.textContent.trim();
      const own = words(name + " " + name.replace(/([a-z])([A-Z])/g, "$1 $2"));
      return { li, name, own, all: own.concat(words(li.dataset.also)) };
    });
    const el = (tag, cls, text) => { const n = document.createElement(tag); n.className = cls; n.textContent = text; return n; };

    // a plan picked from the search answer or straight from the list goes into the email
    const choose = (name, e) => {
      paySel.value = "plan:" + name;
      write();
      $("#contact").scrollIntoView();
      if (e.detail === 0) paySel.focus({ preventScroll: true }); // keyboard and screen-reader users land on the choice
    };
    for (const r of rows) {
      const b = el("button", "plan-pick", r.name);
      b.type = "button";
      b.setAttribute("aria-describedby", "plan-tip");
      b.addEventListener("click", (e) => choose(r.name, e));
      r.li.replaceChildren(b);
    }

    plan.addEventListener("input", () => {
      const q = words(plan.value);
      const find = (key) => rows.filter((r) => q.every((w) => r[key].some((h) => h.startsWith(w))));
      const short = plan.value.trim().length < 2;
      const named = short ? [] : find("own"); // the plan as listed
      const related = short || named.length ? [] : find("all"); // same family, not named on the list
      const hits = named.length ? named : related;
      planList.classList.toggle("is-filtered", hits.length > 0);
      for (const r of rows) r.li.classList.toggle("hit", hits.includes(r));
      result.replaceChildren();
      if (short) return;
      const box = document.createElement("div");
      if (hits.length) {
        const many = hits.length > 1;
        box.append(
          el("p", "yes", named.length
            ? (many ? "Yes. Which one is yours?" : `Yes, ${hits[0].name} is on Amanda’s list.`)
            : (many ? "These are the closest matches on Amanda’s list." : `The closest match on Amanda’s list is ${hits[0].name}.`)),
          el("p", "note", named.length
            ? "Coverage varies from plan to plan, so confirm your benefits before the first session."
            : "Ask Amanda to confirm that your plan is included."));
        const row = el("div", "picks", "");
        for (const h of hits) {
          const b = el("button", "btn btn-small" + (many ? " btn-line" : ""), many ? h.name : "Add it to my email");
          b.type = "button";
          b.addEventListener("click", (e) => choose(h.name, e));
          row.append(b);
        }
        box.append(row);
      } else {
        box.append(el("p", "note", "That one isn’t on the list. Amanda also sees out-of-network clients, so it’s worth asking."));
      }
      result.append(box);
    });

    write();
  }
})();

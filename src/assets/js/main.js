// The site's one script, after the Adesnik Lab's.

// The menu button on narrow screens. The menu also closes when a link is
// followed, on a tap outside it (#94) and when keyboard focus moves on past
// it and its button, so it never stays in the way or hides where Tab goes.
(function () {
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.getElementById("primary-nav");
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  toggle.addEventListener("click", function () {
    setOpen(!nav.classList.contains("is-open"));
  });

  nav.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false);
  });

  // pointerdown, not click: iOS Safari sends no click for a tap on plain text.
  document.addEventListener("pointerdown", function (event) {
    if (!nav.classList.contains("is-open")) return;
    if (nav.contains(event.target) || toggle.contains(event.target)) return;
    setOpen(false);
  });

  // Focus that leaves for nowhere, as when the visitor switches windows,
  // keeps the menu open: they come back to it as they left it.
  function closeIfFocusLeaves(event) {
    const next = event.relatedTarget;
    if (!next || nav.contains(next) || toggle.contains(next)) return;
    setOpen(false);
  }
  nav.addEventListener("focusout", closeIfFocusLeaves);
  toggle.addEventListener("focusout", closeIfFocusLeaves);
})();

// The Publications search narrows the list as the visitor types. Without
// JavaScript the page lists every Publication. A row matches when each typed word is in its title, authors, venue or
// year, so "smith 2024" finds Smith's Publications of 2024.
(function () {
  const filter = document.querySelector("[data-pub-filter]");
  if (!filter) return;
  const input = filter.querySelector("input");
  const count = filter.querySelector("[data-pub-count]");
  const empty = document.querySelector("[data-pub-empty]");
  const rows = Array.from(document.querySelectorAll(".pub[data-search]"));
  const sections = Array.from(document.querySelectorAll("[data-pub-section]"));
  const totalLabel = rows.length + (rows.length === 1 ? " publication" : " publications");

  function update() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    rows.forEach(function (row) {
      const match = words.every(function (word) {
        return row.dataset.search.includes(word);
      });
      row.hidden = !match;
      if (match) shown++;
    });
    sections.forEach(function (section) {
      section.hidden = !section.querySelector(".pub:not([hidden])");
    });
    empty.hidden = shown > 0;
    count.textContent = words.length ? shown + " of " + totalLabel : totalLabel;
  }

  input.addEventListener("input", update);
  update();
})();

// Parallax, after Adesnik's: a banner photo ([data-parallax]) moves down at a
// fraction of the scroll, so the page scrolls over it more slowly. It is off
// on narrow screens, where the banner is short and the effect is lost, and
// when the system asks for reduced motion: CSS cannot stop a transform set
// here, so this checks for itself.
(function () {
  const photos = document.querySelectorAll("[data-parallax]");
  if (!photos.length) return;
  const motionAllowed = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const wide = window.matchMedia("(min-width: 761px)");
  let active = false;
  let ticking = false;

  function update() {
    ticking = false;
    // A resize queues a frame before the browser reports that the screen is
    // now narrow, and that frame must not undo evaluate()'s reset.
    if (!active) return;
    photos.forEach(function (photo) {
      const banner = photo.parentElement.getBoundingClientRect();
      if (banner.bottom < 0 || banner.top > window.innerHeight) return;
      const speed = parseFloat(photo.dataset.parallaxSpeed || "0.25");
      photo.style.transform = "translate3d(0," + (-banner.top * speed).toFixed(1) + "px,0)";
    });
  }
  function onScroll() {
    if (active && !ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }
  function evaluate() {
    active = motionAllowed.matches && wide.matches;
    if (active) {
      update();
    } else {
      photos.forEach(function (photo) {
        photo.style.transform = "";
      });
    }
  }

  motionAllowed.addEventListener("change", evaluate);
  wide.addEventListener("change", evaluate);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  evaluate();
})();

// Home's Upcoming Events band, and the Upcoming Events at the head of News,
// list the Events still to come when the site was built, but the site is
// rebuilt only on a push. So once an Event's date has passed on the visitor's
// calendar, it leaves the band, and on News moves to the top of Past News,
// where the newest come first; a band or group left with no Event leaves too.
// An Event dated by its month alone stays until the month ends. This runs
// before reveal-on-scroll, so a moved Event is revealed where it now stands.
(function () {
  const groups = document.querySelectorAll("[data-upcoming-events]");
  if (!groups.length) return;
  const past = document.querySelector("[data-past-news]");
  const now = new Date();
  const pad = function (number) {
    return String(number).padStart(2, "0");
  };
  const today = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  groups.forEach(function (group) {
    // Soonest first, each passed Event put on top of the one before it, so
    // the latest ends on top.
    group.querySelectorAll("li").forEach(function (event) {
      const date = event.querySelector("time").getAttribute("datetime");
      if (date >= today.slice(0, date.length)) return;
      if (past) {
        past.querySelector("ul").prepend(event);
        past.hidden = false;
      } else {
        event.remove();
      }
    });
    if (!group.querySelector("li")) group.remove();
  });
})();

// Reveal-on-scroll. Elements tagged [data-reveal] start hidden in CSS (only
// with html.js and motion allowed) and fade in as they enter the window, with
// a small stagger so a row of them cascades.
(function () {
  const revealed = document.querySelectorAll("[data-reveal]");
  if (!revealed.length) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealed.forEach(function (element) {
      element.classList.add("is-visible");
    });
    return;
  }
  const observer = new IntersectionObserver(
    function (entries) {
      let order = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.style.transitionDelay = Math.min(order++ * 70, 420) + "ms";
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealed.forEach(function (element) {
    observer.observe(element);
  });
})();

// Links to other sites open in a new tab, so the lab's site stays open behind
// them. rel="noopener noreferrer" keeps the other site from reaching back into
// this tab or learning which page sent the visitor.
(function () {
  document.querySelectorAll("a[href]").forEach(function (link) {
    const external = /^https?:$/.test(link.protocol) && link.origin !== window.location.origin;
    if (external) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
  });
})();

// The sticky header shrinks after a small scroll, giving the page more room
// once the visitor is reading, while the menu stays in reach.
(function () {
  const header = document.querySelector("[data-header]");
  if (!header) return;
  let ticking = false;
  function update() {
    ticking = false;
    header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
})();

// Home's banner: a network of AI agents passing messages along the links
// between them, in place of Adesnik's neuron field. It keeps Adesnik's
// structure: the network is built once from a fixed seed, so every visit shows
// the same one; a loop then moves the messages, pausing while the banner is
// out of view; and the system's reduced-motion setting gets one still frame.
// As Adesnik's neurons fire under the mouse, an agent pointed at lights up and
// messages its neighbours. The colours are in styles.css (.hero__network).
(function () {
  const svg = document.getElementById("agent-network");
  if (!svg) return;

  // The settings. Distances are in the viewBox's units: 1200 across, 700 down.
  const WIDTH = 1200;
  const HEIGHT = 700;
  const AGENTS = 64; // the agents that talk
  const BACKGROUND_AGENTS = 90; // dim and blurred behind them, for depth
  const AGENT_SIZE = [3.4, 5.8]; // an agent's radius, at least and at most
  const HUBS = 6; // the best-connected agents, drawn larger
  const HUB_SIZE = 7;
  const SPEED = 110; // how far a message travels in a second
  const SHORTEST_HOP = 1.1; // seconds, so a message on a short link is still seen
  const TRAIL = 26; // the length of the streak behind a message
  const PULSE = 1.6; // seconds an agent glows after sending or receiving
  const LINK_GLOW = 0.58; // a link's opacity while it carries a message
  const LINK_FADE = 1.4; // seconds a link takes to fade back after one
  const MIN_TRAVELLING = 3; // messages always on their way, at least
  const MAX_MESSAGES = 28; // messages on their way at once, at most
  const NEW_CONVERSATION = [1, 2.2]; // seconds between new conversations
  const ANSWER_DELAY = [0.25, 0.9]; // seconds an agent takes to answer
  const MAX_HOPS = 4; // a conversation passes a message on at most this often
  const RELAY_CHANCE = 0.7; // that a receiver answers or passes the message on
  const REPLY_CHANCE = 0.3; // that it answers the sender rather than another agent
  const BRANCH_CHANCE = 0.15; // that it also copies in a third agent
  const WARM_UP = 6; // seconds run before the first frame, so it opens mid-conversation
  const HOVER_REACH = 12; // how near the mouse must come to an agent's edge to point at it
  const TOUCH_REACH = 26; // the same for a finger, which is less precise
  const HOVER_REPEAT = 1.5; // seconds between an agent's messages while pointed at
  const TAP_GLOW = 900; // milliseconds a tapped agent stays lit
  // Where the banner's text sits on a wide screen, from the label above the
  // lab's name down. Few agents go there, so the network surrounds the text
  // rather than running under it.
  const TEXT = { right: 640, top: 140, bottom: 530 };

  // Adesnik's seeded random numbers (mulberry32): one seed always gives the
  // same sequence. The layout and the conversations each have their own, so
  // the network looks the same however the conversations go.
  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const layoutRandom = mulberry32(61);
  const talkRandom = mulberry32(133);
  const between = (random, range) => range[0] + random() * (range[1] - range[0]);
  const pick = (random, list) => list[Math.floor(random() * list.length)];
  const round = (n) => Math.round(n * 10) / 10;
  const smooth = (t) => t * t * (3 - 2 * t);
  const tone = () => (layoutRandom() < 0.62 ? "violet" : "teal");
  // The point a fraction `t` of the way from one point to another.
  const pointAt = (from, to, t) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
  const circle = (attributes, point, r) =>
    "<circle" + attributes + ' cx="' + round(point.x) + '" cy="' + round(point.y) + '" r="' + round(r) + '"/>';

  // `count` points at least `gap` apart. `rightward` gathers them to the
  // right; `textChance` is the chance of keeping one that falls behind the text.
  function scatter(count, gap, rightward, textChance) {
    const points = [];
    for (let tries = 0; points.length < count && tries < count * 400; tries++) {
      const u = layoutRandom();
      const x = 40 + (rightward ? Math.pow(u, 0.62) : u) * (WIDTH - 80);
      const y = 40 + layoutRandom() * (HEIGHT - 80);
      const behindText = x < TEXT.right && y > TEXT.top && y < TEXT.bottom;
      if (behindText && layoutRandom() > textChance) continue;
      if (points.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < gap * gap)) continue;
      points.push({ x, y });
    }
    return points;
  }

  // The links between points, as pairs of their places in the list: a minimum
  // spanning tree, so every agent can reach every other, plus some links to
  // near neighbours, which close loops so it reads as a network, not a tree.
  function connect(points, extraChance, reach) {
    const pairs = [];
    const linked = new Set();
    const key = (a, b) => (a < b ? a + "-" + b : b + "-" + a);
    const distance2 = (a, b) => (points[a].x - points[b].x) ** 2 + (points[a].y - points[b].y) ** 2;
    function add(a, b) {
      linked.add(key(a, b));
      pairs.push({ a, b });
    }
    const inTree = [0];
    while (inTree.length < points.length) {
      let best = null;
      for (const a of inTree) {
        for (let b = 0; b < points.length; b++) {
          if (inTree.includes(b)) continue;
          const d = distance2(a, b);
          if (!best || d < best.d) best = { a, b, d };
        }
      }
      add(best.a, best.b);
      inTree.push(best.b);
    }
    points.forEach(function (_, a) {
      let nearest = -1;
      for (let b = 0; b < points.length; b++) {
        if (b === a || linked.has(key(a, b))) continue;
        if (nearest < 0 || distance2(a, b) < distance2(a, nearest)) nearest = b;
      }
      if (nearest >= 0 && distance2(a, nearest) < reach * reach && layoutRandom() < extraChance) add(a, nearest);
    });
    return pairs;
  }

  // The background network never changes, so it is drawn once, blurred, as
  // one path for all its links.
  const background = scatter(BACKGROUND_AGENTS, 34, false, 1);
  const backgroundLinks = connect(background, 0.3, 160).map(function ({ a, b }) {
    const [from, to] = [background[a], background[b]];
    return "M" + round(from.x) + "," + round(from.y) + "L" + round(to.x) + "," + round(to.y);
  });
  let markup =
    '<defs><filter id="network-blur" x="-5%" y="-5%" width="110%" height="110%">' +
    '<feGaussianBlur stdDeviation="1.8"/></filter></defs>' +
    '<g class="network__far" filter="url(#network-blur)">' +
    '<path class="link" d="' + backgroundLinks.join("") + '"/>' +
    background.map((p) => circle(' class="agent ' + tone() + '"', p, between(layoutRandom, [1.6, 3]))).join("") +
    "</g>";

  // The agents that talk, in front. Only their shapes are ever redrawn.
  const agents = scatter(AGENTS, 62, false, 0.06).map(function (p) {
    const r = between(layoutRandom, AGENT_SIZE);
    return { x: p.x, y: p.y, r, tone: tone(), links: new Map(), pulseStart: -Infinity, pulseSize: 0 };
  });
  const links = connect(agents, 0.45, 190).map(function ({ a, b }) {
    const link = { a: agents[a], b: agents[b], lastUsed: -Infinity };
    link.length = Math.hypot(link.a.x - link.b.x, link.a.y - link.b.y);
    link.a.links.set(link.b, link);
    link.b.links.set(link.a, link);
    return link;
  });
  agents
    .slice()
    .sort((p, q) => q.links.size - p.links.size)
    .slice(0, HUBS)
    .forEach(function (hub) {
      hub.r = HUB_SIZE;
    });

  markup += '<g class="network__near"><g>';
  links.forEach(function ({ a, b }) {
    markup += '<line class="link" x1="' + round(a.x) + '" y1="' + round(a.y);
    markup += '" x2="' + round(b.x) + '" y2="' + round(b.y) + '"/>';
  });
  markup += "</g><g>";
  agents.forEach(function (agent) {
    markup += circle(' class="halo ' + agent.tone + '" opacity="0"', agent, agent.r);
  });
  markup += "</g><g>";
  agents.forEach(function (agent) {
    const ring = circle(' class="agent__ring"', agent, agent.r + 4);
    markup += '<g class="agent ' + agent.tone + '" data-agent>' + ring + circle("", agent, agent.r) + "</g>";
  });
  markup += "</g><g>";
  for (let i = 0; i < MAX_MESSAGES; i++) {
    markup +=
      '<g class="message" visibility="hidden"><line class="message__trail"/>' +
      '<circle class="message__glow" r="6"/><circle class="message__head" r="2.4"/></g>';
  }
  markup += "</g></g>";
  svg.innerHTML = markup;

  const linkShapes = svg.querySelectorAll(".network__near .link");
  links.forEach(function (link, i) {
    link.shape = linkShapes[i];
  });
  // A glowing link brightens from, and fades back to, its opacity in styles.css.
  const linkRest = parseFloat(getComputedStyle(linkShapes[0]).strokeOpacity) || 0;
  const haloShapes = svg.querySelectorAll(".halo");
  const agentShapes = svg.querySelectorAll("[data-agent]");
  agents.forEach(function (agent, i) {
    agent.halo = haloShapes[i];
    agent.shape = agentShapes[i];
  });
  // The message shapes are made once and reused, so a long visit never grows the page.
  const idleShapes = Array.from(svg.querySelectorAll(".message")).map(function (group) {
    return {
      group,
      trail: group.querySelector(".message__trail"),
      glow: group.querySelector(".message__glow"),
      head: group.querySelector(".message__head"),
    };
  });

  const travelling = []; // messages on their way: { shape, from, to, link, start, duration, hop }
  const waiting = []; // messages an agent is about to send: { from, to, time, hop }
  let nextConversation = 0;
  let pointed = null; // the agent under the mouse or a finger
  let lastBurst = -Infinity;

  function pulse(agent, now, size) {
    agent.pulseStart = now;
    agent.pulseSize = size;
  }

  function send(now, from, to, hop) {
    const shape = idleShapes.pop();
    if (!shape) return;
    const link = from.links.get(to);
    travelling.push({ shape, from, to, link, start: now, duration: Math.max(SHORTEST_HOP, link.length / SPEED), hop });
    shape.group.setAttribute("class", "message " + from.tone);
    shape.group.setAttribute("visibility", "visible");
    pulse(from, now, 0.5);
  }

  // The receiver may answer, or pass the message on, as agents in a
  // conversation do; most conversations end within a few messages.
  function arrive(now, message) {
    const { from, to, hop } = message;
    pulse(to, now, 1);
    if (hop >= MAX_HOPS || talkRandom() > RELAY_CHANCE) return;
    const others = Array.from(to.links.keys()).filter((agent) => agent !== from);
    const next = others.length && talkRandom() > REPLY_CHANCE ? pick(talkRandom, others) : from;
    waiting.push({ from: to, to: next, time: now + between(talkRandom, ANSWER_DELAY), hop: hop + 1 });
    const copied = others.filter((agent) => agent !== next);
    if (copied.length && talkRandom() < BRANCH_CHANCE) {
      waiting.push({ from: to, to: pick(talkRandom, copied), time: now + between(talkRandom, ANSWER_DELAY), hop: hop + 1 });
    }
  }

  function step(now) {
    // The agent pointed at messages every neighbour, and their answers carry
    // the burst a couple of links further.
    if (pointed && now - lastBurst >= HOVER_REPEAT) {
      lastBurst = now;
      pointed.links.forEach(function (_, neighbour) {
        send(now, pointed, neighbour, MAX_HOPS - 2);
      });
      pulse(pointed, now, 1.4);
    }
    if (travelling.length + waiting.length < MIN_TRAVELLING || now >= nextConversation) {
      const from = pick(talkRandom, agents);
      send(now, from, pick(talkRandom, Array.from(from.links.keys())), 0);
      nextConversation = now + between(talkRandom, NEW_CONVERSATION);
    }
    for (let i = waiting.length - 1; i >= 0; i--) {
      if (now < waiting[i].time) continue;
      const due = waiting.splice(i, 1)[0];
      send(due.time, due.from, due.to, due.hop);
    }
    for (let i = travelling.length - 1; i >= 0; i--) {
      const message = travelling[i];
      if (now < message.start + message.duration) continue;
      travelling.splice(i, 1);
      message.link.lastUsed = now;
      message.shape.group.setAttribute("visibility", "hidden");
      idleShapes.push(message.shape);
      arrive(now, message);
    }
  }

  function draw(now) {
    travelling.forEach(function ({ shape, from, to, link, start, duration }) {
      link.lastUsed = now;
      const along = smooth(Math.min(1, (now - start) / duration));
      const head = pointAt(from, to, along);
      const tail = pointAt(from, to, Math.max(0, along - TRAIL / link.length));
      shape.trail.setAttribute("x1", round(tail.x));
      shape.trail.setAttribute("y1", round(tail.y));
      shape.trail.setAttribute("x2", round(head.x));
      shape.trail.setAttribute("y2", round(head.y));
      [shape.glow, shape.head].forEach(function (dot) {
        dot.setAttribute("cx", round(head.x));
        dot.setAttribute("cy", round(head.y));
      });
    });
    // A link glows while it carries a message and fades after, so a visitor
    // can follow a conversation's path. A resting link has no opacity of its
    // own, so styles.css sets it.
    links.forEach(function (link) {
      const glow = Math.max(0, 1 - (now - link.lastUsed) / LINK_FADE);
      const opacity = glow > 0 ? String(round(linkRest + (LINK_GLOW - linkRest) * glow)) : "";
      if (opacity !== link.opacity) {
        link.shape.style.strokeOpacity = opacity;
        link.opacity = opacity;
      }
    });
    agents.forEach(function (agent) {
      const age = (now - agent.pulseStart) / PULSE;
      const opacity = age < 1 ? round(0.5 * agent.pulseSize * (1 - age)) : 0;
      if (opacity === 0 && agent.halo.getAttribute("opacity") === "0") return;
      agent.halo.setAttribute("opacity", opacity);
      agent.halo.setAttribute("r", round(agent.r + (6 + 16 * agent.pulseSize) * smooth(Math.min(1, age))));
    });
  }

  for (let t = 0; t < WARM_UP; t += 1 / 30) step(t);
  draw(WARM_UP);

  // Time runs only while the loop does, so the network takes up where it
  // left off when the banner comes back into view; a long gap between frames
  // (a busy page, a background tab) counts as a short one, for the same reason.
  let time = WARM_UP;
  let lastFrame = null;
  let frameId = null;
  function frame(stamp) {
    if (lastFrame !== null) time += Math.min(0.1, (stamp - lastFrame) / 1000);
    lastFrame = stamp;
    step(time);
    draw(time);
    frameId = requestAnimationFrame(frame);
  }

  // The loop runs only while the banner is in view and motion is allowed.
  // Stopping it leaves the frame it last drew, so switching on reduced motion
  // mid-visit leaves a still frame too.
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let inView = !("IntersectionObserver" in window);
  function startOrStop() {
    if (inView && !reducedMotion.matches && frameId === null) {
      lastFrame = null;
      frameId = requestAnimationFrame(frame);
    } else if ((!inView || reducedMotion.matches) && frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  }
  reducedMotion.addEventListener("change", startOrStop);

  // Pointing. The banner listens, not the network, because the text above
  // the network would catch a pointer first. Under reduced motion the agent
  // still pops up, but sends nothing, as the loop is stopped.
  function agentAt(event, reach) {
    const toNetwork = svg.getScreenCTM();
    if (!toNetwork) return null;
    const spot = new DOMPoint(event.clientX, event.clientY).matrixTransform(toNetwork.inverse());
    let nearest = null;
    let nearestGap = Infinity;
    agents.forEach(function (agent) {
      const gap = Math.hypot(agent.x - spot.x, agent.y - spot.y) - agent.r;
      if (gap < nearestGap) {
        nearest = agent;
        nearestGap = gap;
      }
    });
    return nearestGap <= reach ? nearest : null;
  }
  function point(agent) {
    if (agent === pointed) return;
    if (pointed) pointed.shape.classList.remove("is-pointed");
    pointed = agent;
    lastBurst = -Infinity;
    if (agent) agent.shape.classList.add("is-pointed");
  }
  const banner = svg.parentElement;
  banner.addEventListener("pointermove", function (event) {
    if (event.pointerType !== "mouse") return;
    // The banner's own links and buttons keep the mouse to themselves.
    point(event.target.closest("a, button") ? null : agentAt(event, HOVER_REACH));
  });
  banner.addEventListener("pointerleave", function () {
    point(null);
  });
  // A finger has no hover, so a tap lights the agent for a moment.
  banner.addEventListener("pointerdown", function (event) {
    if (event.pointerType === "mouse" || event.target.closest("a, button")) return;
    const agent = agentAt(event, TOUCH_REACH);
    if (!agent) return;
    point(agent);
    setTimeout(function () {
      if (pointed === agent) point(null);
    }, TAP_GLOW);
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      startOrStop();
    }).observe(svg);
  }
  startOrStop();
})();

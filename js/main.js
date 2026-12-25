{
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 961px)');
  const $ = selector => document.querySelector(selector);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  // Water: a grid of dots driven by a small wave simulation. It sleeps when the surface is calm.
  const canvas = $('#water');
  const ctx = canvas.getContext('2d');
  const STEP = 1000 / 60;
  let GAP = 18; // Space between dots; tighter on phones.
  let cols, rows, now, before, frame = 0, last = 0, debt = 0;

  // Three drops land on the opening screen. Their rings hint at a face and two ears, sink back
  // to a faint trace, and catch the light again wherever a wave passes.
  const SPREAD = 900;
  let circles = [], rings = [], landed = Infinity, age = 0, fade = 1;

  const place = () => {
    const width = canvas.clientWidth;
    const floor = $('h1').offsetTop - 28;
    const face = Math.min((floor - 32) / 2.6, (width - 40) / 3.28, 190);
    const x = width * (wide.matches ? 0.66 : 0.5);
    const y = floor - face;
    circles = [
      { x, y, radius: face, delay: 0 },
      { x: x - face * 1.01, y: y - face * 0.97, radius: face * 0.62, delay: 420 },
      { x: x + face * 1.01, y: y - face * 0.97, radius: face * 0.62, delay: 700 },
    ];
    rings = [];
    const gap = clamp(face / 13, 8, 13);
    for (const circle of circles) {
      const count = Math.round(circle.radius / gap / 1.9);
      for (let ring = 1; ring <= count; ring++) {
        const part = ring / count;
        const away = circle.radius * part;
        const dots = Math.round(2 * Math.PI * away / gap);
        for (let dot = 0; dot < dots; dot++) {
          const angle = 2 * Math.PI * dot / dots;
          const px = circle.x + Math.cos(angle) * away;
          const py = circle.y + Math.sin(angle) * away;
          // Light falls unevenly, so the rings break up instead of closing into an outline.
          const patch = 0.5 + 0.5 * Math.sin(px / face * 4.1 + ring * 1.3) * Math.cos(py / face * 3.7 - ring * 0.9);
          const light = (0.25 + 0.75 * part ** 2) * (0.12 + 0.88 * patch);
          rings.push({ x: px, y: py, circle, away, size: 0.9 + 1.3 * light, light });
        }
      }
    }
  };
  const afterglow = () => 0.3 + 0.55 * (1 - clamp((age - 1500) / 3000, 0, 1)) ** 2;
  const reach = ({ radius, delay }) => (radius + 14) * (1 - (1 - clamp((age - delay) / SPREAD, 0, 1)) ** 3);
  const spreading = time => time - landed < SPREAD + 3800;

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const raised = [];
    ctx.fillStyle = '#82949f';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * GAP, y = r * GAP;
        if (Math.abs(now[r * cols + c]) > 0.03) {
          raised.push(x, y, now[r * cols + c]);
          continue;
        }
        ctx.globalAlpha = 0.26;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
    ctx.fillStyle = '#85ced1';
    const dot = (x, y, size, light) => {
      ctx.globalAlpha = light;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 7);
      ctx.fill();
    };
    for (let i = 0; i < raised.length; i += 3) {
      const height = clamp(raised[i + 2], -1, 1);
      const size = Math.abs(height);
      dot(raised[i], raised[i + 1] - height * 10, 1 + size * 2, 0.24 + size * 0.76);
    }
    if (!fade) return;
    const glow = afterglow();
    for (const { x, y, circle, away, size, light } of rings) {
      const shown = clamp((reach(circle) - away) / 14, 0, 1);
      if (!shown) continue;
      const cell = clamp(Math.round(y / GAP), 0, rows - 1) * cols + clamp(Math.round(x / GAP), 0, cols - 1);
      const height = clamp(now[cell], -1, 1);
      const wave = Math.abs(height);
      dot(x, y - height * 10, size * (1 + wave * 1.6), clamp(light * (glow + wave * 5), 0, 0.95) * shown * fade);
    }
  };

  const ripple = () => {
    let peak = 0;
    for (let r = 1; r < rows - 1; r++) {
      for (let i = r * cols + 1; i < (r + 1) * cols - 1; i++) {
        const sides = now[i - 1] + now[i + 1] + now[i - cols] + now[i + cols];
        const corners = now[i - cols - 1] + now[i - cols + 1] + now[i + cols - 1] + now[i + cols + 1];
        const pull = (4 * sides + corners - 20 * now[i]) / 6; // Counting the corners keeps the rings round.
        // `before` is two steps old here, so it can be overwritten with the next step.
        before[i] = (2 * now[i] - before[i] + 0.25 * pull) * 0.988;
        peak = Math.max(peak, Math.abs(before[i]));
      }
    }
    [now, before] = [before, now];
    return peak;
  };

  const tick = time => {
    debt = Math.min(debt + time - last, STEP * 4);
    last = time;
    let peak = 1;
    for (; debt >= STEP; debt -= STEP) peak = ripple();
    age = Math.max(0, time - landed);
    draw();
    frame = peak > 0.01 || spreading(time) ? requestAnimationFrame(tick) : 0;
  };

  const drop = (x, y, power, radius) => {
    if (still.matches) return;
    const cx = x / GAP, cy = y / GAP, reach = Math.ceil(radius * 2.5);
    for (let r = Math.max(1, Math.floor(cy) - reach); r <= Math.min(rows - 2, cy + reach); r++) {
      for (let c = Math.max(1, Math.floor(cx) - reach); c <= Math.min(cols - 2, cx + reach); c++) {
        const lift = power * Math.exp(-((c - cx) ** 2 + (r - cy) ** 2) / radius ** 2);
        now[r * cols + c] += lift;
        before[r * cols + c] += lift;
      }
    }
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  const fill = () => {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 2);
    if (canvas.width === Math.round(width * scale) && canvas.height === Math.round(height * scale)) return;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    GAP = width < 561 ? 13 : 18;
    cols = Math.ceil(width / GAP) + 2;
    rows = Math.ceil(height / GAP) + 2;
    now = new Float32Array(cols * rows);
    before = new Float32Array(cols * rows);
  };

  let pointer = null;
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'touch' && pointer) {
      const speed = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
      drop(event.clientX, event.clientY, Math.min(speed / 120, 0.32), 1.4);
    }
    pointer = { x: event.clientX, y: event.clientY };
  }, { passive: true });
  addEventListener('pointerdown', event => drop(event.clientX, event.clientY, 3, 2), { passive: true });

  // Opening screen: on wide screens the big name shrinks into its place in the sidebar.
  const title = $('h1');
  const name = $('.name');
  const splash = $('.splash');
  const foot = $('.splash-foot');
  let from, to;
  const measure = () => {
    title.style.transform = '';
    const big = title.getBoundingClientRect();
    const small = name.getBoundingClientRect();
    const side = $('header').getBoundingClientRect();
    const size = element => parseFloat(getComputedStyle(element).fontSize);
    from = { x: big.left, y: big.top + scrollY };
    to = { x: small.left, y: small.top - side.top, scale: size(name) / size(title) };
  };
  const settle = () => {
    const progress = clamp(scrollY / splash.offsetHeight, 0, 1);
    canvas.style.opacity = 1 - progress * 0.74;
    const left = 1 - clamp(progress * 2.2, 0, 1);
    if (left !== fade) {
      fade = left;
      if (!frame) draw();
    }
    foot.style.opacity = 1 - clamp(progress * 6, 0, 1);
    const moving = wide.matches && !still.matches;
    title.style.visibility = moving && progress === 1 ? 'hidden' : '';
    name.style.visibility = moving && progress < 1 ? 'hidden' : '';
    if (!moving) {
      title.style.transform = '';
      return;
    }
    const ease = progress * progress * (3 - 2 * progress);
    const mix = (a, b) => a + (b - a) * ease;
    title.style.transform =
      `translate(${mix(from.x, to.x) - from.x}px, ${mix(from.y, to.y) - from.y + scrollY}px) scale(${mix(1, to.scale)})`;
  };

  // Year counter: runs back through the career as the jobs scroll past.
  const thisYear = new Date().getFullYear();
  const jobs = $('.jobs');
  let latest = thisYear;
  const spans = [...jobs.children].map(job => {
    const [start, end = thisYear] = job.querySelector('.when').textContent.match(/\d{4}/g).map(Number);
    const span = { job, end: Math.min(latest, end), start: Math.min(latest, start) };
    latest = span.start;
    return span;
  });
  const digits = [...String(thisYear)].map(() => {
    const strip = document.createElement('span');
    strip.textContent = '0\n1\n2\n3\n4\n5\n6\n7\n8\n9';
    $('.year').append(strip);
    return strip;
  });
  const count = () => {
    const line = innerHeight * 0.42;
    let year = thisYear;
    for (const { job, start, end } of spans) {
      const box = job.getBoundingClientRect();
      if (box.top > line) break;
      year = Math.round(end + (start - end) * clamp((line - box.top) / box.height, 0, 1));
    }
    [...String(year)].forEach((digit, i) => digits[i].style.transform = `translateY(-${digit}em)`);
    const box = jobs.getBoundingClientRect();
    jobs.style.setProperty('--done', clamp((line - box.top) / box.height, 0, 1));
  };

  // Highlight the section being read in the sidebar.
  const links = [...document.querySelectorAll('nav a')];
  const sections = links.map(link => $(link.hash));
  const mark = () => {
    const atEnd = innerHeight + scrollY >= root.scrollHeight - 4;
    const passed = sections.filter(section => section.getBoundingClientRect().top < innerHeight * 0.35);
    const current = atEnd ? sections.at(-1) : passed.at(-1) ?? sections[0];
    links.forEach((link, i) => {
      if (sections[i] === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };

  const update = () => {
    settle();
    count();
    mark();
  };
  const layout = () => {
    fill();
    measure();
    place();
    age = still.matches ? Infinity : Math.max(0, performance.now() - landed);
    draw();
    update();
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', layout);
  still.addEventListener('change', layout);
  layout();

  document.fonts.ready.then(() => {
    layout();
    if (still.matches) return;
    setTimeout(() => {
      landed = performance.now();
      for (const [i, { delay }] of circles.entries()) {
        setTimeout(() => drop(circles[i].x, circles[i].y, i ? 3.5 : 6, i ? 2.2 : 3), delay);
      }
    }, 450);
  });

  // Print every role in full, then restore what was open.
  let closed = [];
  addEventListener('beforeprint', () => {
    closed = [...document.querySelectorAll('details:not([open])')];
    for (const item of closed) item.open = true;
  });
  addEventListener('afterprint', () => {
    for (const item of closed) item.open = false;
  });
}

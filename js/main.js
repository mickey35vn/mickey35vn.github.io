{
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 961px)');
  const $ = selector => document.querySelector(selector);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  // Water: a grid of dots driven by a small wave simulation. It sleeps when the surface is calm.
  const canvas = $('#water');
  const ctx = canvas.getContext('2d');
  const GAP = 24;
  const STEP = 1000 / 60;
  let cols, rows, now, before, frame = 0, last = 0, debt = 0;

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const raised = [];
    ctx.fillStyle = '#82949f';
    ctx.globalAlpha = 0.26;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const height = now[r * cols + c];
        if (Math.abs(height) > 0.03) raised.push(c, r, height);
        else ctx.fillRect(c * GAP - 1, r * GAP - 1, 2, 2);
      }
    }
    ctx.fillStyle = '#85ced1';
    for (let i = 0; i < raised.length; i += 3) {
      const height = clamp(raised[i + 2], -1, 1);
      const size = Math.abs(height);
      ctx.globalAlpha = 0.24 + size * 0.76;
      ctx.beginPath();
      ctx.arc(raised[i] * GAP, raised[i + 1] * GAP - height * 12, 1 + size * 2.4, 0, 7);
      ctx.fill();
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
    draw();
    frame = peak > 0.01 ? requestAnimationFrame(tick) : 0;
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
    cols = Math.ceil(width / GAP) + 2;
    rows = Math.ceil(height / GAP) + 2;
    now = new Float32Array(cols * rows);
    before = new Float32Array(cols * rows);
    draw();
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
    foot.style.opacity = 1 - clamp(progress * 3, 0, 1);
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
    update();
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', layout);
  still.addEventListener('change', layout);
  layout();

  // A few drops of rain on the opening screen, then the water waits for the visitor.
  document.fonts.ready.then(() => {
    layout();
    const rain = (left, first) => {
      if (!left || scrollY > innerHeight / 2) return;
      drop(innerWidth * (first ? 0.62 : 0.15 + Math.random() * 0.7), innerHeight * (first ? 0.36 : 0.12 + Math.random() * 0.5), first ? 6 : 3.4, 2.2);
      setTimeout(rain, 1300, left - 1, false);
    };
    setTimeout(rain, 350, 4, true);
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

# mickey35vn.github.io

The personal site and online résumé of Tram Nguyen, Senior Software Engineer in Ho Chi Minh City.

**Live site: [mickey35vn.github.io](https://mickey35vn.github.io/)**

[![The opening screen: the name Tram Nguyen in large letters, with three sets of water ripples made of dots above it](images/og.png)](https://mickey35vn.github.io/)

It is plain HTML, CSS and JavaScript. There is no framework, no build step and nothing to install.

## What's on the page

- **Water made of dots.** The background is a small wave simulation drawn on a canvas. It ripples under the mouse, splashes on a click or tap, and stops running when the surface is calm.
- **Three drops.** When the page opens, three drops land and their rings overlap into a shape you may recognise. It fades to a faint trace and lights up again when a wave passes.
- **A name that moves.** On wide screens, the big name shrinks into its place in the sidebar as you scroll.
- **A year counter.** It runs back from the current year to 2006 while you scroll through the jobs.

The page also works on phones, prints as a plain résumé with every job written out in full, and drops the animation for visitors who prefer reduced motion.

## Run it locally

Open `index.html` in a browser, or start a local server:

```sh
git clone https://github.com/mickey35vn/mickey35vn.github.io.git
cd mickey35vn.github.io
python3 -m http.server 8000
```

Then go to <http://localhost:8000>.

## Files

```text
index.html             All the content
css/style.css          Layout, colours, phone and print styles
js/main.js             Water, opening screen, year counter, sidebar highlight
images/tram-nguyen.jpg Profile photo
images/og.png          Preview image shown when the link is shared
favicon.svg            Browser tab icon
apple-touch-icon.png   iPhone and iPad home screen icon
```

## Update it

### Add a job

Copy an `<article>` inside `<div class="jobs">` in `index.html` and change the text. Keep the newest job first.

```html
<article>
  <p class="when">Sep 2024 – Present</p>
  <div>
    <h3>Job title · <span>Company</span></h3>
    <p class="place">City</p>
    <p>One or two sentences about the work.</p>
    <details>
      <summary>Responsibilities</summary>
      <ul>
        <li>One responsibility.</li>
      </ul>
    </details>
    <ul class="tags"><li>TypeScript</li><li>React</li></ul>
  </div>
</article>
```

The year counter reads its years from the `when` line, so that line needs a four-digit start year, plus an end year if the job has ended.

A new job title also appears in the opening screen, the sidebar, and the `<head>` of `index.html` (page title, description, sharing tags and structured data).

### Change the look

| To change | Edit |
| --- | --- |
| Colours | The variables at the top of `css/style.css`. The dots have their own two colours in `draw` in `js/main.js`. |
| Space between the dots | `GAP` in `fill` in `js/main.js` |
| How visible the three drops stay | The `0.3` in `afterglow` in `js/main.js`. Lower is fainter. |
| Where the drops land, and their size | `place` in `js/main.js` |

`images/og.png` is a 1200 × 630 screenshot of the opening screen. Take a new one if the design changes.

## Publish

GitHub Pages serves the site from the `master` branch. Push to `master` and the live site updates shortly after.

## Credits

- Layout inspired by [Brittany Chiang](https://brittanychiang.com)
- Opening screen inspired by [Stefan Vitasović's portfolio](https://tympanus.net/codrops/2025/03/05/case-study-stefan-vitasovic-portfolio-2025/)
- Typeface: [Inter](https://rsms.me/inter/)
- Accent colour based on Aqua Splash, Pantone Color of the Year 2027

## Contact

[LinkedIn](https://www.linkedin.com/in/ntptram) · [mickey35vn@gmail.com](mailto:mickey35vn@gmail.com)

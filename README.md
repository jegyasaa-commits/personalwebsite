# Personal website

A multi-page static site for three goals: winning advisory clients (fractional founder's associate / chief of staff), housing writing and video, and building a personal brand. Plain HTML, CSS and JavaScript. No framework and no build step.

## Pages

| Page | File | Job |
|---|---|---|
| Home | `index.html` | The advisory pitch, an illustrated feature row, a "what's eating your week" picker, latest writing, newsletter signup |
| Work with me | `work-with-me.html` | Fit check, six services, a week with me, engagement models, the fit-finder quiz, process, testimonials, FAQ |
| Writing | `content.html` | Filterable, searchable list of essays, videos, newsletter issues and templates, plus newsletter signup |
| About | `about.html` | Portrait slot, story timeline, belief flip cards, "roll a fact", Now list |
| Contact | `contact.html` | Form that changes with the visitor's reason for getting in touch |
| 404 | `404.html` | Friendly lost page |

## Look and feel: "Ink & Paper"

- Warm off-white paper, near-black ink, one muted sage accent. Light and dark themes (the sun/moon button, or the `T` key). The choice is remembered.
- Type: Newsreader (serif headlines, italic for emphasis), Inter (body and the bold home hero), Caveat (handwritten notes, used sparingly).
- Illustrations are hand-drawn style line art written as inline SVG, so they recolour automatically in dark mode. A subtle SVG "wobble" filter gives them an ink-on-paper edge.
- All tokens live at the top of `assets/css/style.css`. `--tint` is the sage; change it to shift the single accent colour.

## Interactive bits

- Home: one hero word whose letters sit slightly off and reshuffle on hover, a gently floating paper plane, a tilted "Currently" note, and the problem picker.
- Work with me: a to-do note you can tick off, clickable "week with me" tabs, and a 3-question quiz that recommends an engagement model.
- Writing: filter chips and live search. Deep links work, e.g. `content.html#videos`.
- About: an expanding timeline, flip cards, and a dice roll for a random fact.
- Contact: intent chips that rewrite the message prompt. Links can preselect one, e.g. `contact.html?intent=hire` (also `content`, `speaking`, `hi`).
- An illustrated character in the bottom-right corner on every page. She blinks at random moments, her eyes follow the cursor, and clicking her opens a speech bubble with what you're reading and a Book a call link. The drawing is `ILLOS["buddy"]` inline in each page's footer; the bubble text is next to it. Keyboard: `G` then `H`/`W`/`C`/`A`/`M` jumps between pages.
- All motion is turned off for visitors who set "reduce motion" on their device.

## Before you launch: fill in your details

Search the project for these placeholders:

1. Name is set to Jegyasa Gupta (JG monogram). Change it in the build helper if needed.
2. `[startup]` in the home "Currently" note, `[City]` on About, `[Book title]` in the character's speech bubble (bottom of every page).
3. `YOUR-HANDLE`, `YOUR-NEWSLETTER`: social links in the footer and on the contact page.
4. `[...]` bracketed text: testimonials, timeline, Now list and facts on About.
5. `$X,XXX`: pricing on `work-with-me.html`. Replace with "Let's talk" if you'd rather not publish prices.
6. Writing rows in `content.html`: set each `href` to the real post and `data-type` to `essays`, `videos`, `newsletter` or `templates`.

### The portrait (biggest upgrade available)

The About page has a dashed slot for an illustrated portrait. Commission one line-art illustration of yourself in the same ink style (black line, minimal fill), export it as SVG or transparent PNG, save it as `assets/img/portrait.svg`, and replace the placeholder block in `about.html` (a comment marks the exact spot). The same drawing can replace the desk scene in the home hero.

### Connect the contact form (free)

1. Create a form at [formspree.io](https://formspree.io).
2. In `contact.html`, replace `YOUR_FORM_ID` in the form's `action` with your form ID.

Until you do this, the form shows a "not connected yet" notice instead of failing silently.

### Connect the newsletter

In `index.html` and `content.html`, replace `YOUR_NEWSLETTER_ENDPOINT` with your provider's form URL (Substack, Beehiiv, ConvertKit and others all provide one).

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy on GitHub Pages (free)

In the repo on GitHub, go to **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`. Every push to `main` updates the live site.

## Fonts (Loubag and Cooper BT)

Headings use **Loubag** and everything else uses **Cooper BT**. Both are paid fonts, so their files are not in this repo. Until they are added, visitors see free stand-ins: Bricolage Grotesque for headings and Fraunces for body text.

1. Buy a **web** licence for each (Loubag: MyFonts or Fontspring; Cooper BT: Bitstream via MyFonts).
2. Put the `.woff2` files in `assets/fonts/`, e.g. `loubag.woff2` and `cooper-bt.woff2`.
3. In `assets/css/style.css`, add `, url("../fonts/loubag.woff2") format("woff2")` to the end of the Loubag `src:` line, and the same for Cooper BT.

## Home desk scene

- The six board tiles link to `resume.html`, `builds.html`, `content.html#opeds`, `projects.html`, `work-with-me.html` and `resources.html`.
- The laptop screen opens `about.html`. To show your photo, replace the placeholder inside `.win-photo` with `<img class="win-photo-img" src="assets/img/me.jpg" alt="">`.
- The snake plant grows as the cursor gets closer; on phones it grows once it scrolls into view.

# Personal website

A multi-page static site for three goals: winning advisory clients (fractional founder's associate / chief of staff), housing content, and building a personal brand. Plain HTML, CSS and JavaScript. No framework and no build step.

## Pages

| Page | File | Job |
|---|---|---|
| Home | `index.html` | Advisory pitch up front, plus three "doors" that route each visitor to the right page |
| Work with me | `work-with-me.html` | Engagement models, the fit-finder quiz, process, testimonials, FAQ |
| Content | `content.html` | Filterable, searchable library of essays, videos, newsletter issues and templates, plus newsletter signup |
| About | `about.html` | Story timeline, belief flip cards, "roll a fact", Now list |
| Contact | `contact.html` | Form that changes with the visitor's reason for getting in touch |
| 404 | `404.html` | Friendly lost page |

## Interactive bits

- **Vibe shuffle**: the colour-wheel button in the header, or the `V` key, cycles through 4 palettes. The choice is remembered.
- **Home**: rotating headline word, a hero background that follows the cursor, a to-do card you can tick off (confetti when it's complete), tilting cards, and a "what's eating your week" problem picker.
- **Work with me**: a 3-question fit finder that recommends and highlights an engagement model, plus clickable "week with me" tabs.
- **Content**: filter chips and live search. Deep links work, e.g. `content.html#videos`.
- **About**: an expanding timeline, flip cards, and a dice roll for a random fact.
- **Contact**: intent chips that rewrite the message prompt. Links can preselect one, e.g. `contact.html?intent=hire` (also `content`, `speaking`, `hi`).
- **Keyboard**: press `G` then `H`/`W`/`C`/`A`/`M` to jump between pages.
- All motion is turned off for visitors who set "reduce motion" on their device.

## Before you launch: fill in your details

Search the project for these placeholders:

1. `Your Name` and `YN`: your name and initials (every page, plus `<title>` tags).
2. `YOUR-HANDLE`, `YOUR-NEWSLETTER`: social links in the footer and on the contact page.
3. `[...]` bracketed text: testimonials, timeline, Now list and facts on the About page.
4. `$X,XXX`: pricing on `work-with-me.html`. You can also replace it with "Let's talk" if you'd rather not publish prices.
5. "Taking on 2 new founders for Q1" in the home hero: keep it only if it's true.
6. **Portrait**: put a photo at `assets/img/portrait.jpg` and swap the placeholder block in `about.html` (there's a comment showing the exact line).
7. **Content cards**: in `content.html`, set each card's `href` to the real post and `data-type` to `essays`, `videos`, `newsletter` or `templates`.

### Connect the contact form (free)

1. Create a form at [formspree.io](https://formspree.io).
2. In `contact.html`, replace `YOUR_FORM_ID` in the form's `action` with your form ID.

Until you do this, the form shows a "not connected yet" notice instead of failing silently.

### Connect the newsletter

In `content.html`, replace `YOUR_NEWSLETTER_ENDPOINT` with your provider's form URL (Substack, Beehiiv, ConvertKit and others all provide one).

## Change the look

All colours and fonts are CSS variables at the top of `assets/css/style.css`.

- `--deep` is the anchor colour (buttons, footer, dark bands). It keeps the pastels reading as premium rather than sugary, so keep it dark.
- `--a1` to `--a6` are the pastels: sea, lavender, blush, butter, periwinkle, peach.
- The `[data-vibe="1"]` to `[data-vibe="3"]` blocks define the other palettes the vibe button cycles through (Pink starry night, Garden club, Candy cart).

Fonts: Instrument Serif (headlines), Pinyon Script (accent words, used sparingly), DM Sans (body), DM Mono (labels and buttons).

Reusable building blocks: `.sky` (painted dusk background), `.bg-grid` (grid paper), `.stripes` with a `.framed` panel inside, `.notepad` (punched-hole card), `.ticker` (scrolling ribbon), `.checker` (divider), `.sticker`, `.faq` (colour-block accordion) and the `.giant` footer wordmark.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy on GitHub Pages (free)

1. Merge this branch into `main`.
2. In the repo on GitHub, go to **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.
3. To use a custom domain, add it on the same page and point your DNS at GitHub.

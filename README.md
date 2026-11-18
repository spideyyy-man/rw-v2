# Rightway · "Grow with us" (v2.1)

A scroll-driven website for **Rightway Matriculation School**, Avaniyapuram, Madurai. As you scroll, an illustrated student grows from LKG to Class X while walking through the school. Around that story, every practical question a parent has is one tap away.

This is a **self-contained static site** (HTML, CSS and vanilla JS). It is separate from the Next.js app in the repo root (v1).

## Run it

From this folder:

```bash
node ../.claude/skills/scroll-craft/scripts/serve.mjs --root . --port 4600
# or:  npx serve .      /   python -m http.server 4600
```

Open http://localhost:4600/. Don't open `index.html` over `file://`, because the engine needs HTTP.

Add `?review=1` to the URL to outline every piece of **sample content** with a dashed amber box. Use this when the school walks the page to verify or replace it.

## What's on the page

| # | Section | What it does |
|---|---|---|
| 01 | **Home** (pinned) | Dawn sky over the school gate. The student stands at the gate and waves. Parents choose to walk the journey as *a daughter* (girl in hijab) or *a son*. |
| 02 | **About** | Story, arch-masked photo collage, Quick Facts card (counters, hours, medium, Maps link, tap-to-call), milestones, principal's note. |
| 03 | **Learning** (pinned) | The four stages (KG, Primary, Middle, Secondary) play one after another as you scroll. The stage buttons fill like a progress bar and jump to a stage when tapped. Colours come from the logo's red/blue/emerald/gold dots. Each stage shows a photo, subjects and highlights. |
| 04 | **A Day** (pinned) | Scroll drives an analogue clock from 8:50 AM to 4:10 PM. The sky shifts from morning blue to sunset orange, and nine photo moments change with the time. Tick buttons jump to a time. |
| 05 | **Values** | The one quiet, deep-emerald chapter: four pillars and everyday practices. |
| 06 | **Facilities** (pinned pan, the peak) | Horizontal walk through six clubs with photos, schedules and coaches. The student performs each activity in the journey window. |
| 06b | **Campus & care** | Library, labs, transport, safety, health. |
| 07 | **Achievements** | Medal counters plus a filterable wall (Sports / Academics / Arts). |
| 08 | **Voices** | Parent testimonial carousel and teacher spotlight. |
| 09 | **Events** | Date tiles with **Add to calendar** (.ics generated in the browser) and WhatsApp share. Past events hide automatically. |
| 10 | **Admissions** | Four steps, a **Class Finder** (date of birth → class, using age on 31 July), an **enquiry form that opens WhatsApp** with a prefilled message (with an e-mail fallback), documents list and searchable FAQ. |
| 11 | **Future** | Dusk-to-night close. The student graduates and throws a cap. Contact details and a "send to your family" share link. |

Always available:
- **Aa** reading settings: text size (A / A+ / A++), **Calm mode** (turns off motion; the page reloads in place), and **English ⇄ தமிழ்** for nav, headings and buttons.
- Quick actions: a bottom bar on phones (Call · WhatsApp · Directions · Enquire) and a pill on desktop.
- A bottom-sheet menu on phones, with quick-answer chips (Fees, Timings, Transport, Age & class, Documents, Location).

## Design system

The full audit and rationale are in `lab/audit/typography-colour.md`. A UX and innovation spec is in `lab/audit/ux-innovation.md`.

- **Type:**
  - Fraunces (display, soft serif, lining numerals).
  - Plus Jakarta Sans (text/UI).
  - Hind Madurai (Tamil).
  - Body is 17→20px. No text is under 14px.
- **Colour:**
  - Sections alternate between light (ivory/sand) and dark (night/navy/emerald), with a dawn → day → dusk → night sky thread.
  - Gold is used only as a fill or on dark backgrounds.
  - The logo's three dots act as category colours: red for Sports, blue for Academics, emerald for Arts & Values.
- **Shape:** an arch mask (rounded top) on key photos, echoing school and masjid windows.

## UI/UX pass (6 Nov 2026)

A refinement pass, not a redesign. The originals are in `lab/backup-pre-uiux/`.

- Fonts are self-hosted in `assets/fonts/` (SIL OFL, trimmed): about 110 KB on an English visit. Hind Madurai loads only in Tamil mode.
- Load: pinned scenes reserve their height before the engine starts (no jump), and the headline paints with the page.
- Scroll reveals never hide text. Keyboard focus never lands under the header, the action bar, the journey window or the preview notice.
- One label per intent: **Book a visit** (opens the form with a visit chosen), **Enquire**, **Call**, **WhatsApp**.
- Enquiry form: no child's name, a "Joining in" year carried from the Class Finder, errors above each field plus a summary, drafts kept for this tab only.
- Checks: `node ../.claude/skills/ui-ux-pro/scripts/ux-audit.cjs http://localhost:4600/` and `node lab/a11y.cjs`.

## Refactor pass (8 Nov 2026)

Code only: no visual change intended. The originals are in `lab/backup-pre-refactor/`.

- The school's contact details for the scripts are set once, as `window.RW_SCHOOL` in the `<head>` of index.html. The `tel:`, `wa.me` and `mailto:` links written into the page repeat them for visitors without JavaScript, and `lab/e2e.cjs` fails if any of them drifts.
- Founding year: **2011**, confirmed by the school on 8 Nov 2026 (it said 2008 before).
- Removed dead code: the old Learning tab widget (JS and CSS), `font-variation-settings: "SOFT" 100` (the trimmed Fraunces files have SOFT baked in, so it did nothing), and declarations that later rules always overrode. Repeated rules were merged.
- Checks:
  - `node lab/e2e.cjs [--base http://localhost:4600/]`: page load and console, contact links, founding year, enquiry errors and the WhatsApp URL, phone action bar, reduced motion, Tamil.
  - `node lab/a11y.cjs [--base …]`: axe-core WCAG 2.2 AA.
- Known, left as it was: the phone bar shows Call · WhatsApp · Enquire. Directions is hidden because the desktop rule `.actions a.actions__dir { display: none }` outranks the phone rule. Showing it changes the bar, so it waits for the owner.

## Files

```
index.html      all sections, authored with the engine's data-sc-* attributes
styles.css      tokens + every scene, responsive, calm/reduced-motion
site.js         parent features: settings, Tamil, day clock, tabs, filters, carousel,
                .ics, class finder, WhatsApp form, FAQ, quick actions, notice
student.js/css  the journey window (rigged student, 5 age stages, 11 actions, 2 avatars)
engine/         scroll-craft engine. Do NOT edit; theme via tokens.
public/images/  photos + manifest-a.json / manifest-b.json (source, author, licence)
data/mock-content.json   all sample copy in one place
lab/            audits, screenshots, e2e.cjs + a11y.cjs checks, backups
```

## Sample content: read before publishing

The school asked for realistic sample details instead of "to be confirmed". Everything below is **sample content for design review** and must be replaced or confirmed before launch:
- Names: principal, teachers, coaches, students, parents.
- Results and medals, years, milestones.
- Testimonials, event dates.
- Class size, transport, CCTV and health details.

The footer says so on the page, and a one-time notice appears on first visit. `?review=1` highlights every such item.

Real facts used as supplied: name, address, phone, email, founded 2011, LKG–X, 300+ students, 50+ teachers, 8:50–4:10, Alhidhaya Educational Trust, the six activities, and the Wushu / Grappling / Science Exhibition achievement areas.

**Photos** come from Unsplash, Pexels and Wikimedia Commons under free licences. They show other schools' children, so they are placeholders only. Credits are in `public/images/manifest-*.json`. Replace them with the school's own photos (a shot list is in `lab/audit/ux-innovation.md` §3.3).

## Replacing the logo

The header mark is a stand-in, because the real `rightway.png` was not available. Swap the inline SVG in the `.brand` link for the official logo.

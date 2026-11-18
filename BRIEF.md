# BRIEF.md — Rightway Matriculation School · "The Journey"

**Self-authored under explicit creative delegation.** The user supplied a full
creative development brief (the pasted spec) and asked for it to be built. No
interview was run; decisions below are authored from that spec.

## The eight topics

1. **Vibe (3–5 words) + references.** Cinematic, warm, hopeful, dignified.
   References: the opening-walk of a coming-of-age film; a dawn-lit campus; an
   illustrated storybook with real typographic restraint. (Authored.)
2. **Scroll journey, section by section.** Entrance → Campus/About →
   Classroom/Academics → Values → Facilities (the talents) → Achievements →
   Future/Admissions. A single student walks the whole way.
3. **Energy curve.** Calm open → steady build → a brief lull at Values →
   **loud, dynamic peak at Facilities** → bright, resolved close.
4. **Feeling, stage by stage + the one moment.** See feeling curve below. The
   one moment to remember: *the student stepping through the school gate at the
   very top as the title settles* — and its echo, arriving at the bright final
   gate.
5. **One thing no other site does (signature seed).** A persistent student
   character who genuinely **walks** on a fixed ground line while the world
   (each scene) moves past; stride cadence and facing follow the reader's own
   scroll direction and speed. Scroll up and the student turns and walks back.
6. **How far from premium-minimal.** Editorial-cinematic, a step warmer than
   premium-minimal; restrained motion, oversized serif headlines, generous air.
7. **One unbroken world or distinct scenes?** Distinct scenes (chaptered
   journey) joined by one continuous character + drifting ground. NOT a single
   unbroken camera flight (no video, and the chain is fragile); the character is
   the through-line instead.
8. **Assets on hand.** None confirmed. No photos, no footage, no final logo
   (`/mnt/data/rightway.png` is absent in this environment). Fully
   placeholder-driven, replaceable without touching the architecture.

## Feeling curve (one line per act)

- **01 Entrance** — *anticipation.* Dawn light, a quiet gate, the title settles as the student arrives.
- **02 Campus** — *welcome / belonging.* The world opens; the school's scale is stated plainly.
- **03 Classroom** — *curiosity.* A book opens; knowledge is framed as possibility.
- **04 Values** — *stillness / warmth.* The quietest act. Character, not decoration. (Authored silence — intentional, not dead scroll.)
- **05 Facilities** — *exhilaration.* THE PEAK. The student travels laterally through six activity zones; the loudest, widest act.
- **06 Achievements** — *pride.* Editorial reveals of recognition (details configurable, never fabricated).
- **07 Future** — *resolve / invitation.* A bright open gate; the journey lands on one action.

## The peak

**"It's the bit where the kid runs through all the sports — silambam, karate,
gymnastics — and you're pulling them along sideways with your scroll."**
Lives in **Act 05 (Facilities)**. It gets the largest scroll span on the page and
the quietest act (04 Values) sits directly before it.

## Authored silence

Act 04 (Values) is deliberately calm and sparse. It is authored quiet, not dead
scroll: one line at a time, warm ground, minimal motion.

## Tell-someone sentence

**"It's the site where a single student walks you through the whole school as
you scroll — from the front gate all the way to their future."**

## Hard content rules carried from the spec (v2.0)

Never fabricate student names, awards, competition results, fees, deadlines or
affiliation numbers. Achievement specifics and curriculum detail stay
configurable placeholders until the school confirms them. No real photos are
presented as the school's own.

---

# v2.1 revision: "Grow with us"

## Client feedback (verbatim, 2026-11-03)

> "act as a ui-ux designer, assess typography, colour selections, font size,
> the contents are very small, this walking design is like a man walking in a
> straight line - make it more creative and real, finally i want a complete
> ui-ux master piece with innovative ideas that can be done for a school, for
> now instead of saying will be updated in future create mock details and if
> possible images"

## What changed in response

- **Type and colour.** Audited in `lab/audit/typography-colour.md`.
  - Body is now 17→20px, and nothing on the page is under 14px. Previously 66 text nodes were under 16px.
  - Fonts are now Fraunces + Plus Jakarta Sans (+ Hind Madurai for Tamil).
  - The all-navy page is now a light/dark rhythm with a day-to-night sky thread.
  - Contrast failures are removed.
- **The walker.** Rebuilt as an illustrated, articulated student. They grow from LKG to Class X and graduate, walking a hilly world built from the page's own sections: stairs into the classroom, a bridge in the garden, the podium. They perform each club's action. Parents choose a daughter (in hijab) or a son.
- **Content rule change.** At the client's explicit request, realistic **sample** content and free-licence photos replace "to be confirmed". Every sample item:
  - carries `data-mock`;
  - is listed in the footer note and a first-visit notice;
  - is outlined by `?review=1`.

  Fee amounts and affiliation numbers are still never invented. Fees route to "shared during the campus visit / on WhatsApp".
- **Parent layer.** Added Class Finder, the WhatsApp enquiry form, .ics events, FAQ search, quick-action bar, Calm mode, text size and the Tamil toggle.

## Feeling curve (v2.1)

- **Home** — *anticipation.* Dawn gate, the little LKG student waves.
- **About** — *trust.* Real faces, plain facts, a principal's voice.
- **Learning** — *clarity.* "I know what my child will learn."
- **A Day** — *reassurance.* The clock runs through a whole day under your thumb; the sky warms to sunset.
- **Values** — *stillness.* Quiet emerald chapter (authored silence).
- **Facilities** — *exhilaration.* THE PEAK. Six clubs pass sideways; the student performs each.
- **Achievements → Voices → Events** — *pride → warmth → belonging.*
- **Admissions** — *ease.* "Which class? Book a visit" answered in a minute.
- **Future** — *resolve.* Dusk to stars; the student graduates and throws a cap.

## Tell-someone sentence (v2.1)

**"It's the school site where you watch a little LKG kid grow into a Class X
graduate as you scroll — and every question a parent has is one tap away."**

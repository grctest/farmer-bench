# Product-boundary probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/52-product-boundary-probe.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard has a strong honest-absence habit — `NotPublished` and "Not published - reason" appear across the chain inspector, lens library and many desks — and refuge inputs are hint-labelled, bounded and validated, with the seed board reporting met/short rather than an opportunity credit. But the product-boundary model does not exist in the UI: there is no "not decided yet" state with an owner, no decision-seam cards, no substitution-and-refusal control, no calibration drawer for product constants and no doc-versus-code comparison. One orchard sentence states a bearing horizon ("first fruit in year 4 or later") that the UI does not own, while `perennial-plan.ts` is careful to show the engine's `yearsToBearing` or "not reported". That inconsistency is the precise failure the prompt tests.

## What the prompt asks for

- No invented years-to-bearing value: the orchard says the horizon is undecided rather than returning an arbitrary number.
- Catalog-authoritative fish price: no engine fallback reintroduced for a price the catalog governs.
- Refuge acres stay advisory: no planted-refuge helper is fabricated to earn an opportunity credit.
- Clean rejection per unavailable seam: a specific code or documented absence, never silent success.
- Docs match code: a documented product decision is not described as an implemented mechanic.
- Planning desk with Orchard, Fish pond, Field setup refuge and Calibration drawer cards, each showing engine value, catalog value or "not decided yet" with seam name and reason.
- "Try an invented value" control refused with nothing written.
- Manual perennial, fish-price and refuge tools where an invented constant is rejected at the boundary.
- AI job view showing request, seam, code and whether anything was written.
- Preview by owner: which seam, who owns the answer and that "not decided" is possible.
- Refusal receipt kept in place with attempted value, code, seam and "nothing was written" plus "Try another seam".
- Progressive unlocks and full accessibility: "not decided" as a sentence with icon, units, keyboard cards and copyable code.

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Honest absence for unpublished values | yes | partial | partial | `NotPublished` and "Not published - reason" used across desks, e.g. chain inspector (`src/_astro/src/components/game/chain-view.tsx:20`) and lens library (`lens-library.tsx:255-266`) |
| Orchard shows bearing state from the engine | partial | partial | partial | `perennial-plan.ts:308-341` reads `yearsToBearing`, bearing age or status, otherwise "not reported" (`:336`) |
| Orchard never invents a bearing horizon | no | no | no | Harvest row says "first fruit in year 4 or later; this run may end before it" (`perennial-desk.tsx:628-632`), a UI-authored horizon |
| "Not decided yet" state with seam and owner | no | no | no | No "not decided" string exists in `src/_astro/src`; absence is always "not published" or "not reported" |
| Fish price from catalog, no fallback | partial | partial | no | Pond card shows pond stats and actions (`animals-desk.tsx:1488-1520`); no card shows the fish price, its catalog entry or the engine's provisional fallback |
| Refuge acres advisory, no opportunity credit | yes | yes | partial | Refuge inputs are hint-labelled and bounded (`src/_astro/src/game/action-fields.ts:525-537`), validated against total acres, and reported met/short (`seed-production-card.tsx:112-116`) |
| Invented refuge helper refused | partial | partial | no | The form rejects refuge > total acres (`src/_astro/src/game/action-catalog.ts:2551-2561`), and the seed board reports shortfall; there is no helper that could earn a credit |
| Calibration drawer for undecided product constants | no | no | no | Only machine calibration stamps exist (`src/_astro/src/components/game/equipment-desk.tsx:1656-1666`), a maintenance concept, not a product decision |
| Substitution control with bounded, unit-labelled input | no | no | no | No "try an invented value" control exists; action fields are bounded but not a probe |
| Refusal receipt with code, seam and "nothing was written" | no | partial | no | Tool refusals produce a receipt and journal row with a code (`outcome-banner.tsx:283-380`); no seam id and no permanent receipt card |
| Docs-versus-code comparison | no | no | no | No surface compares a design sentence with a seam state |
| Specific code or documented absence per seam | partial | partial | partial | Refusals carry engine codes explained by `src/_astro/src/game/language.ts`; product seams have no code because no seam model exists |
| Icon + word + colour, units, copyable code | partial | partial | partial | Badges carry words and money uses `money()`; refusal codes are copyable only where a copy control exists |

## Gaps

- **The product-boundary model does not exist in the UI.** Every absence is "not published" — a wire fact — while the prompt needs "not decided" — a product fact with an owner. A student cannot tell the two apart today.
- **The orchard copy overreaches.** `perennial-desk.tsx:628-632` says "first fruit in year 4 or later" with no published source field, while `perennial-plan.ts:308-341` is careful to show `yearsToBearing` or "not reported". The sentence should be removed or tied to a published horizon.
- **The fish price is not inspectable.** No card shows the fish price, its catalog entry or the engine's provisional fallback; a student cannot ask "who owns this number?" (`animals-desk.tsx:1488-1520`).
- **Refuge is only a form field.** The only feedback is the seed board's met/short line (`seed-production-card.tsx:112-116`); there is no advisory panel and no explicit "opportunity credit: zero".
- **No substitution path.** A plausible value can never be typed somewhere it is refused with a reason, so the central lesson — "a reasonable number is not a decided number" — has nothing to act on.
- **No receipt.** A refusal exists only in the transient outcome banner and journal (`outcome-banner.tsx:283-380`); there is no card that keeps the attempted value, code and "nothing was written".
- **No doc comparison.** Nothing shows a design sentence beside a seam state, so a doc that drifts ahead of code is undetectable in-product.
- **No Planning desk.** The Office `TABS` list runs Overview through History with no Planning entry (`office-dialog.tsx:76-241`).

## Proposed UX

- **Entry:** a `Planning` tab or section inside an existing planning desk with four cards in a two-column grid stacking at 360 px: Orchard, Fish pond, Refuge, Calibration. Header: "Some numbers are design decisions, not bugs. Each card says who owns its answer." Reuse the office tab shell (`office-dialog.tsx:76-241`).
- **Decision card anatomy:** constant name, owner badge (`product`, `catalog`, `engine`), current state as a full sentence, seam name in small monospace with copy, and one action: `Ask` or `Try a value`.
- **"Not decided" state:** icon plus "Years to bearing is a product decision that has not been made. The orchard cannot show a harvest year yet.", then "Who decides: product design" and the seam. Never a greyed number, dash or empty field.
- **Orchard card:** tree-type picker using catalog labels, then either an engine value ("Bearing in 2 years, from the block record", from `perennial-plan.ts:308-341`) or the not-decided sentence. Remove the invented-horizon copy at `perennial-desk.tsx:628-632`.
- **Fish pond card:** species picker, catalog entry and price, and "No engine fallback is used." When the catalog has no sourced entry, say "Catalog price not registered" and show the provisional binding's issue id rather than a confident number.
- **Refuge panel:** planted acres, total acres, advisory status as a word and "Opportunity credit: 0 - refuge acres are advisory." Reuse the met/short reporting already present (`seed-production-card.tsx:112-116`).
- **Calibration drawer:** cost or yield input, then a documented decision or "not implemented", with the doc sentence quoted beside the state. Escape closes and returns focus.
- **Substitution attempt:** bounded numeric input, unit and range shown, empty by default. On submit the receipt replaces the field state: attempted value, refusal code, seam, "Nothing was written" and the witness that the budget or credit did not change, reusing the receipt stage (`action-dialog.tsx:115,477-510`).
- **Refusal receipt:** stays in the card with a copy-code button and "Try another seam" returning to the same desk. The honest state is restored in the card, never in a toast.
- **Primary flow:** open Planning → read one card → ask for a bearing age → get "not decided" with its owner → try 4 years → get refused → copy the code → move to fish price → see catalog ownership → end on refuge credit of zero.
- **Progressive disclosure:** first visit only the orchard card; fish and refuge unlock after the first refusal; calibration and doc comparison after the student opens a documented decision.

## Data and server needs

- A seam registry `{seamId, constant, owner: 'product'|'catalog'|'engine', state: 'decided'|'undecided'|'not-implemented', reason, docRef?}`. Nothing like it is in the protocol today.
- A refusal response carrying seam id and stable code plus a witness that no budget, credit or state changed.
- The fish price as a catalog entry with its source id and the provisional engine binding's issue id, so the UI can show authority rather than a bare number.
- Refuge advisory status and an explicit zero opportunity credit from the engine, rather than the UI asserting zero.
- The orchard horizon as a published field (the engine already publishes `yearsToBearing`), so no UI copy has to invent one.
- Document claim rows for doc-versus-code comparison, read-only.

## Accessibility

- "Not decided" is a full sentence with an icon, not an empty field or dash; announced as the sentence, not as "blank".
- Money uses `money()` with a unit and acreage uses "acres"; refuge advisory status is a word, not only colour.
- Decision cards are keyboard navigable as a list; seam id and refusal code have labelled copy buttons.
- Refusal appears without a shake; reduced motion shows the static receipt; sound is opt-in.
- Keyboard path: Planning desk → card → request or substitute → refusal receipt → copy code. Escape closes the Calibration drawer and returns focus to the control that opened it.
- At 360 px cards stack, refusal code wraps instead of overflowing, and axe stays serious/critical clean with the substitution attempt open.

## Player mental model and learnability

- **Prerequisites:** the student has seen a value that comes from the engine and one that comes from the catalog.
- **Likely misconception:** "the game has a number somewhere, I just need to find the right field." The drill shows some numbers do not exist on purpose.
- **First success:** asking for a bearing age and getting a clean "not decided" that explains who would decide it.
- **Teaching order:** orchard horizon → fish price authority → refuge advisory → calibration → doc reconciliation.
- **Safe practice:** a planning sandbox where every substitution is discarded and no budget or credit moves.

## Usability risks

- **An invented constant looks official** - prevention: every value carries its owner and undecided fields are never pre-filled; recovery: the decision card shows the seam.
- **A fallback is reintroduced quietly** - prevention: the fish panel shows the catalog entry and absence of a fallback; recovery: the refusal code names the removed path.
- **Trust risk - a doc promises what the code does not do** - prevention: the comparison shows the sentence beside the seam state; recovery: report the doc as wrong rather than building to it.
- **"Not decided" is read as a bug** - prevention: the copy explains it is a deliberate boundary; recovery: the reason names the decision owner.
- **A missing constant is read as zero in a budget field** - prevention: an undecided constant renders the sentence and never `0`, a dash or grey placeholder; recovery: the calibration drawer says who would decide it.
- **The substitution control is disabled with no visible reason** - prevention: it stays enabled and every refusal names the seam, or the reason is text under it; recovery: the decision card.

## Emotional experience and pacing

- **Before:** the satisfaction of filling in every field — the student expects to complete the sheet.
- **During:** a small surprise that some fields refuse to be filled, then the pleasure of a precise refusal.
- **After:** respect for the boundary and a clear sense of what is real versus merely plausible.
- **Peak and ending:** the peak is the first honest "not decided" that explains itself; the ending is a planning sheet where every number is either owned or explicitly open. Remove the temptation to type a guess.

## Juice and feedback moments

- **Honest absence** (level 1): the field settles into a labelled "not decided" state with its seam; reduced motion: static label; sound: none.
- **Substitution refused** (level 2): the invented value returns to the field's true state with a short reason; reduced motion: instant revert; sound: one low click, opt-in.
- **Silently invented constant - a finding** (level 3): the value is held amber with its source and the seam it bypassed until acknowledged; reduced motion: static held row; sound: none — it must not feel like a reward.

## Open questions

- Should students ever see seam names, or only the plain reason?
- Which product decision should be made first — bearing horizon, calibration or refuge credit?
- How do we keep a doc from drifting ahead of code without freezing useful design writing?
- Should the orchard "year 4 or later" sentence be removed now, or only once a published horizon field exists?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The perennial path never returns an arbitrary years-to-bearing value.
- [ ] The fish price comes only from the catalog, with no engine fallback.
- [ ] Refuge acres earn no opportunity credit and stay advisory.
- [ ] Every unavailable seam returns a specific code or documented absence.
- [ ] Any doc claim of an implemented constant is checked against the seam state.
- [ ] No undecided constant ever renders as a number, dash or greyed placeholder; it reads "not decided" with owner and reason.
- [ ] The substitution field is bounded, unit-labelled and never pre-filled with a guess.
- [ ] The refusal receipt stays on the desk with code, seam and "nothing was written".
- [ ] At 360 px decision cards do not overflow and the Calibration drawer closes on Escape with focus returned.
- [ ] A test asserts the fish price comes from the catalog and that an invented bearing age is refused.

## Core dependencies (out of scope)

- Which constants are product decisions is engine and design authority; the UI reports the boundary.
- Catalog price authority belongs to the catalog; the UI displays the entry.
- Opportunity credits and refuge math are engine authority; the UI shows their advisory status.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

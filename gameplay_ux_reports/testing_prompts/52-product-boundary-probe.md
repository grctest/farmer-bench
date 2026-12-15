# Product-boundary probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/52-product-boundary-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard has a strong honest-absence habit ("Not published" with a reason on nearly every desk) and refuge inputs are bounded and validated, but there is no decision-seam drill, no "not decided" state, no substitution-and-refusal control and no calibration drawer, and one orchard sentence states a bearing horizon the UI does not own.

## What the prompt asks for

- No invented years-to-bearing value: the orchard says the horizon is undecided rather than returning an arbitrary number.
- Catalog-authoritative fish price: no engine fallback reintroduced for a price the catalog governs.
- Refuge acres stay advisory: no planted-refuge helper is fabricated to earn an opportunity credit.
- A clean rejection for each unavailable seam: a specific code or a documented absence, never a silent success.
- Docs match code: a documented product decision is not described as an implemented mechanic.
- A Planning desk with Orchard, Fish pond, Field setup refuge and Calibration drawer cards, each showing an engine value, a catalog value, or an honest "not decided yet" with the seam name and reason.
- A "Try an invented value" control that is refused and writes nothing.
- Manual perennial, fish-price and refuge tools where an invented constant is rejected at the boundary.
- An AI job view showing the request, the seam, the code returned and whether anything was written.
- A preview by owner: which seam, who owns the answer (product, catalog or engine), and that "not decided" is possible.
- A refusal receipt kept in place with the attempted value, code, seam and "nothing was written", plus "Try another seam".
- Progressive unlocks: orchard horizon -> fish price and refuge -> calibration and doc comparison.
- Undecided constants never render as a number, dash or greyed placeholder.
- Accessibility: "not decided" as a full sentence with an icon, units on money and acreage, keyboard cards, copyable code, no refusal shake, opt-in sound.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Honest absence for unpublished values | yes | partial | partial | `NotPublished` used across desks, e.g. chain inspector (`chain-view.tsx:197-237`) and lens library (`lens-library.tsx:274-287`); many desks print "Not published - <reason>." |
| Orchard shows bearing state from the engine | partial | partial | partial | `perennial-plan.ts:306-345` reads `yearsToBearing`, bearing age or status; otherwise "not reported" (`:333-334`) |
| Orchard never invents a bearing horizon | no | no | no | Harvest is disabled with "first fruit in year 4 or later; this run may end before it" (`perennial-desk.tsx:633-639`), a UI-authored horizon even though the engine publishes `yearsToBearing` (`observe.ts:1199-1205`) |
| "Not decided yet" state with seam and owner | no | no | no | No "not decided" string exists in `src/_astro/src`; absence is always "not published" or "not reported" |
| Fish price from the catalog, no fallback | no | partial | no | The pond card shows pond stats only (`animals-desk.tsx:1389-1410`); the engine keeps a provisional fish price (`animal-enterprises.ts:58-80`, used `:1349`, `:1598-1610`) with a provisional catalog binding |
| Refuge acres advisory, no opportunity credit | yes | yes | partial | Refuge inputs are hint-labelled (`action-fields.ts:504-517`), validated against total acres (`action-catalog.ts:2528-2538`) and reported met/short in the seed board (`seed-production-card.tsx:112-116`) |
| Invented refuge helper refused | partial | partial | no | The form rejects refuge > total acres (`action-catalog.ts:2532-2538`); there is no helper that could earn a credit |
| Calibration drawer for undecided product constants | no | no | no | Only machine calibration stamps exist (`equipment-desk.tsx:1469-1479`), which are a maintenance concept, not a product decision |
| Substitution control with bounded, unit-labelled input | no | no | no | No "try an invented value" control exists; action fields are bounded (`action-fields.ts:504-517`) but not a probe |
| Refusal receipt with code, seam and "nothing was written" | no | partial | no | Tool refusals produce an outcome banner and journal row with a code (`outcome-banner.tsx:289-395`); no seam id, and no permanent receipt card |
| Docs-versus-code comparison | no | no | no | No surface compares a design sentence with a seam state |
| Specific code or documented absence per seam | partial | partial | partial | Refusals carry engine codes explained by `language.ts`; product seams have no code because no seam model exists |
| Icon + word + colour, units, copyable code | partial | partial | partial | Badges carry words and money uses `money()`; refusal codes are copyable only where a copy control exists |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- **The product-boundary model does not exist in the UI.** Every absence is phrased as "not published" - a wire fact - while the prompt needs "not decided" - a product fact with an owner. A student cannot tell the two apart today.
- **The orchard copy overreaches.** `perennial-desk.tsx:633-639` says "first fruit in year 4 or later" without a published source field, while `perennial-plan.ts:306-345` is careful to show the engine's `yearsToBearing` or "not reported". The sentence should be removed or tied to a published horizon.
- **The fish price is not inspectable.** No card shows the fish price, its catalog entry or the engine's provisional fallback; a student cannot ask "who owns this number?" (`animal-enterprises.ts:58-80`).
- **Refuge is only a form field.** The only feedback is the seed board's met/short line (`seed-production-card.tsx:112-116`); there is no advisory panel and no explicit "opportunity credit: zero".
- **No substitution path.** A plausible value can never be typed somewhere it will be refused with a reason, so the central lesson - "a reasonable number is not a decided number" - has nothing to act on.
- **No receipt.** A refusal exists only in the transient outcome banner and the journal; there is no card that keeps the attempted value, the code and "nothing was written".
- **No doc comparison.** Nothing shows a design sentence beside a seam state, so a doc that drifts ahead of the code is undetectable in-product.

## Proposed UX

- **Entry:** a `Planning` tab or a section inside an existing planning desk with four cards in a two-column grid that stacks at 360 px: Orchard, Fish pond, Refuge, Calibration. A header line: "Some numbers are design decisions, not bugs. Each card says who owns its answer."
- **Decision card anatomy:** constant name, owner badge (`product`, `catalog`, `engine`), current state as a full sentence, seam name in small monospace with copy, and one action: `Ask` or `Try a value`.
- **"Not decided" state:** an icon plus the sentence "Years to bearing is a product decision that has not been made. The orchard cannot show a harvest year yet.", then "Who decides: product design" and the seam id. Never a greyed number, a dash or an empty field.
- **Orchard card:** tree-type picker using catalog labels, then either an engine value ("Bearing in 2 years, from the block record") or the not-decided sentence. The invented-horizon copy in `perennial-desk.tsx` is removed.
- **Fish pond card:** species picker, the catalog entry and its price, and a line "No engine fallback is used." When the catalog has no sourced entry, the card says "Catalog price not registered" and shows the provisional binding's issue id rather than a confident number.
- **Refuge panel:** planted acres, total acres, the advisory status as a word, and an explicit "Opportunity credit: 0 - refuge acres are advisory."
- **Calibration drawer:** cost or yield input, then a documented decision or "not implemented", with the doc sentence quoted beside the state.
- **Substitution attempt:** bounded numeric input, unit and range shown, empty by default. On submit the receipt replaces the field state: attempted value, refusal code, seam, "Nothing was written", and the witness that the budget or credit did not change.
- **Refusal receipt:** stays in the card, with a copy-code button and "Try another seam" returning to the same desk. The honest state is restored in the card, never in a toast.
- **Primary flow:** open Planning -> read one card -> ask for a bearing age -> get "not decided" with its owner -> try 4 years -> get refused -> copy the code -> move to the fish price -> see catalog ownership -> end on the refuge credit of zero.
- **Progressive disclosure:** first visit only the orchard card; fish and refuge unlock after the first refusal; calibration and doc comparison after the student opens a documented decision.

## Data and server needs

- A seam registry: `{seamId, constant, owner: 'product'|'catalog'|'engine', state: 'decided'|'undecided'|'not-implemented', reason, docRef?}`. Nothing like it is in the protocol today.
- A refusal response carrying the seam id and a stable code, plus a witness that no budget, credit or state changed.
- The fish price as a catalog entry with its source id, and the provisional engine binding's issue id (`animal-enterprises.ts:58-80`), so the UI can show authority rather than a bare number.
- Refuge advisory status and an explicit zero opportunity credit from the engine, rather than the UI asserting zero.
- The orchard horizon as a published field (the engine already publishes `yearsToBearing` and a horizon, `observe.ts:1199-1205`), so no UI copy has to invent one.
- Document claim rows for the doc-versus-code comparison, read-only.

## Accessibility

- "Not decided" is a full sentence with an icon, not an empty field or a dash; it is announced as the sentence, not as "blank".
- Money uses `money()` with a unit and acreage uses "acres"; the refuge advisory status is a word, not only a colour.
- The decision cards are keyboard navigable as a list; the seam id and refusal code have labelled copy buttons.
- Refusal appears without a shake; reduced motion shows the static receipt; sound is opt-in.
- Keyboard path: Planning desk -> card -> request or substitute -> refusal receipt -> copy code. Escape closes the Calibration drawer and returns focus to the control that opened it.
- At 360 px the four cards stack, the refusal code wraps instead of overflowing, and axe stays serious/critical clean with the substitution attempt open.

## Player mental model and learnability

- **Prerequisites:** the student has seen a value that comes from the engine and one that comes from the catalog.
- **Likely misconception:** "the game has a number somewhere, I just need to find the right field." The drill shows that some numbers do not exist on purpose.
- **First success:** asking for a bearing age and getting a clean "not decided" that explains who would decide it.
- **Teaching order:** orchard horizon -> fish price authority -> refuge advisory -> calibration -> doc reconciliation.
- **Safe practice:** a planning sandbox where every substitution is discarded and no budget or credit moves.

## Usability risks

- **An invented constant looks official** - prevention: every value carries its owner and undecided fields are never pre-filled; recovery: the decision card shows the seam.
- **A fallback is reintroduced quietly** - prevention: the fish panel shows the catalog entry and the absence of a fallback; recovery: the refusal code names the removed path.
- **Trust risk - a doc promises what the code does not do** - prevention: the comparison shows the sentence beside the seam state; recovery: report the doc as wrong rather than building to it.
- **"Not decided" is read as a bug** - prevention: the copy explains it is a deliberate boundary; recovery: the reason names the decision owner.
- **A missing constant is read as zero in a budget field** - prevention: an undecided constant renders the sentence and never `0`, a dash or a grey placeholder; recovery: the calibration drawer says who would decide it.
- **The substitution control is disabled with no visible reason** - prevention: it stays enabled and every refusal names the seam, or the reason is text under it; recovery: the decision card.

## Emotional experience and pacing

- **Before:** the satisfaction of filling in every field - the student expects to complete the sheet.
- **During:** a small surprise that some fields refuse to be filled, then the pleasure of a precise refusal.
- **After:** respect for the boundary and a clear sense of what is real versus what is merely plausible.
- **Peak and ending:** the peak is the first honest "not decided" that explains itself; the ending is a planning sheet where every number is either owned or explicitly open. Remove the temptation to type a guess.

## Juice and feedback moments

- **Honest absence** (level 1): the field settles into a labelled "not decided" state with its seam; reduced motion: static label; sound: none.
- **Substitution refused** (level 2): the invented value returns to the field's true state with a short reason; reduced motion: instant revert; sound: one low click, opt-in.
- **Silently invented constant - a finding** (level 3): the value is held amber with its source and the seam it bypassed until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should students ever see seam names, or only the plain reason?
- Which product decision should be made first - bearing horizon, calibration, or refuge credit?
- How do we keep a doc from drifting ahead of the code without freezing useful design writing?

## Acceptance criteria

- [x] A student can read owner-less absences without JSON: "Not published - reason" is used across desks (e.g. `chain-view.tsx:197-237`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - the substitution probe does not exist yet.
- [ ] The result is visible in the journal/inbox and inspectable - no seam result is recorded.
- [ ] The perennial path never returns an arbitrary years-to-bearing value - the plan reads the engine field or says "not reported" (`perennial-plan.ts:306-345`), but the desk's harvest copy still states "year 4 or later" (`perennial-desk.tsx:633-639`).
- [ ] The fish price comes only from the catalog, with no engine fallback - the engine keeps a provisional price (`animal-enterprises.ts:58-80`) and the UI shows neither.
- [x] Refuge acres earn no opportunity credit and stay advisory - the UI has no credit helper and the seed board reports met/short (`seed-production-card.tsx:112-116`).
- [ ] Every unavailable seam returns a specific code or a documented absence - no seam model exists.
- [ ] Any doc claim of an implemented constant is checked against the seam state - no comparison view.
- [ ] No undecided constant ever renders as a number, a dash or a greyed placeholder; it reads "not decided" with its owner and reason.
- [ ] The substitution field is bounded, unit-labelled and never pre-filled with a guess.
- [ ] The refusal receipt stays on the desk with the code, the seam and "nothing was written".
- [ ] At 360 px the decision cards do not overflow, and the Calibration drawer closes on Escape with focus returned.
- [ ] A test asserts the fish price comes from the catalog and that an invented bearing age is refused.

## Core dependencies (out of scope)

- Which constants are product decisions is an engine and design authority; the UI reports the boundary.
- Catalog price authority belongs to the catalog; the UI displays the entry.
- Opportunity credits and refuge math are engine authority; the UI shows their advisory status.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

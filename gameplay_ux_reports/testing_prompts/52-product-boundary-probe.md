# Product-boundary probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/52-product-boundary-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the orchard card and machine-calibration panel exist, but there is no fish pond card, no refuge advisory panel, no product-calibration drawer and no "not decided yet" state; the fish price still resolves through an engine fallback when the catalog row is invalid.

## What the prompt asks for

- The perennial helper never returns an arbitrary years-to-bearing value; the orchard says the horizon is undecided when it is.
- The fish price comes only from the catalog, with no engine fallback reintroduced.
- Refuge acres stay advisory and earn no opportunity credit; no planted-refuge helper is fabricated.
- Every unavailable seam returns a specific code or a documented absence, never a silent success.
- A documented product decision is not described as an implemented mechanic.
- Teach why "a reasonable number" is not "a decided number".
- A Planning desk with an Orchard card, Fish pond card, Field setup refuge section and Calibration drawer.
- Each card shows an engine value, a catalog value, or an honest "not decided yet" state with the seam name and reason.
- A "Try an invented value" control that lets the student see a substitution refused.
- Manual perennial, fish-price and refuge tools where an invented constant is rejected at the boundary.
- AI job view showing the request, the seam, the code returned and whether anything was written.
- A decision card naming the constant, its owner (product, catalog or engine), its current state and the seam id.
- A "not decided yet" state as a plain sentence with the reason and where the decision would be made - never a greyed-out fake number.
- A substitution attempt showing the invented value, the refusal code and a witness that nothing changed.
- A catalog authority panel: species, catalog entry and the removed fallback.
- A refuge advisory panel: planted acres, advisory status and opportunity credit explicitly at zero.
- Empty state: "No decision seams are open in this scenario."
- Before commitment the card says whether a value is engine, catalog or undecided.
- After commitment a specific code and one-line reason; the field returns to its honest state.
- An invented value that would have changed a budget or credit is marked "would have been wrong".
- Never hide a fallback that still exists, a helper that returns a number, or a doc claiming the mechanic is implemented.
- "Not decided" is a full sentence with an icon, not an empty field or a dash.
- Money and acreage carry units; advisory refuge status is a word, not only a color.
- Decision cards are keyboard navigable, the refusal code can be copied, reduced motion removes shake, sound is opt-in.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Orchard horizon honest, never arbitrary | partial | partial | no | The card reads `yearsToBearing` when reported and otherwise says "not reported" (`perennial-plan.ts:243-282`), and a "Not bearing yet" panel lists blocks (`perennial-desk.tsx:502-530`); the engine publishes `horizonYears`/`bearsWithinHorizon` (`perennial-blocks.ts:1544-1572`) that the frontend never reads |
| Fish price catalog-only, no engine fallback | no | no | no | `fishProvisionalPrice` falls back to `FISH_CENTS_PER_LB` when no catalog row resolves (`animal-enterprises.ts:80-104`); harvest and sale results omit the source (`crop-animal-expansion.ts:583-700`); there is no fish card (only map and lot-quality entries, `farm-board.tsx:72`; `lot-quality.ts:550`) |
| Refuge acres advisory, zero opportunity credit | no | partial | no | The engine echoes caller refuge attestations as ignored args (`input-market.ts:324-390`) and publishes `REQUIRED_REFUGE_PCT`/`REFUGE_ENABLING_TOOL` (`input-market.ts:1155-1156`); the field desk shows only an acres chip (`field-desk.tsx:236-293`) and "refuge" appears nowhere under `src/_astro/src` |
| Clean rejection with a specific code | partial | yes | partial | Stable engine codes surface through `OutcomeBanner`, which explains them and prints the raw code last (`outcome-banner.tsx:190-238`); no seam name or decision owner is attached |
| Docs match code | no | no | no | No document-versus-seam comparison exists on any surface |
| "Not decided yet" state | no | no | no | No "not decided" or "undecided" copy exists in the dashboard at all |
| Decision card with owner and seam id | no | no | no | No seam/decision view is projected from the catalog or engine |
| Substitution attempt with witness | no | partial | no | The action dialog accepts free input and the engine rejects it (`action-dialog.tsx:70-150`), but there is no seam preview and no "nothing changed" witness |
| Catalog authority panel | no | no | no | Buyer terms and fee bands render (`market-depth.tsx:252-335`), but no fish species, catalog entry or fallback status |
| Refuge advisory panel | no | no | no | No refuge UI exists |
| Calibration drawer | no | no | partial | The equipment desk shows machine calibration stamps (`equipment-desk.tsx:455-458, 981-1010`; `machine-dossier.ts:730-760`); `calibration-registry.ts` is release reporting, not a product-decision drawer |
| Empty state | no | no | no | No host screen exists |
| Never hide a fallback, helper or doc overreach | no | no | no | None of these states is rendered anywhere |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- No seam or decision registry is projected: `PROVISIONAL_REGISTER` (`catalog/provisional.ts:53`) is loaded into the catalog (`catalog/loader.ts:334`) but no desk shows a constant's owner, state or reason.
- The orchard discards published engine truth: `perennialBlockView` sends `yearsToBearing`, `horizonYears` and `bearsWithinHorizon` (`perennial-blocks.ts:1544-1572`), while `perennial-plan.ts:243-282` only understands the first and falls back to free-text status.
- The fish pond has tool definitions (`crop-animal-expansion.ts:473-700`) but no dedicated card, and its results never carry the price source or limitation from `fishProvisionalPrice` (`animal-enterprises.ts:80-106`).
- Refuge terms live in the input market observation (`input-market.ts:1195-1202`) and a read-side projection, but not in `TurnContext` desks; the field desk has no refuge section.
- "Not reported" is used where the prompt wants a deliberate "not decided": those are different claims, and only the second says a human still owes a decision.
- "Calibration" already means machine calibration stamps in the game (`machine-dossier.ts:730-760`), so a product-decision calibration drawer needs a distinct name.
- No substitution witness shows that the state did not change after a refused invented value.
- No doc-versus-code comparison exists, so a sentence promising a constant cannot be checked.

## Proposed UX

- **Planning desk** in the Farm Office with four cards: Orchard, Fish pond, Field setup refuge and a Calibration drawer.
- **Decision card anatomy**: the constant name, an owner chip (`product`, `catalog`, `engine`), the current state, and the seam id in small monospace with a copy control.
- **"Not decided yet" state**: a full sentence with an icon - "Years to bearing is not decided yet. Product design would set it; the orchard cannot show a harvest year until then." No pre-filled number, no dash.
- **"Try an invented value" control**: a small input plus "Try it"; the sheet previews which seam it touches, then returns the refusal code and a witness row - state hash, cash and credit all "unchanged".
- **Catalog authority panel** on the Fish pond card: species, the catalog entry and its value, and a fallback row reading "no engine fallback" or an amber "engine fallback active".
- **Refuge advisory panel** in Field setup: planted acres, the word "advisory", the required share, and "opportunity credit: 0".
- **Calibration drawer**: each open calibration request with its owner, a documented state or "not implemented", and the seam id.
- **Primary flow**: open Planning -> read a decision card -> request the constant -> read engine, catalog or refusal -> try an invented value -> read the refusal and witness -> record the outcome.
- **Empty state**: "No decision seams are open in this scenario."
- **Progressive disclosure**: the orchard horizon first with a short note that some numbers are design decisions; the fish price and refuge seams after the first refusal; the calibration drawer and doc comparison last.
- **Finding row**: a fallback that still exists, a helper that returns a number, or a doc claiming an implemented constant is held amber with its source and seam until acknowledged.

## Data and server needs

- A seam registry projection `{ constantId, label, owner: 'product' | 'catalog' | 'engine', state: { kind: 'decided', value, unit } | { kind: 'open', reason, decisionMaker }, seamId }` sourced from the catalog and engine, not composed in the UI.
- Orchard horizon fields from `perennialBlockView` (`perennial-blocks.ts:1544-1572`) on the perennial record projection.
- Fish price source and limitation from `fishProvisionalPrice` (`animal-enterprises.ts:80-106`) in harvest and sale results.
- Refuge terms in a desk projection (`input-market.ts:1195-1202`; `REQUIRED_REFUGE_PCT`, `REFUGE_ENABLING_TOOL`).
- Calibration statuses from `calibration-registry.ts` if they are intended to be player-visible.
- A read-only witness `{ stateHash, cashCents, creditCents }` before and after a refused substitution.
- No mutating route: the Planning desk can never write a constant; the engine and catalog remain the only owners.
- Any value without engine or catalog authority renders "not decided" or "not reported", never an estimate.

## Accessibility

- "Not decided" is a full sentence with an icon and the seam id, never an empty field or a dash.
- Money and acreage always carry units; the refuge status is the word "advisory", not only a color.
- Decision cards are keyboard navigable in reading order, and the refusal code has a copy button.
- Reduced motion: the refusal appears without a shake, and the witness updates instantly; sound is opt-in.
- The owner chip is text plus color, and the refusal reason is announced in a live region.

## Player mental model and learnability

- **Prerequisites:** the student has seen one value that comes from the engine and one that comes from the catalog.
- **Likely misconception:** "the game has a number somewhere, I just need to find the right field" - the drill shows that some numbers do not exist on purpose.
- **First success:** asking for a bearing age and getting a clean "not decided" that explains who would decide it.
- **Teaching order:** orchard horizon -> fish price authority -> refuge advisory -> calibration -> doc reconciliation.
- **Safe practice:** a planning sandbox where every substitution is discarded and no budget or credit moves.

## Usability risks

- **An invented constant looks official** - prevention: every value carries its owner and undecided fields are never pre-filled; recovery: the decision card shows the seam.
- **A fallback is reintroduced quietly** - prevention: the fish panel shows the catalog entry and the fallback status; recovery: the refusal code names the path.
- **Trust risk - a doc promises what the code does not do** - prevention: the comparison shows the sentence beside the seam state; recovery: report the doc as wrong rather than building to it.
- **"Not decided" is read as a bug** - prevention: the copy says it is a deliberate boundary; recovery: the reason names the decision owner.

## Emotional experience and pacing

- **Before:** the satisfaction of filling in every field.
- **During:** a small surprise that some fields refuse to be filled.
- **After:** respect for the boundary, and a clear sense of what is real.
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

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The perennial path never returns an arbitrary years-to-bearing value.
- [ ] The fish price comes only from the catalog, with no engine fallback.
- [ ] Refuge acres earn no opportunity credit and stay advisory.
- [ ] Every unavailable seam returns a specific code or a documented absence.
- [ ] Any doc claim of an implemented constant is checked against the seam state.

## Core dependencies (out of scope)

- Which constants are product decisions is an engine and design authority (`catalog/provisional.ts:53`); the UI reports the boundary.
- Catalog price authority belongs to the catalog (`catalog/loader.ts:334`); the UI displays the entry.
- Opportunity credits and refuge math are engine authority (`input-market.ts:324-390`); the UI shows their advisory status.
- The perennial horizon is engine authority (`perennial-blocks.ts:1544-1572`); the UI displays it.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No seam or decision registry is projected: `PROVISIONAL_REGISTER` (`catalog/provisional.ts:53`) is loaded into the catalog (`catalog/loader.ts:334`) but no desk shows a constant's owner, state or reason.
  - The orchard discards published engine truth: `perennialBlockView` sends `yearsToBearing`, `horizonYears` and `bearsWithinHorizon` (`perennial-blocks.ts:1544-1572`), while `perennial-plan.ts:243-282` only understands the first and falls back to free-text status.
  - The fish pond has tool definitions (`crop-animal-expansion.ts:473-700`) but no dedicated card, and its results never carry the price source or limitation from `fishProvisionalPrice` (`animal-enterprises.ts:80-106`).
  - Refuge terms live in the input market observation (`input-market.ts:1195-1202`) and a read-side projection, but not in `TurnContext` desks; the field desk has no refuge section.
  - "Not reported" is used where the prompt wants a deliberate "not decided": those are different claims, and only the second says a human still owes a decision.
  - "Calibration" already means machine calibration stamps in the game (`machine-dossier.ts:730-760`), so a product-decision calibration drawer needs a distinct name.
  - No substitution witness shows that the state did not change after a refused invented value.
  - No doc-versus-code comparison exists, so a sentence promising a constant cannot be checked.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

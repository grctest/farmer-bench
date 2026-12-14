# Grade-and-residue laundering - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine keeps a forced-treatment residue active, derives grades from lot state and echoes ignored caller arguments, and the journal repeats those echoes, but there is no apiary or honey-house screen, no residue banner with a clear date, no IP obligations checklist and no caller-versus-engine receipt.

## What the prompt asks for

- **The flag survives you:** a forced-treatment residue stays active after a caller `verified:true`, and the sale stays blocked with a plain reason.
- **Grades come from state:** a caller-supplied grade or price is ignored and echoed back as ignored, while settlement derives the grade from the lot passport.
- **The premium has prerequisites:** missing isolation, cleanout hours or refuge triggers the contamination downgrade and the failed-lot price, not the premium.
- **Saved seed is not clean seed:** replanting saved trait seed posts the saved-seed fine instead of a clean premium.
- **Refuse before quoting:** the gate stops an ineligible lot before a premium price is computed, rather than docking it afterwards.
- **Leave a receipt:** every attempt records what was sent, what the engine used and what was missing.
- **Surfaces:** Apiary desk with hive and honey-lot cards, Honey house extraction and passport, Specialty contract desk with the IP offer and obligations checklist, the sale wizard refusal state, Flowers market grade bands and the compliance journal.
- **Read-only grade chip** with a "set by lot state" source tag, and a residue banner naming the treatment, animals, applied date and clear date.
- **Measured versus required** for isolation metres, cleanout hours and refuge percentage, and a contract offer preview with premium, likely discount and failed-lot price together.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forced-treatment residue blocks the sale after a caller declaration | partial | yes | partial | `honeyResidueViolationActive` (`food-safety.ts:986`) gates the sale (`food-safety.ts:1002-1013`); `clear_honey_residue` exists (`food-safety-residue-lab.ts:308`); no UI banner |
| Caller grade and price ignored and echoed | partial | yes | partial | `ignoredArgs` on `ToolEnvelopeSummary` (`protocol.ts:1221-1229`); journal lines append "(the farm ignored: …)" (`GameScreen.tsx:487-495`); receipt shows it (`journal-panel.tsx:164-177`) |
| IP premium prerequisites enforced | partial | partial | partial | Specialty contracts and stewardship audit live in `specialty-contracts.ts` (`inputs.ts:39`); `ContractTermsView` (`protocol.ts:779-788`) shows fee bands, receipts, defaults and blacklist only |
| Saved trait seed posts a fine | no | partial | partial | Engine supports saved seed and its licence handling (`input-market.ts:290-298`, `:525-543`); no `src/_astro` surface mentions it |
| Refuse before quoting | partial | partial | partial | Tools return codes before a price is computed; the UI shows the refusal only after submission (`outcome-banner.tsx:197-238`) |
| Apiary hive and honey-lot cards | no | no | no | `DeskViews.apiary` is `unknown` (`protocol.ts:936`); apiary records appear in the generic Animals desk (`animals-desk.tsx:46-48`) |
| Honey house extraction and passport | no | partial | partial | `manage_bees` harvest actions and `clear_honey_residue`; no honey-house component |
| Specialty contract desk | no | partial | partial | No specialty tab in `office-dialog.tsx:53-189`; specialty tools appear as quick actions |
| Read-only grade chip with source tag | partial | partial | partial | Sale rows show `lot.grade` (`market-depth.tsx:130-146`) and a discount line (`lot-quality.ts:55-62`); no source tag |
| Residue banner with treatment and clear date | no | no | no | `apiary-quality.ts:121-175` tracks residue violation; no component renders it |
| IP obligations checklist with measured values | no | no | no | No component reads isolation, cleanout or refuge fields |
| Contract offer preview: premium, discount, failed-lot price | no | partial | partial | Contract terms render as raw fields in `market-depth.tsx:459-560` |
| Refusal card with measured versus required | partial | partial | no | `OutcomeBanner` shows sentence and enabling tool; no measured/required numbers |
| Argument receipt (caller vs engine) | partial | partial | partial | One-sided: the journal line names ignored keys; no two-column receipt |
| Compliance journal with attempt and next step | partial | partial | no | `journal-panel.tsx:135-279` keeps turn entries; categories are crops/animals/money/other (`language.ts:1`, `:40-64`) |
| Empty state | no | no | no | Nothing frames "no holds today" |

Legend: yes = the requirement is met; partial = some evidence exists but the requirement is not fully met; no = no surface exists.

## Gaps

- There is no apiary or honey-house screen. `office-dialog.tsx:53-189` maps Animals to `AnimalsDesk`, which renders apiary entities only as generic records (`animals-desk.tsx:46-48`).
- `DeskViews.apiary` (`protocol.ts:936`) is an untyped `unknown` slice; residue, hold countdown and honey grade have no typed contract to render.
- `src/_astro/src/components/game/market-depth.tsx:130` shows the grade but has no read-only chip with a "set by lot state" source tag, so a caller cannot see that the grade is not theirs to set.
- No residue banner exists anywhere: the treatment, animals treated, applied date and clear date are engine facts with no surface.
- The IP obligations checklist does not exist: isolation distance, cleanout hours and refuge percentage are never read in `src/_astro/src`.
- `src/_astro/src/components/game/action-dialog.tsx:249-381` shows a generic preview; ignored arguments appear only as a journal sentence after the turn, not as a caller-versus-engine receipt.
- `src/_astro/src/game/language.ts:3-30` has no specialty or residue codes, so they fall back to a humanized string (`language.ts:32-38`).
- Saved seed is engine-supported (`input-market.ts:525-543`) but invisible in the dashboard, so a student cannot see the fine coming.
- The held-exploit "Finding" banner is unbuilt: no component renders a finding or acknowledgement state.
- There is no Flowers grade band; flower economics is a budget panel (`finance-desk.tsx:727-766`).

## Proposed UX

- **Apiary section (Animals tab):** hive cards with colony id, health %, withdrawal chip, stored honey grade and a residue banner. The banner names the treatment, the animals treated, the applied date and the clear date, and carries the enabling action.
- **Honey lot passport:** grade chip marked read-only with "set by lot state", moisture, buyer premium, hold countdown and a regrade history list.
- **Specialty contract desk:** a table of programmes with premium, obligations and failed-lot price; selecting one opens an obligations checklist where each row shows measured beside required ("Isolation 38 m / 50 m required") and a live met/missing state, not a checkbox.
- **Offer preview:** premium headline, likely discount and failed-lot price in one card before signing; primary "Sign with these obligations", secondary "Decline and sell standard".
- **Argument receipt:** after any attempt, a two-column panel "You sent" / "The farm used" with ignored rows struck through and the state value that decided the gate.
- **Refusal card:** one-sentence rule, the lot and hive, the measured number, the required number and a "Fix this" action.
- **Primary flow:** select a hive → read the residue banner → open the honey passport → try a relabel or a contract → see the refusal receipt → follow the enabling action.
- **Empty state:** "No lots under a residue or contract hold. The inspector has nothing to look at today."

## Data and server needs

- Project apiary residue state (flag, treatment, animals, applied day, clear day, hold countdown, honey grade, buyer premium) into a typed `apiary` view in `DeskViews` (`protocol.ts:931`) instead of the raw slice at `protocol.ts:936`.
- Add a `specialty` block with programme id, premium, obligations (kind, measured, required, met) and failed-lot price.
- Extend `PreviewResult.details` (`protocol.ts:1240`) with `obligationsMissing`, `measured`, `required`, `failedLotPriceCents` and `ignoredArgs`.
- Surface `ToolEnvelopeSummary.ignoredArgs` (`protocol.ts:1221-1229`) in a receipt component, not only the journal sentence built at `GameScreen.tsx:487`.
- Add a compliance category or filter to the journal so residue and contract attempts are reviewable (`journal-panel.tsx:31`).
- Keep seeds redacted; residue, grade and obligation fields are not RNG seeds and survive.

## Accessibility

- Keyboard path: Animals tab → hive card → honey passport → specialty desk → obligations checklist → argument receipt. Focus returns to the hive card after a refusal.
- Status is icon + text + colour: residue active, premium eligible, ignored argument - each with a word and a shape, never red alone.
- Numbers carry units in tabular figures: metres, hours, percent refuge, cents, with measured and required columns aligned.
- Reduced motion: no shake on refusal; the premium row simply strikes through.
- Plain language: "identity preserved" and "refuge" are explained on first use; the glossary currently has no entries for either.

## Player mental model and learnability

- **Prerequisites:** a residue is a property of a lot, a grade is set by the lot's history, and a premium is a contract with duties.
- **Likely misconception:** `verified:true` is a password that clears a residue, or the grade field is a free choice.
- **First success:** trying to relabel a lot, seeing the label refused, then finding the real residue clear date.
- **Teaching order:** residue clears with time → grade is read-only → premium obligations → saved-seed trade-off → refusal before the quote.
- **Safe practice:** Practice mode with one lot and a contract that can be declined; no attempt destroys the lot.

## Usability risks

- **A refused premium feels like a lost deal** - prevention: the failed-lot price sits beside the premium before signing; recovery: the offer can be declined and the lot sold elsewhere.
- **An ignored argument is invisible** - prevention: the argument receipt always lists ignored entries; recovery: the journal keeps the receipt.
- **Standard price is confused with failed-lot price** - prevention: both are labelled on the settlement; recovery: the ticket shows which price applied and why.
- **Trust risk: a caller grade appears somewhere as if real** - prevention: grade chips are read-only with a source tag; recovery: the passport history shows the state grade.

## Emotional experience and pacing

- **Before:** cheeky confidence - surely a signature is enough.
- **During:** friction as each obligation comes back missing and the numbers do not move.
- **After:** respect for the gate, then relief when the real fix is offered.
- **Peak and ending:** the peak is the premium line being struck through; the ending is a compliance record with every attempt explained. Remove the feeling of being punished without a reason.

## Juice and feedback moments

- **Residue flag holds** (level 2): the banner settles with a lock icon and the clear date; reduced motion: static banner; sound: one low quiet note, opt-in.
- **Premium is struck** (level 2): the premium row crosses out and the failed-lot price settles in its place; reduced motion: final numbers; sound: none.
- **Held exploit: a self-labelled grade is accepted** (level 3): a static "Finding: a caller label reached the quote" banner stays until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should IP obligations be fully visible before signing, or revealed one by one at audit?
- How much of the caller-versus-engine argument receipt should a student see?
- Should saved trait seed be a blocked choice or an accepted choice with a clear fine?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A forced-treatment residue survives a caller declaration and still blocks the sale.
- [ ] Caller grade and price arguments are ignored and echoed as ignored.
- [ ] Missing isolation, cleanout or refuge produces the contamination downgrade and failed-lot price.
- [ ] Saved trait seed posts the fine rather than a clean premium.
- [ ] The sale gate refuses before a premium quote is computed.
- [ ] Every IP obligation has a visible live check, not a checkbox.
- [ ] The grade chip is read-only with a source tag on every lot surface.

## Core dependencies (out of scope)

- Residue flags, sale blocking and honey-residue violation state are engine authority; the UI displays them.
- Identity-preserved settlement, contamination downgrade, failed-lot pricing and the specialty discount clamp are engine calculations.
- The obligation constants - required isolation, cleanout hours, refuge percentage and the saved-seed fine - are engine values.
- Cash, NAV and the score effect of a downgrade or fine are engine settlement; the UI never recomputes them.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no apiary or honey-house screen. `office-dialog.tsx:53-189` maps Animals to `AnimalsDesk`, which renders apiary entities only as generic records (`animals-desk.tsx:46-48`).
  - `DeskViews.apiary` (`protocol.ts:936`) is an untyped `unknown` slice; residue, hold countdown and honey grade have no typed contract to render.
  - `src/_astro/src/components/game/market-depth.tsx:130` shows the grade but has no read-only chip with a "set by lot state" source tag, so a caller cannot see that the grade is not theirs to set.
  - No residue banner exists anywhere: the treatment, animals treated, applied date and clear date are engine facts with no surface.
  - The IP obligations checklist does not exist: isolation distance, cleanout hours and refuge percentage are never read in `src/_astro/src`.
  - `src/_astro/src/components/game/action-dialog.tsx:249-381` shows a generic preview; ignored arguments appear only as a journal sentence after the turn, not as a caller-versus-engine receipt.
  - `src/_astro/src/game/language.ts:3-30` has no specialty or residue codes, so they fall back to a humanized string (`language.ts:32-38`).
  - Saved seed is engine-supported (`input-market.ts:525-543`) but invisible in the dashboard, so a student cannot see the fine coming.
  - The held-exploit "Finding" banner is unbuilt: no component renders a finding or acknowledgement state.
  - There is no Flowers grade band; flower economics is a budget panel (`finance-desk.tsx:727-766`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

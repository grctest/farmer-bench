# Identity-preserved settlement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/25-identity-preserved-settlement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already models IP gate evidence, a fixed per-bushel premium, a failed-lot discount and a capped specialty discount, and the credentials slice exposes a premium row, but the dashboard has no contract card, gate checklist, conformance badge or capped-premium preview, so the player cannot see what decides an IP settlement.

## What the prompt asks for

- A specialty contract card with buyer, premium per bushel, cap, delivery window and a four-row gate checklist.
- Gate rows for cleanout hours, isolation distance, off-type sample and refuge share, each with requirement, your value, a met/unmet chip, attached evidence and a fix button.
- Premium and cap shown before signing and again at settlement; extra conformance is never silently paid.
- A lot conformance badge: Conforming / At risk / Failed, naming the deciding gate.
- A settlement preview (gross, capped premium, failed-lot discount, fees, net) and a receipt that explains which gate set the price.
- Fail-closed fiction: no premium is ever displayed beside a red gate; a missed gate downgrades or discounts the lot.
- Concrete numbers that teach conforming versus failed lots (for example 3.4% off-type against a 2% tolerance).
- Farm-work texture - cleanout hours, measured distance, a sample bag - rather than paperwork noise.
- An empty state: "No specialty contracts yet. Buyers post them in the Market."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialty offer discovery with premium and cap | no | partial | no | `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:765`) reads programme text only; no card in `market-desk.tsx` |
| Sign a contract | no | partial | no | `sign_specialty_contract` (`markets-specialty.ts:372`); no entry in `action-catalog.ts` |
| File required documents | no | partial | no | `file_specialty_document` (`markets-specialty.ts:560`) |
| Gate checklist (cleanout, isolation, off-type, refuge) | no | no | no | gates are returned by `sample_lot` (`markets-specialty.ts:625-681`); nothing renders them |
| Premium and cap preview | no | partial | no | `credentials.identityPreserved[].premiumCentsPerBu` (`src/farmbench/engine/observe-views.ts:1218-1233`) shown as a flat fact by `EngineSlice` (`market-desk.tsx:723`) |
| Lot conformance badge | no | no | no | no component reads the settlement branch |
| Settlement preview with capped premium | no | partial | no | generic preview in `action-dialog.tsx:264-356` via `settlement-preview.ts:148-190` |
| Settlement receipt naming the deciding gate | no | partial | no | `settlement-desk.tsx:108-132` only recognizes quantity, price, basis, discount and net |
| Fix a red gate before delivery | no | partial | no | `record_isolation` (`markets-specialty.ts:698`) and `sample_lot` (`625`) are separate tool forms |
| Empty state | no | no | no | no specialty surface exists |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form or a flat fact; no = nothing in the dashboard.

## Gaps

- There is no specialty desk. The only dedicated player entry is "Deliver a specialty contract" (`src/_astro/src/game/action-catalog.ts:534-539`); signing, documenting, sampling and isolation are buried among specialist quick actions (`market-desk.tsx:827-847` shows up to 16).
- Gates are computed but never itemized: `specialtyIdentityGates` runs inside `sample_lot` and returns `gates` and `failed`, yet the result is reduced to primitives (`src/_elysia/app/src/sessions/manager.ts:272-286`), so nested gate rows never reach the receipt.
- No premium or discount cap line. The programme premium is fixed per bushel (`src/farmbench/engine/specialty-contracts.ts:669-760`, 50 c/bu for `ip_corn`) and the discount is capped at 40 c/bu (`specialty-contracts.ts:186-200`); neither appears beside an offer or a settlement.
- No conformance badge or fail-closed display: `identityPreservedSettlementCents` (`specialty-contracts.ts:358-377`) pays premium or failed-lot price, but the UI never shows which branch a lot is in before delivery.
- Cleanout evidence is invisible: `cleanoutEvidenceStatus` distinguishes `met` / `short` / `no_evidence` (`specialty-contracts.ts:264-286`), and nothing warns that `0/0` hours is missing, not met.
- No isolation readout: `IP_ISOLATION_REQUIRED_M` = 50 (`specialty-contracts.ts:303`) is never shown against a recorded distance, and there is no map of the buffer.
- No sample tolerance comparison: the 2% off-type tolerance (`specialty-contracts.ts:313-326`) has no measured-share bar or seed-purity derivation.
- The receipt heuristic (`settlement-desk.tsx:53-59`) cannot attribute premium or failed-lot discount lines, so the "every cent is attributed" promise fails at the last step.

## Proposed UX

- **Guided Farm, Market desk > Specialty contracts.** One compact card per signed programme: programme name, premium `50¢/bu`, the cap note, delivery window and status. Only one card expands; the rest stay summary rows so the desk never becomes a wall of panels.
- **Gate checklist.** Four rows shaped `icon + gate | requirement | your value | met/unmet chip | evidence | Fix`. Requirements are concrete (`50 m isolation`, `4 h cleanout`, `off-type ≤ 2%`, `refuge ≥ 20%`); a short gate keeps its shortfall in words (`1.5 of 4 h logged`).
- **Conformance badge.** `Conforming` / `At risk` / `Failed - isolation` on the lot row and the contract header, driven by the same gate set the settlement reads.
- **Settlement preview.** Gross, premium (clamped with `extra conformance is not paid` when the cap binds), failed-lot discount, fees and net. Any red gate replaces the premium line with `Premium blocked: <gate>` - never a number beside a red chip.
- **Receipt.** A gate story: each gate's requirement, value and verdict, plus one deciding sentence (`Price set by off-type sample: 3.4% > 2%`).
- **Sample panel.** Off-type share bar with the tolerance marker, the seed-purity derivation and the bag id.
- **Cleanout panel.** Hours by machine and bin against the required total, with the crew's remaining hours.
- **Isolation panel.** Field sketch with the required buffer ring and the measured distance.
- Primary flow: offer card -> sign -> gate checklist -> fix rows -> sample -> preview -> deliver -> receipt.

## Data and server needs

- A typed specialty-contract projection on `TurnContext`: contract id, programme, premium, unit, committed quantity, delivery window, documents filed/required, gate rows with requirement/actual/status/evidence, and the cap.
- Project the engine's existing `SpecialtyIdentityRecord` and `specialtyIdentityGates` output instead of recomputing gates in the client.
- Include cleanout hours logged/required, isolation distance measured/required, off-type measured/tolerance and refuge share/required.
- Extend `ToolEnvelopeSummary.details` (`src/_elysia/app/src/protocol.ts:1221-1230`) or persist the settlement receipt so premium, discount and the deciding gate survive the turn; the primitive-only reduction drops nested rows (`manager.ts:272-286`).
- Add a `specialty` slice to `SalesDeskView` (`protocol.ts:797-830`) rather than hiding it in the untyped `credentials` slice (`observe-views.ts:1283-1286`).

## Accessibility

- Gate rows are a semantic list; met/unmet uses icon, word and shape, never color alone.
- Every distance, share and money line carries its unit (`m`, `%`, `¢/bu`, `$`).
- Keyboard path: Market > Specialty > contract > gate > evidence > sample > preview > deliver, with roving focus inside the gate list.
- The cleanout sweep and sample bar honor `prefers-reduced-motion`; values are identical with motion off.
- A summary line above the checklist is an `aria-live="polite"` status (`3 of 4 gates met`).

## Player mental model and learnability

- **Prerequisites:** the student has a stored grain lot, can read a contract card, and knows a premium is a higher price for meeting a buyer's spec.
- **Likely misconception:** signing the contract earns the premium. The checklist must show that each gate needs evidence and that one red gate reprices the lot.
- **First success:** sign `ip_corn`, log enough cleanout hours to turn that row green, and settle one lot with the premium itemized on the receipt.
- **Teaching order:** terms and premium -> the four gates -> evidence -> sample and tolerance -> settlement preview -> the receipt's gate story.
- **Safe practice:** the first contract starts with two gates, every row has `Show math`, and a side-by-side conforming versus failed settlement appears before the first delivery.

## Usability risks

- **Empty cleanout log read as met** - prevention: `0/0 h` renders `missing evidence`, never green; recovery: `Log more cleanout` lists the machines and bins.
- **Missing the premium cap** - prevention: the cap note sits beside the premium at signing and the preview clamps it visibly; recovery: the receipt names the unearned extra.
- **Delivering with a red gate and expecting the premium** - prevention: the preview has no premium line while any gate is red; recovery: the receipt shows the discount and the deciding gate.
- **Trust risk: 3.4% off-type against 2% looks like a detail** - prevention: the sample row pairs measured share with tolerance and a consequence sentence; recovery: `Blend down and resample` or `Sell as commodity`.

## Emotional experience and pacing

- **Before:** craftsman's ambition - a premium is a promise worth working for.
- **During:** a careful checklist rhythm; small tedium, visible progress, no celebration before the sample.
- **After:** pride on a conforming ticket; a lesson, not a shrug, on a failed one.
- **Peak and ending:** the sample result is the peak; the receipt attributing every cent is the ending. Remove mystery: no unexplained line.

## Juice and feedback moments

- **Gate turns green** (level 2): the chip flips, the evidence icon attaches and the summary count ticks; reduced motion: chip swap only; sound: none.
- **Sample result** (level 2): the off-type share slides against the tolerance marker; reduced motion: static bar with both numbers; sound: none.
- **Cleanout progress** (level 1): the bin sweep plays while hours accumulate; reduced motion: progress bar; sound: none.
- **Settlement ticket** (level 3, milestone): premium (capped), discount and net reveal in order; reduced motion: full table; sound: receipt print, opt-in.

## Open questions

- Is four gates the right first lesson, or should the first contract carry two?
- Does `premium capped` stop students from doing conformance work, and is that the intended lesson?
- Is a failed lot taught better by a guided failure or only by the receipt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every gate, its requirement and the current value are visible before signing.
- [ ] A red gate blocks the premium and shows its reason.
- [ ] The premium cap is displayed and enforced in the settlement preview.
- [ ] A failed gate produces a discount or rejection on the receipt, never the full premium.
- [ ] The receipt names the gate that set the final price.
- [ ] Cleanout evidence requires logged hours; an empty log is `missing`, not `met`.
- [ ] The player can fix a red gate before delivery and watch it turn green.

## Core dependencies (out of scope)

- Premium rates, the discount cap, failed-lot discounts, tolerance values and refuge requirements are catalog and engine calibration.
- Which specialty products exist, their units and approved SKUs are catalog truth.
- Buyer contract terms and delivery windows are marketing-channel rules.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no specialty desk. The only dedicated player entry is "Deliver a specialty contract" (`src/_astro/src/game/action-catalog.ts:534-539`); signing, documenting, sampling and isolation are buried among specialist quick actions (`market-desk.tsx:827-847` shows up to 16).
  - Gates are computed but never itemized: `specialtyIdentityGates` runs inside `sample_lot` and returns `gates` and `failed`, yet the result is reduced to primitives (`src/_elysia/app/src/sessions/manager.ts:272-286`), so nested gate rows never reach the receipt.
  - No premium or discount cap line. The programme premium is fixed per bushel (`src/farmbench/engine/specialty-contracts.ts:669-760`, 50 c/bu for `ip_corn`) and the discount is capped at 40 c/bu (`specialty-contracts.ts:186-200`); neither appears beside an offer or a settlement.
  - No conformance badge or fail-closed display: `identityPreservedSettlementCents` (`specialty-contracts.ts:358-377`) pays premium or failed-lot price, but the UI never shows which branch a lot is in before delivery.
  - Cleanout evidence is invisible: `cleanoutEvidenceStatus` distinguishes `met` / `short` / `no_evidence` (`specialty-contracts.ts:264-286`), and nothing warns that `0/0` hours is missing, not met.
  - No isolation readout: `IP_ISOLATION_REQUIRED_M` = 50 (`specialty-contracts.ts:303`) is never shown against a recorded distance, and there is no map of the buffer.
  - No sample tolerance comparison: the 2% off-type tolerance (`specialty-contracts.ts:313-326`) has no measured-share bar or seed-purity derivation.
  - The receipt heuristic (`settlement-desk.tsx:53-59`) cannot attribute premium or failed-lot discount lines, so the "every cent is attributed" promise fails at the last step.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

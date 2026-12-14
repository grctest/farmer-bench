# Beet defoliator + lifter set - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-30-beet-defoliator-lifter.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the beet set is a catalog machine with a real lifting-window refusal, and the engine already models clamp hold days, frost protection, sucrose and tare, but the dashboard has no contract card, no clamp panel with per-night sugar/tare projection, no one-click frost protection in Guided Farm, no settlement sheet that explains sugar and tare in dollars, and no pre-lift or pass card.

## What the prompt asks for

- The 42-day lead and three price figures made obvious so the set arrives before the lifting window.
- Sugar-beet-only scope, 200 hp tractor and 2.5 ac/h pace taught.
- The whole chain staged: co-op contract → lift → clamp → hold 10-30 days with frost protection → deliver and settle on sugar/tare.
- Frost, tare and clamp loss visible and consequential.
- Machine lifecycle: service, repair, lay-up, resale.
- A shop card ("Specialist T3", 3 m, 2.5 ac/h, sugar-beet only, 200 hp, three prices, 42-day delivery).
- A contract card with co-op name, acres, delivery window, expected price and a red "No contract - roots may be refused" state.
- A pre-lift dialog, pass card with clamp fill, clamp panel (days, temperature, frost status, projected sugar/tare per night), and a settlement sheet (tonnes, sugar %, tare %, deductions, net).
- A journal that links lift, hold, delivery and payment.
- Nightly clamp lines, specific warnings, and non-destructive refusals with a next action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Beet set shop card with three prices, 42-day pill, beet scope, 200 hp, 2.5 ac/h | no | no | no | `shop-dialog.tsx:124-133` is one button; catalog data `equipment.json:891-910` |
| Buy / lease with the lifting window enforced | partial | partial | no | `liftingWindowRefusal` (`machinery.ts:184-219`, mapped for the beet set at `:126-128`) returns `OUTSIDE_LIFTING_WINDOW`; arrival date in `protocol.ts:1037-1039` |
| Co-op contract card and no-contract state | partial | partial | no | marketing contracts in the Sales/Marketing desk (`protocol.ts` contract views); no beet-specific card or red state in the beet flow |
| Configure tractor + operator | partial | partial | no | `configure_machine` (`machinery-configure.ts:37`); power check `equipment-desk.tsx:809-848` |
| Lift with pass card and clamp fill | partial | partial | no | harvest action (`action-catalog.ts:135-143`); booking board `equipment-desk.tsx:1145-1191`; no pass card |
| Clamp hold with day window and frost protection | partial | partial | no | `store_root_crop` accepts `clampCondition`, `clampHoldDays` (10-30) and cellar temperature/RH (`storage.ts:2793-2830`); `manage_storage` action `protect_clamp` (`storage.ts:2340-2400`) |
| Clamp panel with projected sugar/tare per night | partial | partial | no | clamp multipliers and sucrose/tare bands in `crop-quality.ts:248-344`; root lot fields in `StorageLotView` (`protocol.ts:838-858`); no projection panel |
| Settlement sheet explaining sugar and tare | partial | partial | no | settlement ticket in previews (`action-dialog.tsx:264-318`); `settlement-preview.ts`; no beet-specific sheet |
| Journal linking lift → hold → delivery → payment | no | partial | no | `journal-panel.tsx` entries are per call, not a linked chain |
| Service / repair / lay-up / resale | partial | partial | no | workshop tools `machinery.ts:1477,1620`, `machinery-repair.ts:55`; buttons `equipment-desk.tsx:1266-1330` |
| AI trace of contract → lift → clamp → frost → settlement | partial | n/a | partial | `DecisionTracePanel` (`decision-trace-panel.tsx:163`) |

Legend: yes = the surface supports the step today; partial = data or a generic tool form exists but the player-facing step is missing; no = not supported.

## Gaps

- **No contract card in the beet flow.** Contract state lives in the marketing desk, not beside the lift; the red "No contract - roots may be refused" state and a one-click route to sign are missing.
- **The 42-day lead is only enforced, not explained.** The refusal exists, but the shop/order surface never shows "arrives day N vs lifting window A-B" before the attempt.
- **Clamp control is buried in a generic action.** `clampHoldDays` and `clampCondition` are fields of `store_root_crop`, and frost protection is one `action` among many in `manage_storage`; there is no clamp card, no day counter, no temperature, no nightly projection.
- **No per-night sugar/tare line.** The engine decays sugar and accumulates tare per clamp day (`crop-quality.ts:248-344`), but the dashboard shows neither the projection nor the effect of protecting or not protecting tonight.
- **No settlement sheet.** The preview ticket is generic; sugar %, tare %, deductions and net payment are not laid out as the prompt requires.
- **No pass card or wear indicator during lifting.**
- **Journal does not link the chain.** Four separate calls produce four unrelated lines.

## Proposed UX

- **Shop card.** "Specialist T3", 3 m, 2.5 ac/h, "Sugar beet only", 200 hp, and three labelled rows (Buy $85,000 / Resale $44,625 / Lease $1,912.50 per month) with a 42-day pill. A "Will it arrive in time?" line compares the arrival day to the beet lifting window (`sugar_beet.json:45-55`) before the order.
- **Contract card.** Co-op name, contracted acres, delivery window, expected price per tonne, and a red "No contract" state with "Sign a contract" as the primary action; the card sits beside the clamp so the gate is visible at lift time.
- **Pre-lift dialog.** Field acres, sugar potential, tare risk, frost forecast, clamp space, pass time at 2.5 ac/h, and a cost preview; Confirm is disabled when the clamp is full or no contract is active, with the reason and a fix.
- **Pass card.** Acres, roots lifted, clamp fill, wear indicator and boundary stop.
- **Clamp panel.** Roots held, day in clamp out of a 10-30 window, temperature, frost-protection status, and a one-line projection: "Tonight: frost risk - protect or lose ~0.4 sugar points". Protect is one click; the panel previews both outcomes before the click.
- **Settlement sheet.** Tonnes delivered, sugar % with its 11-21 band, tare % with its 4-20 band, deductions, and net payment, each row explainable; a plain sentence turns the numbers into "you were paid X because sugar was Y and tare Z".
- **Journal chain.** One expandable entry with Lift → Hold → Deliver → Paid sub-lines, each linked to its ticket.
- **Machine dossier.** Add clamp and contract state beside the existing condition/service/calibration sections (`equipment-desk.tsx:758-1263`).

## Data and server needs

- Project the equipment catalog into the client so the shop card and lead-vs-window line are data-driven; `equipmentId` is currently free text (`entity-options.ts:45-62`).
- Surface clamp state per root lot (hold days, window, temperature, protected tonight, projected sugar/tare delta) in `StorageLotView` (`protocol.ts:838-858`) or a clamp desk projection.
- Surface contract state next to the storage/lift context: buyer, acres, window, price, and a missing-contract flag.
- Return the sugar/tare/deduction breakdown from settlement as structured details so the sheet is not parsed prose; `settlement-preview.ts` already reads ticket shapes.
- Keep dry-run: `harvest_field`, `store_root_crop` and `manage_storage` are in dry-run domains (`registry.ts:218-230`); `manager.preview` (`manager.ts:698-760`) can price the protect-vs-not choice if the tool returns both branches.
- No seed or hidden weather leakage into clamp projections; keep `redactSeeds`.

## Accessibility

- Keyboard path contract → lift → clamp → protect → deliver, with the `ActionDialog` focus trap preserved.
- Sugar and tare shown as numbers with units and as plain sentences, never colour alone.
- Settlement table has headers, a caption and tabular figures.
- Frost status uses icon plus text ("protected" / "at risk").
- Reduced motion for the pass animation; clamp day updates are text.
- Screen-reader labels on the clamp fill meter and the frost toggle.

## Player mental model and learnability

- **Prerequisites:** the student has planted sugar beets, knows a co-op buys them, and can read a marketing contract.
- **Likely misconception:** lift and deliver are one step. Roots go to a clamp and must be held 10-30 days with frost protection; sugar falls if held too long.
- **First success:** sign a contract, lift one field into the clamp, protect it for a night, deliver, and read the settlement sheet.
- **Teaching order:** the contract, the 42-day lead, the lift, the clamp window and frost protection, delivery and settlement.
- **Safe practice:** refusals are non-destructive (unchanged roots, no cash moved), and the clamp panel previews sugar/tare change per night before any choice.

## Usability risks

- **Lifting with no co-op contract** - prevention: a red contract state beside the lift; recovery: the contract card is one click from the refusal.
- **Holding the clamp past 30 days** - prevention: "day 31 - sugar loss accelerating" with a projected change; recovery: Deliver now.
- **Ignoring frost on an unprotected clamp** - prevention: a nightly "frost risk tonight - protect?" line with the effect of each choice; recovery: one-click protection.
- **Reading Buy, Resale and Lease as one number** - prevention: distinct labelled rows plus the 42-day pill; recovery: the shop compare shows the lead against the lifting window.

## Emotional experience and pacing

- **Before:** a race against frost with paperwork to get right.
- **During:** careful lifting and a watchful clamp-holding phase.
- **After:** satisfaction at settlement; candid loss when tare or frost docks the pay.
- **Peak and ending:** the settlement sheet revealing sugar and tare is the peak; the paid amount is the ending. Remove the shock of a refused delivery.

## Juice and feedback moments

- **Lift pass** (level 2): roots count to the clamp weight and the clamp fill rises; reduced motion: discrete updates; sound: lifter chain, opt-in.
- **Clamp night protected** (level 1): the frost icon flips from at-risk to protected; reduced motion: same; sound: none.
- **Settlement sheet** (level 2): tonnes, sugar, tare, deductions and net settle row by row; reduced motion: rows appear at once; sound: none.
- **No-contract warning** (level 1): the red state persists until signed; reduced motion: same; sound: none.

## Open questions

- Do students understand that beets must be held before delivery, or will they try to deliver directly?
- Is the 10-30 day clamp window a real decision, or a fixed wait with one right answer?
- Should the co-op contract be a hard gate, and does the UI say exactly what the engine does?

## Acceptance criteria

- [ ] A student can go from contract to delivered roots without touching JSON.
- [ ] The 42-day lead is shown before buying or leasing.
- [ ] Sugar-beet-only scope and 200 hp are enforced and explained.
- [ ] The no-contract state is visible and its consequence is real, not hidden.
- [ ] Clamp days and frost protection visibly change sugar and tare.
- [ ] The settlement sheet explains how sugar and tare became dollars.
- [ ] Refusals are specific and non-destructive.
- [ ] Service, repair, lay-up and resale are reachable and settle once.
- [ ] The AI cockpit can replay the same chain and show refusals.

## Core dependencies (out of scope)

- Sugar percentage, tare and clamp quality math live in the engine.
- Whether a missing co-op contract is a hard gate or only a fallback (0.8) is a core rule question; the UI must show exactly what the engine does, not promise a stricter gate.
- Clamp frost-loss modelling and delivery windows are engine-side.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **No contract card in the beet flow.** Contract state lives in the marketing desk, not beside the lift; the red "No contract - roots may be refused" state and a one-click route to sign are missing. - still open
  - **The 42-day lead is only enforced, not explained.** The refusal exists, but the shop/order surface never shows "arrives day N vs lifting window A-B" before the attempt. - still open
  - **Clamp control is buried in a generic action.** `clampHoldDays` and `clampCondition` are fields of `store_root_crop`, and frost protection is one `action` among many in `manage_storage`; there is no clamp card, no day counter, no temperature, no nightly projection. - still open
  - **No per-night sugar/tare line.** The engine decays sugar and accumulates tare per clamp day (`crop-quality.ts:248-344`), but the dashboard shows neither the projection nor the effect of protecting or not protecting tonight. - still open
  - **No settlement sheet.** The preview ticket is generic; sugar %, tare %, deductions and net payment are not laid out as the prompt requires. - still open
  - **No pass card or wear indicator during lifting.** - still open
  - **Journal does not link the chain.** Four separate calls produce four unrelated lines. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.

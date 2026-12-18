# Beet defoliator + lifter set - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-30-beet-defoliator-lifter.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a notable new finding: the engine already publishes a full clamp picture — `clampCondition`, `clampDays`, `clampHoldDays` and overrun alerts (`protocol.ts:1578-1663`) — and the frontend has a labelled `protect_clamp` storage action (`action-fields.ts:185-197`). The missing pieces are the flow around them: no in-flow clamp panel, no frost-protection method picker with cost/coverage, no delivery-date picker bounded to the contract window, and no settlement sheet in the dialog receipt. The contract gate itself has plain copy (`language.ts:331`) and dedicated actions (`action-catalog.ts:779-800`).

## What the prompt asks for

- Shop card: "Specialist T3", 3 m, 2.5 ac/h, "Sugar beet only", 200 hp, three labelled prices and a 42-day delivery pill.
- Contract card: co-op name, contracted acres, delivery window, expected price per tonne and a red "No contract - roots may be refused" state.
- Pre-lift dialog: acres, sugar potential, tare risk, frost forecast, clamp space, pass time and cost; pass card with roots lifted and clamp fill.
- Clamp panel: roots held, days in clamp against the 10-30 day window, temperature, frost-protection status and projected sugar/tare change per night.
- Deliver roots: clamp picker plus a delivery-date picker bounded to the contract window, with expected sugar/tare bands beside each date; Protect clamp is a method select (fleece/straw/active heat) showing cost and frost band covered.
- Settlement sheet: tonnes, sugar % (11-21 band), tare % (4-20 band), deductions and net payment, kept in the dialog as a receipt with "Hold another clamp" / "Service the set".
- Warnings: no contract, clamp day 31 sugar loss, frost tonight, high tare, lifting window closes in N days.
- Service/repair/lay-up/resale from machine detail; AI cockpit replays contract → lift → clamp → protect → deliver with refusals.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with three prices + 42-day lead | yes | yes | no | `shop-dialog.tsx:139-179,455-541`; `equipment.json:891-915` |
| Sugar-beet-only scope + 200 hp | partial | partial | no | `shop-dialog.tsx:180-184`; `language.ts:523` `CROP_SCOPE_MISMATCH` |
| Contract card + no-contract state | partial | partial | no | `components/game/contract-book.tsx`; `language.ts:331` `NO_CONTRACT` |
| Sign/select co-op contract action | yes | yes | no | `action-catalog.ts:779-785,794-800` `settle_specialty_contract`, `sign_marketing_contract` |
| Pre-lift deal (arrival/window/clamp/$) | no | partial | no | `action-dialog.tsx:506-541` generic preview |
| Clamp panel with days/window/temperature | partial | partial | no | `protocol.ts:1641-1655` clamp views; `lot-quality.ts:844-883` guidance |
| Frost-protection method + cost/band | partial | partial | no | `action-fields.ts:185-197` `protect_clamp` label; no method picker |
| Delivery-date picker bounded to window | no | partial | no | No date-bound argument in guided contract/settlement forms |
| Settlement sheet with sugar/tare/deductions/net | no | partial | partial | `game/settlement-preview.ts`, `components/game/settlement-desk.tsx`; generic dialog receipt (`action-dialog.tsx:1043-1134`) |
| In-dialog receipt "Hold another clamp" | no | yes | partial | `action-dialog.tsx:1043-1134` generic "Do another" |
| Asset page service/repair/lay-up/resale | yes | yes | no | `equipment-desk.tsx:1419-1900`; `machine-care-wizard.tsx:14-54` |
| No raw clamp/contract/machine id | partial | partial | partial | `equipment-desk.tsx:1338`; `machine-care-wizard.tsx:116`; `settlement-desk.tsx` |
| AI trace of contract/lift/clamp/deliver | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- No in-flow clamp panel. `protocol.ts:1641-1655` publishes `clampDays`, `clampHoldDays`, temperature and condition, and `1607-1613` publishes overrun alerts, but nothing shows days against the 10-30 day window or a projected sugar/tare change per night in the lift/deliver flow.
- Frost protection is a single labelled storage action (`action-fields.ts:195`), not a method select with cost and frost-band coverage; the prompt's fleece/straw/active-heat decision cannot be made.
- The delivery-date picker bounded to the contract window does not exist in the guided form; `settle_specialty_contract` (`action-catalog.ts:779-785`) exposes `contract_id` and `lot_id` as generic extra inputs.
- No settlement sheet in the dialog: `settlement-preview.ts` and `settlement-desk.tsx` exist, but the receipt stage (`action-dialog.tsx:1043-1134`) is generic, so sugar/tare bands and the dollar waterfall are not shown where the prompt requires.
- Sugar/tare are not projected as bands with a "settles at the co-op" note in the pre-delivery surface; `lot-quality.ts:844-883` gives clamp temperature/storability guidance only.
- The no-contract state is a code/copy (`language.ts:331`) without a prominent red card on the lift surface, despite the contract card the prompt describes.
- Raw ids remain in the asset card and care wizard (`equipment-desk.tsx:1338`, `machine-care-wizard.tsx:116`).

## Proposed UX

- **Shop + contract:** keep the labelled price table and 42-day delivery (`shop-dialog.tsx:455-541`); add `2.5 ac/h · sugar beet only · 200 hp`. Reuse `contract-book.tsx` with a red "No contract - roots may be refused" card linked to `sign_marketing_contract` (`action-catalog.ts:794-800`).
- **Pre-lift dialog:** show arrival/window line, clamp free space and fuel + labour + wear as a total, with a labelled estimate. Start disabled with the no-contract reason named above the button.
- **Clamp panel:** reuse the projected clamp views (`protocol.ts:1578-1663`) in a panel with roots held, days held against 10-30, temperature, protection status and a nightly "sugar holding / frost risk tonight - protect?" line with the effect of each choice. Add a method select (fleece / straw / active heat) with each method's cost and frost band.
- **Deliver roots:** clamp picker by name + a delivery-date picker bounded to the contract window; out-of-window days stay visible but disabled with a reason; show expected sugar and tare bands beside each date with "settles at the co-op".
- **Settlement sheet receipt:** extend `ReceiptStage` (`action-dialog.tsx:1043-1134`) with tonnes, sugar %, tare %, deductions and net, and a short explanation of how sugar/tare became dollars, with "Hold another clamp" / "Service the set".
- **Manual / AI cockpit:** Manual keeps contract selection, clamp method and delivery date as labelled bounded fields (`action-fields.ts:14-31`); the AI cockpit shows contract check, lift, clamp hold, frost protection and settlement as level-0 chips (`decision-trace-panel.tsx`).

## Data and server needs

- Project clamp days, hold window, temperature, protection status and nightly sugar/tare change into the lift/deliver flow; the clamp views (`protocol.ts:1578-1663`) exist but are not used by a dedicated panel.
- Project a frost-protection method table (cost, covered frost band), or state it not published.
- Project sugar % and tare % bands with the settlement rule, and the settled values beside them (`settlement-preview.ts`).
- Project contract delivery-window bounds so the date picker can disable out-of-window days.
- Whether a missing contract is a hard gate or a fallback is a core rule question (`language.ts:331`); the UI must show exactly what the engine does, not a stricter promise.
- Repair quotes, downtime and auction economics are engine-owned.

## Accessibility

- Keyboard path contract → lift → clamp → deliver; focus trapped and restored (`action-dialog.tsx:166`).
- Sugar/tare shown as numbers with units and as plain sentences; frost status icon + text; no colour-only bands.
- Tables of settlement lines have headers and captions; tabular figures.
- Reduced motion for pass animation (`styles/global.css:216-217,263`).
- 360 px: clamp panel and settlement table stack with no horizontal overflow, each label beside its number; 44 px targets on protect/deliver; axe clean with the settlement sheet open.
- Accessible names match visible content ("Clamp day 22", "Sugar 16.4%").

## Player mental model and learnability

- **Prerequisites:** the student has planted sugar beets, knows a co-op buys them and can read a marketing contract.
- **Likely misconception:** lift and deliver are one step. Roots go to a clamp and must be held 10-30 days with frost protection, and sugar falls if held too long.
- **First success:** sign a contract, lift one field into the clamp, protect it for a night, deliver and read the settlement sheet.
- **Teaching order:** contract → 42-day lead → lift → clamp window and frost protection → delivery and settlement.
- **Safe practice:** refusals are non-destructive - unchanged roots, no cash moved - and the clamp panel previews change per night.

## Usability risks

- **Lifting with no contract** - prevention: red no-contract card on the lift surface, one click to the contract; recovery: contract card opens from the refusal.
- **Holding past 30 days** - prevention: clamp day 31 warning with projected sugar change; recovery: Deliver now.
- **Trust risk — sugar/tare bands read as exact grades** - prevention: label bands with "settles at the co-op" and show settled values on the sheet; recovery: sheet reconciles band vs settled.
- **Price figures read as one number** - prevention: distinct Buy/Resale/Lease labels with 42-day pill; recovery: shop compare against the lifting window.
- **Delivery date outside window silently accepted** - prevention: date bounded with disabled days and reasons; recovery: nearest valid date offered.
- **Frost on an unprotected clamp** - prevention: nightly "protect?" line with effect of each choice; recovery: one-click protection.

## Emotional experience and pacing

- **Before:** a race against frost with paperwork to get right.
- **During:** careful lifting and a watchful clamp-holding phase.
- **After:** satisfaction at settlement; candid loss when tare or frost docks the pay.
- **Peak and ending:** the settlement sheet revealing sugar and tare is the peak; the paid amount is the ending. Remove the shock of a refused delivery.

## Juice and feedback moments

- **Lift pass** (level 2): roots count to clamp weight and the fill rises; reduced motion: discrete updates; sound: opt-in lifter chain.
- **Clamp night protected** (level 1): frost icon flips from at-risk to protected; reduced motion: same; sound: none.
- **Settlement sheet** (level 2): tonnes, sugar %, tare %, deductions and net settle line by line; reduced motion: rows at once; sound: none.

## Open questions

- Do students understand that beets must be held before delivery, or will they try to deliver directly?
- Is the 10-30 day clamp window a real decision, or a fixed wait with one right answer?
- Should the co-op contract be a hard gate, and does the UI say exactly what the engine does?

## Acceptance criteria

- [ ] A student can go from contract to delivered roots without touching JSON.
- [ ] The 42-day lead is shown before buying/leasing.
- [ ] Sugar-beet-only scope and 200 hp are enforced and explained.
- [ ] The no-contract state is visible and its consequence is real.
- [ ] Clamp days and frost protection visibly change sugar/tare.
- [ ] The settlement sheet explains how sugar and tare became dollars.
- [ ] Refusals are specific and non-destructive.
- [ ] No raw clamp/contract/machine id appears on a player surface.
- [ ] Delivery dates are bounded to the window and a disabled day states why.
- [ ] The settlement sheet is an in-dialog receipt with a next step.
- [ ] At 360 px the clamp panel and settlement table have no horizontal overflow and axe is clean; a test asserts an unprotected frost night changes the sugar line.

## Core dependencies (out of scope)

- Sugar percentage, tare and clamp quality math are engine-owned.
- Whether a missing co-op contract is a hard gate or a fallback is a core rule question; the UI must show exactly what the engine does (`language.ts:331`).
- Clamp frost-loss modelling and delivery windows are engine-side.
- A settlement sheet with a real dollar waterfall needs projected sugar/tare/settlement values; `settlement-preview.ts` can format them but cannot invent them.
- Repair quotes, downtime and auction economics are engine numbers.

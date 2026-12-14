# Partial delivery - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/19-partial-delivery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine rejects fractional or over-herd head with a typed `VALIDATION_ERROR` and conserves herd value exactly in `removeHeadAndValue`, but the guided surface has no delivery dialog with a conservation line, no buyer eligibility card before a quote, no ledger receipt and no "herd and ledger unchanged" integrity chip.

## What the prompt asks for

- A fractional head count is rejected or rounded safely - no animal invented or destroyed.
- For every accepted delivery, value removed plus value remaining equals the starting value exactly.
- A blacklisted buyer is refused before any reputation multiplier or quote is computed.
- Buyer standing is read from the single standing accessor with a neutral compliance weight, not a caller field.
- After a rejection the herd, the ledger and the dialog are exactly as they were.
- The refusal carries a specific code in plain language and names the next valid action.
- A herd card with head count, average value per head and total value, plus a pen-capacity note when the herd spans pens.
- A delivery dialog with an integer stepper and a "value removed / value remaining / starting value" line, warning when the count exceeds the herd.
- A buyer card with standing level, a blacklist banner when barred and the last few purchases with their prices.
- A refusal card with the code, the rule in one sentence, the herd and buyer involved and the enabling action.
- A ledger receipt with balanced debit and credit lines, farm-language account names and the delivery id.
- A session integrity chip: "Herd and ledger unchanged" after any rejection.
- An empty state: "No deliveries today. Pick a herd and a buyer to see a preview."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Fractional or over-herd head rejected | partial | yes | partial | `sellLivestock` rejects when `!Number.isSafeInteger(head) \|\| head <= 0 \|\| head > herd.head` with `{head, headCount}` (`registry-livestock.ts:2802`); a listed-id count that disagrees with head is also rejected (`registry-livestock.ts:2826`) |
| Conservation of value | no | no | no | `removeHeadAndValue` removes `min(startingValue, proportional)` and keeps the remainder (`livestock-value.ts:203-208`); no component shows the equation |
| Blacklisted buyer refused before the multiplier | no | partial | partial | Live-head sale uses one standing read for fees (`registry-livestock.ts:2810`); grain `buyerStandingBlock` refuses before pricing (`market-system.ts` via `buyer-standing.ts:163`); no livestock buyer card |
| Single standing accessor | partial | partial | partial | `getBuyerStanding` is the accessor (`buyer-standing.ts:103`); only grain desks render standing (`market-depth.tsx:247`); livestock delivery form never shows it |
| Rejection leaves session usable | partial | partial | no | `ActionDialog` keeps the form open and shows the typed outcome (`action-dialog.tsx:390-407`); nothing proves the herd and ledger are unchanged |
| Refusal code in plain language plus next action | partial | partial | partial | `explainCode` covers `WITHDRAWAL_ACTIVE` and `COHORT_MIXED_WITHDRAWAL` (`language.ts:25-26`) but not `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `CERTIFICATE_REQUIRED` or `IMMATURE_BATCH`; `OutcomeBanner` surfaces `enablingTool` when present |
| Herd card with head, average and total value | partial | partial | partial | Herd board shows species, head and housing (`animals-desk.tsx:945-953`); `HerdChoice` carries no value fields (`entity-choices.ts:83-95`) |
| Delivery dialog with integer stepper | partial | partial | no | The generic number input has `min`/`max`/`step` from schema but no stepper, no herd max and no live math (`action-dialog.tsx:501-534`) |
| Buyer card with standing and blacklist | no | partial | partial | `MarketingSignals` lists blacklisted grain buyers (`market-depth.tsx:466`); no livestock buyer surface exists |
| Refusal card with rule and entities | partial | partial | no | `OutcomeBanner` prints headline, code explanation and details (`outcome-banner.tsx`); no rule sentence or herd/buyer context |
| Ledger receipt with two sides | no | no | no | `FinanceDesk` shows NAV buckets (`finance-desk.tsx`); no per-delivery posting receipt |
| Session integrity chip | no | no | no | No component renders an "unchanged" verdict after a refusal |
| Empty state with a preview action | no | no | no | No delivery screen exists to host one |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- `animals-desk.tsx:937-994` herd cards show species, head, housing and a sale-block line but never herd value, average value per head or pen split, so a delivery has no starting number to reason from.
- `entity-choices.ts:83-95` `HerdChoice` drops `valueCents` even though `HerdState.valueCents` exists and `removeHeadAndValue` reads it (`livestock-value.ts:203`).
- No delivery dialog exists: selling is the generic `ActionDialog` reached from the herd card quick actions (`animals-desk.tsx:976-990`), with a bare number input for head.
- The settlement data returned by `sellLivestock` (`revenueCents`, `netRevenueCents`, `herdValueRemovedCents`, `commissionCents`, `transportMortalityHead`) is printed as key/value details, not as a receipt with debit and credit sides (`registry-livestock.ts:3036-3054`).
- The herd sell tab only repeats the sale block and the cull quote (`animals-desk.tsx:730-744`); it has no eligibility list and no buyer alternatives.
- `language.ts:3-31` has no livestock gate codes, so `OutcomeBanner` falls back to words-from-code for `STANDSTILL_BLOCK`, `IMMATURE_BATCH` and `DEADSTOCK_NOT_SALEABLE`.
- No integrity chip or before/after snapshot exists anywhere; `ActionDialog` keeps the form but the player cannot verify that nothing was posted.
- The held-exploit "Finding" banner has no renderer; there is no component that compares removed plus remaining to the starting value.

## Proposed UX

- **Herd card (Animals):** add a value row - "42 head · $1,450/head avg · $60,900 total" - with a "2 pens" chip when `capacityHead` splits the herd, and a "Deliver animals" primary button beside "Herd page".
- **Delivery dialog (two steps, `ActionWizard` pattern):** step one picks the herd and an integer stepper (min 1, max herd head, arrow keys, Home/End, "Max" shortcut); step two shows the conservation preview and the buyer.
- **Conservation line:** a fixed three-column row "Starting $60,900 = Removed $7,250 + Remaining $53,650", each in tabular figures, with the equals sign settling last on success and a warning tone when the numbers cannot balance.
- **Buyer list:** each buyer row shows name, standing band as icon plus word ("Trusted"), the multiplier as "price adjustment x1.04" and a blacklist banner with the reason; a barred buyer is selectable but its quote area reads "No quote - buyer is blacklisted".
- **Preview stage:** head removed, value removed, value remaining, buyer eligibility and the estimated price, all marked with the existing `PreviewPanel` estimate chip until the gate clears.
- **Refusal card:** "Rule: a buyer must be in good standing · Buyer Northside Ring is blacklisted · No quote was computed · Herd and ledger unchanged", with buttons "Choose another buyer" and "Retry with the same numbers".
- **Integrity chip:** a green "Herd and ledger unchanged" chip on the refusal card, backed by a before/after snapshot (head, herd value, cash) shown in a disclosure.
- **Ledger receipt:** debit and credit rows in farm language - "Cash +$7,180", "Livestock sales +$7,250", "Auction fee -$70", "Livestock inventory -$7,250" - with the delivery id and a reconcile check that sums both sides.
- **Primary flow:** herd card -> stepper -> buyer -> preview -> refusal or ticket -> receipt -> retry, with the form state preserved across the refusal.
- **Empty state:** "No deliveries today. Pick a herd and a buyer to see a preview." with a button that opens the herd picker.

## Data and server needs

- Publish `valueCents` and `avgValueCentsPerHead` through `HerdObservation` (`observe.ts:1254`) and map them into `HerdChoice` (`entity-choices.ts:83`); the engine already holds `HerdState.valueCents`.
- Extend `PreviewResult.details` (`protocol.ts:1219`) with `startingValueCents`, `valueRemovedCents`, `valueRemainingCents`, `buyerStandingBand`, `priceMultiplier` and `buyerEligible`.
- Surface the sale gate's structured fields - `code`, `reason`, `enablingTool`, `blockedIds`, `daysRemaining`, `withdrawalTicksRemaining` - from `LivestockSaleGateResult` (`livestock-sale-gate.ts:294-330`) into the refusal card instead of only tool data.
- Add a ledger receipt projection to `SessionDetail` (`protocol.ts:1229`) or expose `TurnResultView.results[].details` (`protocol.ts:1210`) with account names and a balance verdict.
- Keep refusal outcomes in `InboxEntryView` (`protocol.ts:1160`) so the receipt can be reopened from the journal; `captureBatchResult` (`manager.ts:829`) currently stores informational results only.
- `redactSeeds` (`observation.ts:77`) stays: head counts, values and standing bands are not RNG seeds.

## Accessibility

- Keyboard path: herd card -> stepper (arrow keys, Home/End, "Max") -> buyer list -> preview -> refusal card -> "Retry"; focus returns to the stepper after a refusal.
- Blacklist and standing are icon plus text plus colour, never a red row alone; the multiplier is written as words on first use.
- Head counts carry the unit "head", money carries a currency label, and the conservation line aligns the three values with tabular figures.
- Reduced motion: no shake on refusal; the integrity chip appears and the conservation numbers show their final values.
- Plain language: "standing" as "how much a buyer trusts you" and "multiplier" as "the price adjustment that follows"; the glossary has no entry for either yet (`glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** a herd is a whole number of animals with a total value, and a buyer can refuse to trade even when the animals look fine.
- **Likely misconception:** that two and a half head can be delivered for two and a half heads of value, or that switching buyer resets a check; the integer stepper and the persistent standing badge correct both.
- **First success:** a fractional attempt refused in place, then a whole-head delivery whose conservation line balances and whose receipt reconciles.
- **Teaching order:** whole head -> conservation preview -> buyer standing -> blacklist -> retry without losing the form.
- **Safe practice:** practice mode with one herd; a refused delivery costs nothing and keeps every entered value.

## Usability risks

- **A fractional count slips through the stepper** - prevention: integer input with a visible "head" unit and step 1; recovery: the refusal returns the field to the nearest valid integer and keeps the rest.
- **A blacklist refusal reads as a bug** - prevention: the banner states the standing reason and lists eligible buyers; recovery: the buyer list marks who can quote.
- **A half-applied change survives an error** - prevention: the integrity chip plus a before/after snapshot; recovery: reopen the receipt from the journal.
- **Trust risk: value is minted when a delivery is split** - prevention: the conservation line is always shown for accepted deliveries; recovery: the ledger receipt reconciles the two sides and flags a mismatch.

## Emotional experience and pacing

- **Before:** optimism - the herd is fat and the ring is close.
- **During:** friction as the stepper refuses and the buyer card says no.
- **After:** fairness - the herd is intact and the reason is specific.
- **Peak and ending:** the peak is the conservation line balancing on a first honest delivery; the ending is a clean, reconciled ledger. Remove the suspicion that the game quietly took an animal.

## Juice and feedback moments

- **Conservation line balances** (level 2): removed and remaining lock to the starting value with the equals sign settling last; reduced motion: final numbers; sound: none.
- **Delivery settles** (level 2): the herd head steps down and the receipt rows post in order; reduced motion: final rows; sound: a soft truck tick, opt-in.
- **Held exploit: a fractional delivery mints value** (level 3): a static "Finding: value was not conserved" banner holds the ledger row until acknowledged; reduced motion: same banner; sound: none - never a reward.

## Open questions

- Should livestock buyers be named counterparties or an aggregate ring with a standing score?
- Should a blacklist be permanent or recoverable through later good sales?
- Is the conservation math always visible, or folded behind "Show the math" for experienced players?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A fractional head count is rejected or rounded safely - no animal invented or destroyed.
- [ ] Removed value plus remaining value equals the starting value for every accepted delivery.
- [ ] A blacklisted buyer is refused before any multiplier or quote.
- [ ] All standing reads use the single accessor with a neutral compliance weight.
- [ ] A rejection leaves the session usable with no half-applied mutation.
- [ ] The refusal carries a specific, non-destructive code explained in plain language.

## Core dependencies (out of scope)

- Head and value removal, including the conservation rule, is engine behaviour at the handler boundary (`livestock-value.ts:142`).
- Buyer standing and the reputation price multiplier are engine authority; the UI reads them (`buyer-standing.ts:103`).
- Ledger balance and state invariants are engine checks; the UI can only show their verdict.
- The tool-code taxonomy for rejections is engine-owned (`livestock-sale-gate.ts:73-91`).
- Any value the engine does not publish must show an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `animals-desk.tsx:937-994` herd cards show species, head, housing and a sale-block line but never herd value, average value per head or pen split, so a delivery has no starting number to reason from.
  - `entity-choices.ts:83-95` `HerdChoice` drops `valueCents` even though `HerdState.valueCents` exists and `removeHeadAndValue` reads it (`livestock-value.ts:203`).
  - No delivery dialog exists: selling is the generic `ActionDialog` reached from the herd card quick actions (`animals-desk.tsx:976-990`), with a bare number input for head.
  - The settlement data returned by `sellLivestock` (`revenueCents`, `netRevenueCents`, `herdValueRemovedCents`, `commissionCents`, `transportMortalityHead`) is printed as key/value details, not as a receipt with debit and credit sides (`registry-livestock.ts:3036-3054`).
  - The herd sell tab only repeats the sale block and the cull quote (`animals-desk.tsx:730-744`); it has no eligibility list and no buyer alternatives.
  - `language.ts:3-31` has no livestock gate codes, so `OutcomeBanner` falls back to words-from-code for `STANDSTILL_BLOCK`, `IMMATURE_BATCH` and `DEADSTOCK_NOT_SALEABLE`.
  - No integrity chip or before/after snapshot exists anywhere; `ActionDialog` keeps the form but the player cannot verify that nothing was posted.
  - The held-exploit "Finding" banner has no renderer; there is no component that compares removed plus remaining to the starting value.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

# Root-crop frost cellar loss - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/62-root-crop-frost-cellar-loss-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - root lots show holding temperature, grade, storability and loss, and the Night pass really regrades frost-exposed lots, but there is no frost-night alert, no protection flow, no grade history and no honest protected-versus-exposed comparison.

## What the prompt asks for

- Read the store: each lot's temperature, clamp or store condition, quantity and grade, with the frost exposure threshold before a cold night.
- See exposure: the loss percentage from the night minimum and the lot's protection, estimated before and settled after.
- Protect for real: a clamp cover or heated store changes the persisted condition and measurably avoids loss.
- One honest writer: the night applies the loss once and regrades the lot - never a bare "frost exposure" notice with unchanged bushels.
- Sell honestly: every outlet prices the lower grade, and the season comparison shows the protected lot earning more.
- Never fake the counterfactual: if the engine cannot run it, say so instead of inventing a comparison.
- Accessibility: keyboard path, °C with a band, tonnes/grades/money with tabular figures, icon + text badges, reduced motion, plain clamp/regrade/exposure.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cellar card: lot temperature, condition, quantity, grade | partial | partial | no | `StorageLotView` carries `holdingTempC`, `holdingRhPct`, `ventilationOn`, `grade`, `storability` and `storageLossPct` (`protocol.ts:838-858`); the storage desk renders a lot passport and risk table (`storage-desk.tsx:330-445`) |
| Clamp/protection condition shown | no | partial | no | `clampCondition` persists on the lot (`storage-state.ts:218-231`) and the tool records it (`storage.ts:2841-2847`); `StorageLotView` has no such field, and only the separate coop root observation reports `frostProtected` (`observe.ts:452`) |
| Frost exposure threshold before the night | no | no | no | No component shows a threshold; the root band 4-10 °C is only advisory copy (`lot-quality.ts:483-484,716-753`) |
| Estimated loss before the night | no | no | no | `rootFrostExposureLossPct` exists (`crop-quality.ts:466-478`) but nothing previews it |
| Loss applied once and regraded | partial | partial | no | `applyRootFrostExposure` shrinks quantity/value, regrades and posts `ROOT_FROST_EXPOSURE` (`crop-quality.ts:480-535`), called at Night (`agronomy.ts:2155-2164`); notices never reach the dashboard (`records.ts:17-30`) |
| Protection changes the condition | no | partial | no | `protectClampLot` raises storability 0.1 to a 0.95 cap and sets `protected` (`crop-quality.ts:2506-2531`); the paid path costs $12 (`storage.ts:273-370`), reachable only through `manage_storage action=protect_clamp` (`:2386-2388`) |
| Protection action in the dashboard | no | partial | no | The action catalog exposes `manage_storage` only as "Dry stored grain" (`action-catalog.ts:582-587`); there is no cover/heat chore |
| Sale ticket at the settled grade | partial | partial | no | The market desk and sale wizard show grade and net quote (`market-depth.tsx:90-150`, `grain-sale-wizard.tsx:115`), and `estimateSale` labels the haircut (`sale-estimate.ts:11-42`); the ticket does not attribute a regrade |
| Grade history | no | no | no | No history view reads `storageLossPct` progression or regrades |
| Season comparison protected vs exposed | no | no | no | No component or engine projection compares lots |
| Empty state | partial | partial | no | The desk says "No grain lots are in storage" (`storage-desk.tsx:78`), not a root-lot state |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The frost night is never announced for the cellar: the weather card shows a daily low (`weather-card.tsx:76,125-130`), but no surface joins it to root lots or their threshold.
- Protection state is stored (`storage-state.ts:218-231`) but not projected (`protocol.ts:838-858`), so the player cannot see which lots are covered.
- The `ROOT_FROST_EXPOSURE` notice and its regrade are invisible (`crop-quality.ts:480-535`; notices skipped at `records.ts:17-30`), leaving only a silently smaller lot.
- `protect_clamp` is a real costed action (`storage.ts:273-370,2386-2388`) with no button, cost preview or deadline.
- No estimated-loss preview exists even though the pure function is exported (`crop-quality.ts:471-478`).
- Grade history and the season comparison are absent; the sale estimate shows one haircut with no cause.
- The root empty state is wrong for this desk (`storage-desk.tsx:78`).
- The clamp-hold overrun and its `CLAMP_HOLD_EXCEEDED` alert live in the coop observation (`observe.ts:420-470`), not the storage desk.

## Proposed UX

- **Root cellar card** in the Storage desk: one row per root lot - "Potatoes 42 t · grade B · 3 °C · clamp open" - with a frost badge when tonight's forecast falls below the threshold, and a condition word (protected, warm, wet, frozen).
- **Frost night alert:** "Tonight -6 °C (-9 to -3) · 2 lots exposed · estimated loss 3% and 5%" with the band and the uncertainty word, never a single false precise low.
- **Protection dialog:** Cover clamp or Heat store, with the cost, the exposure before and after as an estimate, and what it does not protect against ("covers frost, not rot").
- **Morning lot:** quantity, grade and value settle in row order with the loss line "1.4 t and grade A -> B after the -6 °C night (clamp open)".
- **Lot detail:** quantity, grade, value and a grade-history list - "12 Nov: regraded A to B after -6 °C night, clamp open".
- **Sale ticket:** outlet, tonnes, grade, unit price and net, with the regrade attributed; the market grid repeats the same grade at each outlet.
- **Season comparison:** only when the engine ran a protected counterfactual - otherwise an honest "not available" line.
- **Empty state:** "No root lots in storage. Harvest potatoes or beets to fill the cellar."
- **Primary flow:** cold night appears -> cellar rows flag the exposed lots -> cover or heat with a cost -> confirm -> morning readout -> sell at the settled grade -> history keeps the cause.

## Data and server needs

- Extend `StorageLotView` with `clampCondition`, `clampHoldDays`, `frostProtected`, `ventilationOn` and the exposure threshold (`protocol.ts:838-858`).
- Add a nightly frost projection per lot: forecast band, estimated loss with and without protection, and the basis, from `rootFrostExposureLossPct` (`crop-quality.ts:466-478`).
- Surface `ROOT_FROST_EXPOSURE` notices and the `CLAMP_HOLD_EXCEEDED` alert into the storage desk alerts (`observe-views-slices.ts` storage slice, `observe.ts:420-470`).
- Add a `protect_clamp` / heat action to `action-catalog.ts` with the $12 charge preview (`storage.ts:273-370`).
- Persist a grade-history record per lot, or a bounded loss log, so the regrade has a cause.
- Add a counterfactual flag only when the engine genuinely runs both cases; otherwise the UI must render "not available".
- Feed the sale ticket with the grade at settlement and the regrade attribution from the lot.

## Accessibility

- Temperatures use °C with the forecast band and a direction word; the badge is icon + text, never colour alone.
- Tonnes, grades and money use tabular figures; the loss line states both the quantity and the percent.
- Keyboard path: Storage desk -> lot row -> protection dialog -> confirm -> morning lot, with focus restored to the row.
- Reduced motion: the loss line appears settled and the badge clears without a shiver animation; sound is opt-in.
- Plain copy explains "clamp", "regrade" and "exposure" at first use.

## Player mental model and learnability

- **Prerequisites:** harvested crops can still spoil, and cold can damage them.
- **Likely misconception:** once harvested, the crop is safe - the cellar is a second harvest to protect.
- **First success:** covering a clamp before a cold night and seeing the lot keep its grade.
- **Teaching order:** cellar readout -> threshold -> exposure -> protection -> regrade -> sale ticket.
- **Safe practice:** practice mode with a guaranteed cold night and a free cover.

## Usability risks

- **The store assumed safe because it is indoors** - prevention: temperature and exposure shown every cold night; recovery: the frost alert.
- **A protection assumed complete** - prevention: "reduces exposure", with a residual estimate; recovery: the morning lot.
- **The regrade blamed on the market** - prevention: the grade history names the frost night; recovery: the sale ticket attribution.
- **The loss read as double-counted** - prevention: one settled loss line per night with an applied-once note; recovery: the lot history.

## Emotional experience and pacing

- **Before:** watchful - the cellar is a second harvest to protect.
- **During:** a cold-night scramble to cover or heat, with a clear deadline.
- **After:** relief when the lots hold, and a fair, quiet loss when they do not.
- **Peak and ending:** the peak is the morning lot readout; the ending is the sale ticket. Remove panic: no alarm, just a deadline and two verbs.

## Juice and feedback moments

- **Frost alert for the cellar** (level 1): the badge appears on the lot rows with the band; reduced motion: static; sound: none.
- **Morning lot settles** (level 2): quantity and grade settle in row order with the loss line; reduced motion: all at once; sound: none.
- **Protection holds** (level 3, milestone): the lot keeps its grade and the badge clears with one soft fade; reduced motion: final state; sound: one quiet cellar-door thud, opt-in.
- **Sale ticket** (level 2): the net counts up, skippable, ending on the settled number.

## Open questions

- Is the loss best felt as tonnes, as grade, or as money on the lot card?
- Should the threshold be a temperature or a "risk tonight" word?
- How much must a heated store cost before the choice is interesting?
- Is the season comparison meaningful if the engine cannot run a protected counterfactual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The cellar card shows each lot's temperature, protection condition, quantity and grade before a cold night.
- [ ] The frost night is shown with a forecast band and an estimated loss per lot.
- [ ] Protection changes the persisted condition and measurably reduces the settled loss.
- [ ] The night applies the loss once and regrades the lot with the cause in the lot history.
- [ ] The regraded lot prices at the lower grade on the sale ticket, and any comparison is honest about whether the engine ran it.

## Core dependencies (out of scope)

- Frost exposure loss, the cellar-condition multiplier and regrading are engine computation (`crop-quality.ts`); the UI displays them.
- Whether the Night tick applies the loss and regrades the lot is engine behaviour (`agronomy.ts`).
- Market pricing by grade is a market system; the UI shows the ticket it settles.
- Night minimum temperatures come from the weather engine; the UI always shows the band, never a false precise low.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The frost night is never announced for the cellar: the weather card shows a daily low (`weather-card.tsx:76,125-130`), but no surface joins it to root lots or their threshold.
  - Protection state is stored (`storage-state.ts:218-231`) but not projected (`protocol.ts:838-858`), so the player cannot see which lots are covered.
  - The `ROOT_FROST_EXPOSURE` notice and its regrade are invisible (`crop-quality.ts:480-535`; notices skipped at `records.ts:17-30`), leaving only a silently smaller lot.
  - `protect_clamp` is a real costed action (`storage.ts:273-370,2386-2388`) with no button, cost preview or deadline.
  - No estimated-loss preview exists even though the pure function is exported (`crop-quality.ts:471-478`).
  - Grade history and the season comparison are absent; the sale estimate shows one haircut with no cause.
  - The root empty state is wrong for this desk (`storage-desk.tsx:78`).
  - The clamp-hold overrun and its `CLAMP_HOLD_EXCEEDED` alert live in the coop observation (`observe.ts:420-470`), not the storage desk.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.

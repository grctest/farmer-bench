# Stored quality aging - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/17-stored-quality-aging-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the bin and lot passport already shows grade, moisture, temperature, days held and loss fields and the engine ages stored quality every night, but the dashboard shows a snapshot rather than a trend: there is no projection, no sell-or-hold with quality loss (the existing store-or-sell card explicitly excludes storage cost and shrink), no nightly per-bin journal line and no quality alert.

## What the prompt asks for

- Stored quality as a living value: grade, moisture, temperature and days held on every bin card.
- Degradation over time as a clear trend, not a surprise at sale.
- The trade between waiting for price and losing quality: hold, dry or sell to protect value.
- Drying as a recovery tool with a cost and limits.
- A sell-now versus hold projector that includes quality loss.
- Every nightly change visible and attributed: what declined, by how much, and why.
- Guided Farm: a Storage card on the HUD, bin cards in Holdings, a nightly journal line and a "quality slipping" suggestion.
- Manual: storage and drying forms, the bin list and Records → Storage → Quality history.
- AI cockpit: a decision card that reads the decline, chooses dry or sell, and shows the realized price in replay.
- A projector with a bounded horizon (1-90 days, default 30) while price drift and storage rate are read-only, inspectable assumptions; pickers with units, never free-text ids.
- Screens: storage overview, bin detail with a quality-over-time chart and projection band, sell-or-hold projector, drying card, nightly journal line, empty state.
- Feedback: each night's change with a cause; the regraded value in the sale preview; drying cost and recovery with a break-even; a ticket showing the grade applied and the difference from the original; a red-flag card for a hot or wet bin.
- The deal before commitment, the hold projection stamped "estimate" in the same block, and Sell/Dry/Aerate receipts that match the journal line they will produce.
- Progression, failure and recovery, worker/automation hooks, accessibility, and the five lens sections.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin card with grade, moisture, temp, days held, value | partial | partial | no | Passport rows (`lot-quality.ts:428-497`), structure detail (`storage-desk.tsx:519-545`), product inventory value (`market-desk.tsx:908-941`); no per-bin value or risk pill on a card. |
| Trend chart with grade steps and a projection band | no | no | no | `storageLossPct` is one number (`lot-quality.ts:451-457`); no history series. |
| Project quality in 7 and 30 days | no | no | no | No projection surface. |
| Sell-or-hold projector including quality loss | partial | partial | no | `StoreOrSellCard` (`market-desk.tsx:479-570`) is futures carry only and says it excludes storage cost and shrink (`market-teach.ts:81-82`). |
| Dry a bin with cost and expected grade recovery | partial | partial | no | `dry_batch` (`action-catalog.ts:829-836`; `action-fields.ts:715-728`); the engine reconditions grade and restarts the clock (`storage.ts:1305-1330`); no expected recovery in the UI. |
| Aerate | partial | partial | no | `aerate` option (`action-fields.ts:181-193`; `storage.ts:1698-1710`); no effect preview. |
| Quality alert | no | no | no | No alert rule in the storage desk or automation plan. |
| Nightly journal line with a cause | partial | partial | no | Wet-holding and root-frost notices exist (`market-system.ts:549`; `crop-quality.ts:484-520`); no per-bin moisture/grade/value line. |
| Records → Storage → Quality history | no | no | no | Records is an id list (`records-dialog.tsx:20-30`). |
| Sale preview uses the regraded value | partial | partial | no | The lot quote reads live quality (`observe-views.ts:1262-1347`); the ticket shows a Discount line, not original versus applied grade (`settlement-desk.tsx:55-61`). |
| Hot or wet bin red flag with emergency actions | partial | partial | no | Risk badges and flags (`storage-desk.tsx:749-758`; `lot-quality.ts:530-535`) and a text action hint (`lot-quality.ts:826-830`); no side-by-side costs. |
| A night with no change reads "no change posted" | no | no | no | Missing values read as absent or zero (`storage-desk.tsx:862-867` defaults elapsed days to 0). |
| Missing measurement reads "not tested" | partial | partial | no | Rows say `not reported` (`lot-quality.ts:539`), but the risk table prints `0d` when days are absent (`storage-desk.tsx:862-867`). |
| Receipt for Sell/Dry/Aerate matching the journal | partial | partial | no | Generic receipt (`action-dialog.tsx:883-1005`); no journal-line match. |

## Gaps

- The bin view is a snapshot: grade, moisture, temperature, days held and `storageLossPct` are single current values with no series (`lot-quality.ts:428-497`).
- No projection exists at all, so the player cannot see `Grade 2 → Grade 3 in about 7 days`.
- The one store-or-sell surface is price-only and openly excludes storage cost, shrink and fees (`market-teach.ts:81-82`), the exact costs this feature is about.
- Drying is a generic form with a fixed 15 default; the engine's recovery (grade recondition, clock reset) is invisible before or after the call (`storage.ts:1305-1330`).
- Aeration is one option in a twelve-action form with no preview of temperature or moisture change (`action-fields.ts:181-193`).
- No quality alert rule exists, and automation has no grade or moisture trigger in this desk.
- Nightly aging is mostly silent: the engine applies shrink and loss (`drying.ts:721-764`; `crop-quality.ts:1260`) but the dashboard has no per-bin nightly line; only special notices surface (`market-system.ts:549`).
- The hot/wet bin flags are text and badges without a clock or a costed `aerate / dry / sell now` set (`storage-desk.tsx:296-305`).
- A missing value can print as zero: the risk table prints `elapsedHoldingDays ?? 0` and `0d` (`storage-desk.tsx:862-867`).
- There is no Records → Storage → Quality history; the Records dialog is an id index (`records-dialog.tsx:20-30`).
- The sale ticket does not show the grade applied versus the harvest grade, only a merged Discount row (`settlement-desk.tsx:55-61`).

## Proposed UX

- **Bin card** in Holdings, one compact row: `Bin 2 · corn · Grade 2 · 16.5% · 18 °C · 46 d · about $12,400` with a risk pill (`Watch`) and a tiny trend arrow; everything else is one disclosure down.
- **Bin detail** on open: a 30-day quality line as a small chart with grade steps marked, plus a text summary and a data table (`Grade 2 until day 40, then Grade 3`); a projection band for 7 and 30 days marked `estimate`.
- **Sell-or-hold projector**: `Sell today $12,400` against `Hold 30 days $12,050 expected (price drift +$A, quality loss -$B, storage -$C)`, with each assumption in an inspectable row and the whole block stamped `estimate`. The horizon is a bounded stepper 1-90, default 30; drift and storage rate are read-only.
- **Drying card**: target moisture, fuel estimate, expected grade recovery, queue and cost, with a break-even line; the result is a receipt `Grade 2 → Grade 1 · value +$X · cost $Y`.
- **Nightly line** in the existing journal: `Bin 2: moisture +0.2%, grade held, value -$40 (days held, warm bin)`, one line per bin with a `Show all bins` expansion; a night with no posting says `no change posted`, never -$0.
- **Hot/wet bin card** replaces the badges: a clock, and `Aerate · $X`, `Dry · $Y`, `Sell now · $Z` side by side.
- **Quality alert** row: `Alert me when grade drops to 3 or moisture passes 15%`, with the rule summary in the inbox.
- **Empty state:** `No stored grain. Harvest fills a bin, or buy storage.`
- **Primary flow:** Holdings bin card → detail → read trend and cause → projector → dry or sell → receipt matching the journal line.

## Data and server needs

- A nightly quality history per lot (day, grade, moisture, temperature, loss, value, cause) projected from persisted storage quality (`crop-quality.ts:1260`; `drying.ts:721-764`).
- The projection assumptions (price drift, storage rate, quality loss rate) either published by the engine or clearly labelled as UI estimates.
- The regraded value in the sale preview and the original-versus-applied grade on the ticket (`observe-views.ts:1262-1347`; `settlement-preview.ts:62-92`).
- Drying recovery estimate (expected grade, value change) before the call, from `estimateDrying` (`drying.ts:455-511`).
- Aeration effect preview (`aerationEquilibriumMoisturePct`, `drying.ts:1193-1237`).
- Alert rules with a trigger and a log, and the dryer queue if drying waits.

## Accessibility

- The trend chart has a text summary and a data table; the chart is never the only carrier.
- Grade changes are announced with words (`Grade 2 to Grade 3`), not only colour.
- Moisture and temperature always show units and timestamps; a missing measurement reads `not tested`.
- The projection band is announced as an estimate.
- Keyboard: bin list → bin detail → action → confirm, with focus returned to the bin card.
- Reduced motion disables chart animation; the table and summary stay.
- At 360 px the chart reflows to its summary and table with no horizontal overflow, action buttons are 44 px, and axe is clean with the bin detail and sell dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has grain in a bin and knows storage has a cost.
- **Likely misconception:** stored grain keeps its harvest grade and value. The bin card must show grade, moisture, temperature and days held with a trend.
- **First success:** open a bin, read the nightly change with its cause, and run the sell-or-hold projector once.
- **Teaching order:** bin card, nightly journal line, the trend projection, drying and aeration, then a quality alert.
- **Safe practice:** the projector is an estimate, and bin actions preview cost and resulting grade before commitment.

## Usability risks

- **Selling on the harvest grade** - prevention: the sale preview uses the regraded value; recovery: the ticket shows the grade applied and the difference from the original.
- **Ignoring a heating bin** - prevention: a hot or wet bin raises a red-flag card with a clock; recovery: aerate, dry or sell now side by side with costs.
- **Trusting the hold projection as a promise** - prevention: the projector labels price drift and quality loss as estimates with assumptions; recovery: the nightly journal shows what actually happened.
- **A night with no posted change read as zero loss** - prevention: the journal distinguishes `no change posted` from `$0`; recovery: the quality history shows the last measured value with its date.
- **A disabled Sell with an invisible reason** - prevention: when the lot is under a contract band or the buyer is closed, the button states the reason; recovery: the dialog offers the alternate channel or the hold option.

## Emotional experience and pacing

- **Before:** the quiet pressure of a full bin - grain is money.
- **During:** watching a trend, deciding whether patience is still paying.
- **After:** resolve to sell, dry or keep, with a reason.
- **Peak and ending:** the grade-step moment on the chart is the peak; the sale ticket at the regraded value is the ending. Remove regret-baiting - a loss is attributed, not scolded.

## Juice and feedback moments

- **Nightly quality line** (level 1): the journal posts moisture, grade and value change with a cause; reduced motion: same; sound: none.
- **Grade step** (level 2): the chart marks the step and the bin chip changes; reduced motion: text update; sound: none.
- **Drying batch** (level 2): the bin card shows recovery progress and cost; reduced motion: static text; sound: dryer hum, opt-in.

## Open questions

- Do students sell before quality drops, or only after a price rally fails?
- Is the sell-or-hold projector persuasive enough, or does price drift dominate it?
- Should aeration automation be trusted by default with a confirmation, or always stay manual?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every bin shows grade, moisture, temperature, days held and estimated value.
- [ ] The nightly quality change appears in the journal with a reason and a value effect.
- [ ] The sell-or-hold projector includes quality loss, not just price drift.
- [ ] Drying shows cost and expected grade recovery before commitment.
- [ ] The settlement uses the regraded value, and the ticket shows it.
- [ ] Every bin number is unit-labelled (°C, %, bu, $) and stamped with the day it was measured; a missing measurement reads `not tested`.
- [ ] The sell-or-hold projector labels price drift and quality loss as estimates with their assumptions, and the sale receipt shows the regraded value it applied.
- [ ] A night with no change reads `no change posted`, never -$0, and a bin that was never sampled shows no grade.
- [ ] At 360 px the chart reflows to the text summary and table with no horizontal overflow, actions are 44 px, and axe is clean with the bin detail open.
- [ ] A test names that settlement uses the regraded value, not the harvest grade.

## Core dependencies (out of scope)

- The nightly stored-quality aging model and whether it mutates the lot grade that settlement reads (`crop-quality.ts:1260`; `drying.ts:721-764`).
- Drying recovery of grade and its cost (`storage.ts:1305-1330`; `drying.ts:783-975`).
- Bin capacity, aeration and temperature models (`drying.ts:1193-1237`; `storage-desk.tsx:74-84`).
- The elevator pricing path that must consume the regraded value.

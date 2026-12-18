# Stored quality aging - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/17-stored-quality-aging-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the bin and lot passport already shows grade, moisture, temperature, days held and storage loss, engine storage alerts render with a next-step action, and the engine ages stored quality every night, but the dashboard still shows a snapshot rather than a trend: there is no projection, no sell-or-hold with quality loss (the existing store-or-sell card explicitly excludes storage cost and shrink), no nightly per-bin journal line and no quality alert.

## What the prompt asks for

- Stored quality as a living value: grade, moisture, temperature and days held on every bin card.
- Degradation over time as a clear trend, not a surprise at sale.
- The trade between waiting for price and losing quality: hold, dry or sell to protect value.
- Drying as a recovery tool with a cost and limits.
- A sell-now versus hold projector that includes quality loss.
- Every nightly change visible and attributed: what declined, by how much, and why.
- Guided Farm: a Storage card on the HUD, bin cards in Holdings, a nightly journal line and a "quality slipping" suggestion.
- Manual: storage and drying forms, the bin list and Records -> Storage -> Quality history.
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
| Bin card with grade, moisture, temp, days held, value | partial | partial | no | Passport rows (`lot-quality.ts:378-552`), structure detail (`storage-desk.tsx:374-548`), inventory value total only (`storage-desk.tsx:566-574`); no per-bin value or risk pill on a card. |
| Trend chart with grade steps and a projection band | no | no | no | `storageLossPct` is one number (`lot-quality.ts:454-460`); no history series is published. |
| Project quality in 7 and 30 days | no | no | no | No projection surface; the grade-age ladder exists only in the engine (`markets.ts:1189-1218`). |
| Sell-or-hold projector including quality loss | partial | partial | no | `StoreOrSellCard` (`market-desk.tsx:522-590`) is futures carry only and says it excludes storage cost, fees, shrink and interest (`market-teach.ts:83-84`). |
| Dry a bin with cost and expected grade recovery | partial | partial | no | `dry_batch` (`action-catalog.ts:834-840`; `action-fields.ts:753-761`); the engine reconditions grade and can stamp heat damage (`tools/registry/storage.ts:1340-1345`), but no expected recovery reaches the UI. |
| Aerate | partial | partial | no | `aerate` option (`action-fields.ts:181-193`; handler `tools/registry/storage.ts:1705-1720`); no effect preview. |
| Quality alert | no | no | no | No alert rule in the storage desk, and no storage-quality rule kind among the published automation rules (`automation-plan.ts:452-488`). |
| Nightly journal line with a cause | partial | partial | no | Wet-holding and silo-heating notices exist (`market-system.ts:528-548`, `market-system.ts:696-704`) and show in the journal notices tab (`journal-panel.tsx:74-87`); no per-bin moisture/grade/value line. |
| Records -> Storage -> Quality history | no | no | no | Records is an id index (`records-dialog.tsx:36-39`). |
| Sale preview uses the regraded value | partial | partial | no | The lot quote reads live quality (`observe-views.ts:1262-1360`); the ticket shows a Discount row, not original versus applied grade (`settlement-desk.tsx:60-66`; `protocol.ts:1457-1464`). |
| Hot or wet bin red flag with emergency actions | partial | partial | no | Risk badges, engine flags and storage alerts (`storage-desk.tsx:297-306`, `storage-desk.tsx:777-810`; `lot-quality.ts:541-545`) and a text action hint (`lot-quality.ts:837-841`); no side-by-side costs. |
| A night with no change reads "no change posted" | no | no | no | Missing values read as absent or zero: the risk table prints `{lot.elapsedHoldingDays ?? 0}d` (`storage-desk.tsx:859-864`). |
| Missing measurement reads "not tested" | partial | partial | no | Passport rows are omitted when absent (`lot-quality.ts:431-506`), but the risk table prints `0d` when days are missing (`storage-desk.tsx:859-864`). |
| Receipt for Sell/Dry/Aerate matching the journal | partial | partial | no | The shared receipt now itemizes every settlement-key line (`action-dialog.tsx:985-1008`); there is no journal-line match or grade-before -> after line. |

## Gaps

- The bin view is a snapshot: grade, moisture, temperature, days held and `storageLossPct` are single current values with no series (`lot-quality.ts:378-552`; `storage-desk.tsx:374-548`).
- No projection exists at all, so the player cannot see `Grade 2 -> Grade 3 in about 7 days`; the engine's aging ladder is not published (`markets.ts:1189-1218`).
- The one store-or-sell surface is price-only and openly excludes storage cost, shrink and fees (`market-teach.ts:83-84`), the exact costs this feature is about.
- Drying is a generic form with a fixed 15 default; the engine's recovery (grade recondition, heat damage, clock reset) is invisible before or after the call (`tools/registry/storage.ts:1340-1345`; `action-fields.ts:753-761`).
- Aeration is one option in a twelve-action form with no preview of temperature or moisture change (`action-fields.ts:181-193`).
- No quality alert rule exists, and automation offers no grade or moisture trigger in this desk (`automation-plan.ts:452-488` lists the standing rule rows and rule kinds).
- Nightly aging is mostly silent: the engine applies shrink and loss (`market-system.ts:630-710`; `drying.ts:721-764`) but the dashboard has no per-bin nightly line; only threshold notices surface (`market-system.ts:528-548`, `market-system.ts:696-704`).
- The hot/wet bin flags are text and badges without a clock or a costed `aerate / dry / sell now` set (`storage-desk.tsx:296-306`).
- A missing value can print as zero: the risk table prints `elapsedHoldingDays ?? 0` and `0d` (`storage-desk.tsx:859-864`).
- There is no Records -> Storage -> Quality history; the Records dialog is an id index (`records-dialog.tsx:36-39`).
- The sale ticket does not show the grade applied versus the harvest grade, only a merged Discount row in the desk (`settlement-desk.tsx:60-66`) and a net-only persisted receipt (`protocol.ts:1457-1464`), although the settle result carries `grade` (`logistics.ts:2106-2114`).
- The `A lot is heating` suggestion routes to the `store-grain` action (`suggestions.ts:46`, `suggestions.ts:204-231`), which moves a harvest lot into storage rather than drying or aerating the heating bin.
- Raw ids sit on player surfaces: structure id in the quality rows (`lot-quality.ts:199-205`), lot and product ids in the bin list (`storage-desk.tsx:526-541`), and the raw enabling tool in structure detail (`storage-desk.tsx:443`).

## Proposed UX

- **Bin card** in Holdings, one compact row: `Bin 2 · corn · Grade 2 · 16.5% · 18 °C · 46 d · about $12,400` with a risk pill (`Watch`) and a tiny trend arrow; everything else is one disclosure down.
- **Bin detail** on open: a 30-day quality line as a small chart with grade steps marked, plus a text summary and a data table (`Grade 2 until day 40, then Grade 3`); a projection band for 7 and 30 days marked `estimate`.
- **Sell-or-hold projector**: `Sell today $12,400` against `Hold 30 days $12,050 expected (price drift +$A, quality loss -$B, storage -$C)`, with each assumption in an inspectable row and the whole block stamped `estimate`. The horizon is a bounded stepper 1-90, default 30; drift and storage rate are read-only.
- **Drying card**: target moisture, fuel estimate, expected grade recovery, queue and cost, with a break-even line; the result is a receipt `Grade 2 -> Grade 1 · value +$X · cost $Y`.
- **Nightly line** in the existing journal: `Bin 2: moisture +0.2%, grade held, value -$40 (days held, warm bin)`, one line per bin with a `Show all bins` expansion; a night with no posting says `no change posted`, never -$0.
- **Hot/wet bin card** replaces the badges: a clock, and `Aerate · $X`, `Dry · $Y`, `Sell now · $Z` side by side.
- **Quality alert** row: `Alert me when grade drops to 3 or moisture passes 15%`, with the rule summary in the inbox.
- **Empty state:** `No stored grain. Harvest fills a bin, or buy storage.`
- **Primary flow:** Holdings bin card -> detail -> read trend and cause -> projector -> dry or sell -> receipt matching the journal line.

## Data and server needs

- A nightly quality history per lot (day, grade, moisture, temperature, loss, value, cause) projected from persisted storage quality (`market-system.ts:630-710`; `drying.ts:721-764`).
- The projection assumptions (price drift, storage rate, quality loss rate) either published by the engine or clearly labelled as UI estimates.
- The regraded value in the sale preview and the original-versus-applied grade on the ticket (`observe-views.ts:1262-1360`; `settlement-preview.ts:63-118`).
- Drying recovery estimate (expected grade, value change) before the call, from `estimateDrying` (`drying.ts:460-511`).
- Aeration effect preview (`aerationEquilibriumMoisturePct`, `drying.ts:1191-1230`).
- Alert rules with a trigger and a log, and the dryer queue if drying waits.

## Accessibility

- The trend chart has a text summary and a data table; the chart is never the only carrier.
- Grade changes are announced with words (`Grade 2 to Grade 3`), not only colour.
- Moisture and temperature always show units and timestamps; a missing measurement reads `not tested`.
- The projection band is announced as an estimate.
- Keyboard: bin list -> bin detail -> action -> confirm, with focus returned to the bin card.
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
- **A wrong next action from the alert** - prevention: a heating-lot suggestion opens dry/aerate, not store-grain; recovery: the alert card keeps the enabling tool it actually names.

## Emotional experience and pacing

- **Before:** the quiet pressure of a full bin - grain is money.
- **During:** watching a trend, deciding whether patience is still paying.
- **After:** resolve to sell, dry or keep, with a reason.
- **Peak and ending:** the grade-step moment on the chart is the peak; the sale ticket at regraded value is the ending. Remove regret-baiting - a loss is attributed, not scolded.

## Juice and feedback moments

- **Nightly quality line** (level 1): the journal posts moisture, grade and value change with a cause; reduced motion: same; sound: none.
- **Grade step** (level 2): the chart marks the step and the bin card chip changes; reduced motion: text update; sound: none.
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
- [ ] The same seed produces the same nightly quality path and the same settlement.
- [ ] Every bin number is unit-labelled (°C, %, bu, $) and stamped with the day it was measured; a missing measurement reads `not tested`.
- [ ] The sell-or-hold projector labels price drift and quality loss as estimates with their assumptions, and the sale receipt shows the regraded value it applied.
- [ ] A night with no change reads `no change posted`, never -$0, and a bin that was never sampled shows no grade.
- [ ] At 360 px the chart reflows to the text summary and table with no horizontal overflow, actions are 44 px, and axe is clean with the bin detail open.
- [ ] A test names that settlement uses the regraded value, not the harvest grade.

## Core dependencies (out of scope)

- The nightly stored-quality aging model and whether it mutates the lot grade that settlement reads (`market-system.ts:630-710`; `drying.ts:721-764`).
- Drying recovery of grade and its cost (`tools/registry/storage.ts:1340-1345`; `drying.ts:783-975`).
- Bin capacity, aeration and temperature models (`drying.ts:1191-1230`; `storage-desk.tsx:69-85`).
- The elevator pricing path that must consume the regraded value.

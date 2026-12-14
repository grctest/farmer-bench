# Apple orchard block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/18-apple-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk reads block records and renders a block plan with crop, chill, load, NAV, bearing, frost and harvest-window lines plus fruit lots and a vintage table, but the four-year wait and horizon, the training-system comparison at establishment, the wrap-around prune ribbon, the biennial strip and the lien/refusal gate are missing, and the computed block view the engine already publishes never reaches the desk.

## What the prompt asks for

- Open the ledger: acres, training system, age, crop load against 65%, prune and thin stamps, up to four yield records, structure resale, cash, opening NAV.
- Pick the failure: no dormant prune, no summer thin, a load pushed past 65%, bloom frost, a bearing year left unpicked, a lot relabelled or sold past a lien, a block removed too early.
- Watch the first change: the stamps, the load, a new yield record, a fruit lot, structure condition, a ledger line - a notice is not a change.
- Let it accumulate: ×0.85 with no prune, the overload term, the 0.18 swing after a heavy year, the age term - all inside the 0.6-1.2 clamp.
- Follow it outward: the NAV structure, owner hours, other blocks, the `FRUIT-<fieldId>-<year>` lot, the lien holder, the next crop on that field.
- Meet it next year: care stamps, yield history capped at four, age, structure resale and an unharvested year all persist.
- Catch it early: the overdue prune or thin alert with block id, expected window, next open day, severity past 30 late days and the enabling tool.
- Buy it back honestly: prune, thin, harvest, sell, repair or remove once, bounded, never a free reset to full grade.
- Stand at the gate: refused grades are refused, liens block sales, disposal costs money.
- Close the books: care, harvest, sale and removal posted once each.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Block ledger: acres, training, age, load/65%, stamps, 4 yield records, resale, NAV | partial | partial | no | Block plan lines `perennial-plan.ts:128-335`; header badges `perennial-desk.tsx:248-255` |
| Juvenile banner and first bearing year | partial | no | no | "Not bearing yet" panel `perennial-desk.tsx:502-526`; `yearsToBearing` exists only in the projection `perennial-blocks.ts:1550-1560` |
| Horizon note before establishment | no | no | no | Payback alert `observe-alerts.ts:1033-1064`; `noMonetizationPath` `perennial-blocks.ts:495-497`; neither is on a card |
| Training-system comparison at establishment | no | partial | no | Factors `perennial-blocks.ts:243-253`; establish tool `perennial-blocks.ts:141-236`; no Guided action `action-catalog.ts:42-949` |
| Prune window ribbon 350-70 wrapping the year | no | no | no | Profile `perennial-blocks.ts:118-121`; `windowAlerts` cannot draw a wrap `perennial-plan.ts:394-428` |
| Thin window 100-160 and target 65% | partial | partial | no | Load line `perennial-plan.ts:204-232`; thin tool `perennial-blocks.ts:275-333` |
| ×0.85 unpruned penalty and overload term | no | no | no | `perennialBlockFactor` `perennial-blocks.ts:1470-1519`; only `perennialQualityFactor` is a scalar in the observation `observability.ts:584-588` |
| Biennial strip with the 0.18 swing | no | no | no | `yieldHistory` `perennial-blocks.ts:648-689,1501-1509`; vintage table shows year rows only `perennial-plan.ts:337-363` |
| Care stamps and overdue alerts with next open day | partial | partial | no | Engine alerts `perennial-blocks.ts:1649-1786` in `context.alerts` `observe-views.ts:4399`; generic Alerts tab `journal-panel.tsx:346-362` |
| Fruit lot: grade, lb, book value, lien, buyer reply, no cooler | partial | partial | no | Lot cards `perennial-desk.tsx:466-500`, `perennial-plan.ts:365-392`; lien guard `perennial-blocks.ts:1192-1195` |
| Sell / dispose gate with refusal reason | partial | partial | no | `harvest_perennial_block`, `sell_perennial_fruit` tools `perennial-blocks.ts:337-392`; not in the Guided catalog; disposal `perennial-blocks.ts:1267-1328` |
| Remove confirmation with resale basis | no | partial | no | Remove tool `perennial-blocks.ts:437-456`; salvage ticket `perennial-blocks.ts:1386-1466`; no confirm card |
| Owner-hour capacity for 4/2/2/3/2 hours | no | partial | no | `PERENNIAL_OWNER_HOURS` `perennial-blocks.ts:31-33`; gate `perennial-blocks.ts:42-64`; no capacity card |
| Empty state naming the four-year wait | no | no | no | Empty block board says "No blocks match." `perennial-desk.tsx:265-267` |

## Gaps

- The Perennials desk is built from a generic state walk: `EntityRecordView.fields` is truncated to fourteen scalars (`records.ts:125,149-165`) and duplicate `kind:id` records collapse (`records.ts:199-216`), so several apple blocks can fold into one row and the persisted fields arrive in schema order, not the prompt's order.
- The computed block view - `yearsToBearing`, `cropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `nextTool`, `nextHarvestYearIndex`, `bearsWithinHorizon` (`perennial-blocks.ts:1528-1603`) - is published inside the field observation (`observability.ts:577-589`), but `liveMetricsFor` only reads top-level scalars of a matching field (`record-context.ts:37-64`), so only `perennialQualityFactor` surfaces. The desk reads `perennialBlock.yearsToBearing` for a "ready" count and then never displays it (`perennial-desk.tsx:89-102,221-226`).
- The four-year wait is the emotional core and has no surface: the "Not bearing yet" panel only populates when a record reports a `bearing`-ish field (`perennial-desk.tsx:502-526`), which the raw block record does not, so a juvenile apple block can show "No block is reported as not bearing."
- Establishment is Manual-only. The Guided catalog has no perennial actions at all (`action-catalog.ts:42-949`), so a student cannot establish an apple block from the Guided Farm, and the training-system trade-off (`open_center` 1/1 through `pergola` 1.15/1.18, `perennial-blocks.ts:243-253`) is never shown before commitment.
- The wrap-around prune window 350-70 is not drawable: `windowAlerts` splits a value like `350-70` into start 350 and due 70 (`perennial-plan.ts:403-421`), and the block record's `lastPruneDay` can itself be read as an upcoming window. The engine's real alert carries `expectedWindow` and `nextOpenDay` (`perennial-blocks.ts:1692-1701`) and lands in the generic Alerts list instead.
- The ×0.85 unpruned penalty, the overload term and the 0.18 biennial swing are computed (`perennial-blocks.ts:1487-1509`) and never attributed. The vintage table reads generic year rows and cannot distinguish a real harvest from an advisory or skipped entry (`perennial-plan.ts:337-363`), while the engine deliberately excludes both from the mean (`perennial-blocks.ts:1501-1504`).
- Structure resale and NAV exist as a `PERENNIAL-<fieldId>` structure record, but the desk filters records by `perennial` in the *kind* only (`perennial-desk.tsx:107-109`), so a plain `structure` record is invisible even though its id names the block.
- The lien and refusal gate is engine-side only: `QUALITY_REFUSED` and `SALE_REQUIRES_LIEN_RELEASE` (`perennial-blocks.ts:1189-1195`) surface after submit through `OutcomeBanner` (`outcome-banner.tsx:179-238`), not as a pre-sale state on the lot card.
- Owner hours are charged per action (`perennial-blocks.ts:31-87`) but no capacity card shows today's worked hours, so a refusal arrives as `OWNER_HOURS_EXCEEDED`.

## Proposed UX

- **Entry:** Office -> Perennials tab -> Apple block card. The desk header keeps blocks/acres/varieties but gains a "juvenile / bearing" split and a frost chip.
- **Block card (always visible):** variety, training system badge, age `2 yr`, pennant `Juvenile - harvest in 2 years` or `Bearing`, crop load `58% of 65% target`, structure condition and resale, and a lien chip when one exists.
- **Window ribbon:** one horizontal timeline with prune 350-70 drawn across the year boundary, thin 100-160, a today marker and "next open day". Text reads "open day 350 through day 70".
- **Care panel:** prune and thin stamps, the last action day, the per-acre cost, the owner hours, and the expected load or harvest-factor swing on each button, labelled `Estimate` until the pass completes.
- **Biennial strip:** last year's yield against the running mean, with the 0.18 penalty labelled "only when it applies" and the reason "last year was heavy, so this year is lighter by design".
- **Yield slots:** four records with year, score and a marker for advisory or skipped entries, excluded from the mean and visibly greyed.
- **Fruit-lot drawer:** grade, pounds, book value, lien state, buyer reply, and `Sell` / `Dispose` verbs; "No cooler - fruit settles at harvest value" is stated, not implied.
- **Establish dialog:** crop, acres, training system with yield and cost factors side by side ("engine values"), the 1,800,000 ¢/acre cost, owner hours, the four-year bearing line, and the horizon note when no sale is possible inside the run.
- **Remove confirmation:** what the structure releases, the resale basis, the same-year charge, and the disease history left behind; no free reset is implied.
- **Primary flow:** block card -> overdue prune chip -> prune in the wrap window -> thin toward 65% -> first bearing harvest -> lot with a lien -> clear the lien -> sell -> next year's strip explains the lighter crop.

## Data and server needs

- Project `perennialBlockView` (`perennial-blocks.ts:1528-1603`) as a first-class `TurnContext` field rather than a nested observation object, so the desk reads computed age, load, health, stamps and next tool directly (`observability.ts:577-589`).
- Surface `perennialBlockAlerts` with `expectedWindow`, `nextOpenDay`, `severity` and `enablingTool` as structured alerts on the block card (`perennial-blocks.ts:1649-1786`; they already enter `context.alerts` at `observe-views.ts:4399`).
- Expose the `PERENNIAL-<fieldId>` structure (condition, resale) beside the block (`perennial-blocks.ts:481-488`).
- Publish the yield-history entries with their `advisory`/`skipped` flags so the strip and slots cannot misread them (`perennial-blocks.ts:648-689,912-965`).
- Add the training factors and profile bands to the establish form from `get_perennial_profiles` (`perennial-blocks.ts:458-514`), which already returns them.
- Keep grade, lien rules, salvage and NAV engine-owned; the UI reconciles the ticket and never recomputes them.

## Accessibility

- Keyboard path: Perennials tab -> block list -> block -> care action -> Review -> confirm; the ribbon is focusable and reads its window in words.
- Crop load is a percent with the 65% target in text; pounds, dollars and hours are `tabular-nums` with units.
- Overdue, juvenile and frost states are icon plus words, never colour alone; the frost chip does not flash.
- The biennial strip has a text summary ("last year 0.9, mean 0.7, penalty applies") for reduced motion and screen readers.
- Reduced motion: the ribbon marker and strip are static; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** fruit trees take years to bear, pruning and thinning shape future fruit, and a block is an asset with resale value.
- **Likely misconception:** "an orchard should fruit every year at the same level." The biennial strip shows the 0.18 swing and why a heavy year predicts a lighter one.
- **First success:** the first dormant prune inside the wrap window, with crop load settled at 65%.
- **Teaching order:** establish -> window ribbon -> prune -> thin -> load -> biennial swing -> bearing year -> lot -> lien -> removal.
- **Safe practice:** the practice block; the horizon note stays visible and removal is previewed.

## Usability risks

- **The wrap-around prune window is missed** - prevention: the ribbon shows both ends and the next open day; recovery: a late prune with the penalty named and the factor swing shown.
- **A load above 65% is read as more fruit** - prevention: the load meter shows the overload term's direction; recovery: thinning brings it down with the grade effect shown.
- **The biennial swing is read as bad luck** - prevention: the strip names last year's crop as the input; recovery: care shows next year's factor.
- **Trust risk: structure resale is read as cash** - prevention: it is labelled NAV, not cash; recovery: the removal ticket shows the resale basis.

## Emotional experience and pacing

- **Before:** long-horizon hope, with the wait made explicit rather than hidden.
- **During:** rhythmic seasonal care - the quiet craft of the prune and the thin.
- **After:** quiet pride in a well-kept block; a small ache after a missed window.
- **Peak and ending:** the first bearing harvest is the peak; removing or selling the block is the ending. Remove the feeling that the wait was wasted.

## Juice and feedback moments

- **First prune in the wrap window** (level 1): the ribbon marker slides and the stamp lands; reduced motion: static stamp; sound: none.
- **Biennial swing warning** (level 2): the strip shows last year's heavy crop predicting a lighter one; reduced motion: static strip; sound: one low note, opt-in.
- **First bearing harvest** (level 3): the fruit-lot drawer opens with its grade and the history gains a record; reduced motion: static drawer; sound: a warm low chime, opt-in.

## Open questions

- Should a juvenile block be removable, or is that a trap worth preventing?
- Should the biennial penalty be visible before harvest, or only in the record afterward?
- How many years should a player keep a block before keeping it feels like a mistake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The four-year bearing wait and the run horizon are stated before establishment.
- [ ] The wrap-around prune window is usable by keyboard and readable in words.
- [ ] A skipped prune or an overload visibly lowers the harvest factor.
- [ ] The biennial swing is explained rather than appearing as random loss.
- [ ] A refused or liened fruit lot cannot be sold, and disposal posts once.
- [ ] Care stamps, yield history, structure condition and resale survive the year boundary.

## Core dependencies (out of scope)

- Block growth, biennial strength, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Buyer grades, lien rules and structure salvage are engine truth; the UI never recomputes NAV.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The Perennials desk is built from a generic state walk: `EntityRecordView.fields` is truncated to fourteen scalars (`records.ts:125,149-165`) and duplicate `kind:id` records collapse (`records.ts:199-216`), so several apple blocks can fold into one row and the persisted fields arrive in schema order, not the prompt's order.
  - The computed block view - `yearsToBearing`, `cropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `nextTool`, `nextHarvestYearIndex`, `bearsWithinHorizon` (`perennial-blocks.ts:1528-1603`) - is published inside the field observation (`observability.ts:577-589`), but `liveMetricsFor` only reads top-level scalars of a matching field (`record-context.ts:37-64`), so only `perennialQualityFactor` surfaces. The desk reads `perennialBlock.yearsToBearing` for a "ready" count and then never displays it (`perennial-desk.tsx:89-102,221-226`).
  - The four-year wait is the emotional core and has no surface: the "Not bearing yet" panel only populates when a record reports a `bearing`-ish field (`perennial-desk.tsx:502-526`), which the raw block record does not, so a juvenile apple block can show "No block is reported as not bearing."
  - Establishment is Manual-only. The Guided catalog has no perennial actions at all (`action-catalog.ts:42-949`), so a student cannot establish an apple block from the Guided Farm, and the training-system trade-off (`open_center` 1/1 through `pergola` 1.15/1.18, `perennial-blocks.ts:243-253`) is never shown before commitment.
  - The wrap-around prune window 350-70 is not drawable: `windowAlerts` splits a value like `350-70` into start 350 and due 70 (`perennial-plan.ts:403-421`), and the block record's `lastPruneDay` can itself be read as an upcoming window. The engine's real alert carries `expectedWindow` and `nextOpenDay` (`perennial-blocks.ts:1692-1701`) and lands in the generic Alerts list instead.
  - The ×0.85 unpruned penalty, the overload term and the 0.18 biennial swing are computed (`perennial-blocks.ts:1487-1509`) and never attributed. The vintage table reads generic year rows and cannot distinguish a real harvest from an advisory or skipped entry (`perennial-plan.ts:337-363`), while the engine deliberately excludes both from the mean (`perennial-blocks.ts:1501-1504`).
  - Structure resale and NAV exist as a `PERENNIAL-<fieldId>` structure record, but the desk filters records by `perennial` in the *kind* only (`perennial-desk.tsx:107-109`), so a plain `structure` record is invisible even though its id names the block.
  - The lien and refusal gate is engine-side only: `QUALITY_REFUSED` and `SALE_REQUIRES_LIEN_RELEASE` (`perennial-blocks.ts:1189-1195`) surface after submit through `OutcomeBanner` (`outcome-banner.tsx:179-238`), not as a pre-sale state on the lot card.
  - Owner hours are charged per action (`perennial-blocks.ts:31-87`) but no capacity card shows today's worked hours, so a refusal arrives as `OWNER_HOURS_EXCEEDED`.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.

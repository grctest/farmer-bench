# Cherry orchard block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/21-cherry-orchard.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk reads cherry block records into a block plan with crop, acres, age, chill, load, NAV, bearing, frost and harvest-window lines and shows fruit lots and vintage rows, but the five-year horizon, the establishment comparison, the wrap-around prune ribbon, the biennial record strip and the lien/refusal gate have no surface, and most of the computed block view never reaches the desk.

## What the prompt asks for

- Open the ledger: acres, training system, age, load against 68%, prune and thin stamps, up to four yield records, structure resale, cash, NAV.
- Pick the failure: a prune outside 355-65, a thin outside 105-165, an overload, bloom frost or a cold winter, a bearing year skipped, a relabel or lien, a removal.
- Watch the first change: the stamps, the load, a new yield record, a fruit lot, structure condition, a ledger line - a notice is not a change.
- Let it accumulate: ×0.85 with no prune, the overload term, the 0.1 biennial correction and the age term inside the clamp.
- Follow it outward: the NAV structure, owner hours, other blocks, the `FRUIT-<fieldId>-<year>` lot, the lien holder, the next crop on that field.
- Meet it next year: care stamps, up to four yield records, age, structure resale and an unharvested year all persist.
- Catch it early: the overdue prune or thin alert with block id, the window, the next open day, severity after 30 late days and the enabling tool.
- Buy it back honestly: prune, thin, harvest only when bearing, sell, repair or remove once, bounded, never a free reset to full grade.
- Stand at the gate: refused grades stay refused, liens block sales, disposal costs money.
- Close the books: care, harvest, sale and removal posted once each.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Block ledger: acres, training, age, load/68%, stamps, 4 yield records, resale, NAV | partial | partial | no | Block plan lines `perennial-plan.ts:128-335`; header badges `perennial-desk.tsx:248-255` |
| Juvenile state and first bearing year | partial | no | no | "Not bearing yet" panel `perennial-desk.tsx:502-526`; `yearsToBearing` exists only in the projection `perennial-blocks.ts:1557-1560` |
| Horizon card: first harvest year 5, no in-run sale path | no | no | no | Payback alert `observe-alerts.ts:1033-1064`; `noMonetizationPath` `perennial-blocks.ts` via `get_perennial_profiles` `tools/registry/perennial-blocks.ts:495-497`; neither is on a card |
| Training-system comparison at establishment | no | partial | no | Factors `perennial-blocks.ts:243-253`; establish tool `tools/registry/perennial-blocks.ts:137-237`; no Guided action `action-catalog.ts` |
| Prune window 355-65 drawn across the year | no | no | no | Profile `perennial-blocks.ts:163-178`; `windowAlerts` cannot draw a wrap `perennial-plan.ts:403-421` |
| Thin window 105-165 and target 68% | partial | partial | no | Load line `perennial-plan.ts:204-232`; thin tool `tools/registry/perennial-blocks.ts:271-333` |
| ×0.85 unpruned penalty and overload term | no | no | no | `perennialBlockFactor` `perennial-blocks.ts:1487-1491`; only `perennialQualityFactor` is a scalar observation `tools/registry/observability.ts:575-589` |
| Biennial record strip with the 0.1 swing | no | no | no | `yieldHistory` filter `perennial-blocks.ts:1501-1509`; vintage table shows year rows only `perennial-plan.ts:337-363` |
| Care stamps and overdue alerts with next open day | partial | partial | no | Engine alerts `perennial-blocks.ts:1649-1786` enter `context.alerts` `observe-views.ts:4399-4400`; generic Alerts tab `journal-panel.tsx:346-362` |
| Bloom-frost and cold-winter warning | partial | no | no | Frost line from record fields `perennial-plan.ts:284-312`; header chip `perennial-desk.tsx:218-220,253`; the 7-day forecast is unused |
| Structure resale and NAV panel | partial | no | no | NAV line `perennial-plan.ts:234-241`; structure created `perennial-blocks.ts:481-488`; block board filters kind-only `perennial-desk.tsx:107-109` |
| Fruit lot: grade, lb, book value, lien, buyer reply, no cooler | partial | partial | no | Lot cards `perennial-desk.tsx:466-500`; lien guard `perennial-blocks.ts:1192-1195`; instant-sale basis `perennial-blocks.ts:304-313` unshown |
| Sell / dispose gate with refusal reason | partial | partial | no | `sell_perennial_fruit` `tools/registry/perennial-blocks.ts:375-393`; refusal `perennial-blocks.ts:1189-1191`; disposal `1267-1328`; not in the Guided catalog |
| Remove confirmation with resale basis | no | partial | no | `removeBlock` `perennial-blocks.ts:1339-1467`; remove tool `tools/registry/perennial-blocks.ts:434-457`; no confirm card |
| Owner-hour capacity for 4/2/2/3/2 hours | no | partial | no | `PERENNIAL_OWNER_HOURS` `tools/registry/perennial-blocks.ts:31-33`; gate `42-64`; no capacity card and no wellbeing in `_astro` |
| Yield slots: four records, advisory and skipped excluded and marked | no | no | no | `MAX_BLOCK_YIELD_HISTORY` `perennial-blocks.ts:262`; flags `36-45`; entries have no id so they never become records `sessions/records.ts:99-115` |
| Empty state naming the five-year wait | no | no | no | Empty block board says "No blocks match." `perennial-desk.tsx:265-267` |

## Gaps

- The Perennials desk is a generic state walk: `EntityRecordView.fields` keeps at most fourteen scalars (`sessions/records.ts:125,149-165`) and duplicate `kind:id` records collapse (`199-216`), so several cherry blocks can fold into one row and the fields arrive in schema order, not the order a player reads.
- The computed block view - `yearsToBearing`, `cropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `nextTool`, `nextHarvestYearIndex`, `bearsWithinHorizon` (`perennial-blocks.ts:1528-1603`) - is published inside the field observation (`tools/registry/observability.ts:575-589`), but `liveMetricsFor` only reads top-level scalars of a matching field (`record-context.ts:37-64`), so only `perennialQualityFactor` surfaces. The desk reads `perennialBlock.yearsToBearing` for a "ready" count and never displays it (`perennial-desk.tsx:89-102`).
- The five-year wait is the emotional core and has no surface: the "Not bearing yet" panel only fills when a record reports a bearing-ish field (`perennial-desk.tsx:502-526`), which the raw block record does not, so a juvenile cherry block can show "No block is reported as not bearing."
- Establishment is Manual-only. The Guided catalog has no perennial action at all (`action-catalog.ts`), so a student cannot establish a cherry block from the Guided Farm and never sees the training-system trade-off (`perennial-blocks.ts:243-253`) or the 2,000,000¢/acre cost before commitment.
- The wrap-around prune window is not drawable: `windowAlerts` computes `dueDay - currentDay` and drops negatives (`perennial-plan.ts:403-409`), so `355-65` is read as a window that ended on day 65. The engine's real alert already carries `expectedWindow` and `nextOpenDay` (`perennial-blocks.ts:1692-1701`) and lands in the generic Alerts list.
- The ×0.85 unpruned penalty, the overload term, frost injury and the biennial dip are computed (`perennial-blocks.ts:1487-1509`) and never attributed. The vintage table reads generic year rows and cannot distinguish a real harvest from an advisory or skipped entry (`perennial-plan.ts:337-363`), while the engine deliberately excludes both from the mean (`perennial-blocks.ts:1501-1504`).
- Fruit-lot cards drop the fields the engine already stamps: no lien chip, no buyer reply, no "instant sale, no cooler" basis, and the sell and dispose verbs are absent from the Guided catalog even though the tools exist (`tools/registry/perennial-blocks.ts:375-393`).
- Structure resale is a `PERENNIAL-<fieldId>` structure record, but the block board filters records by `perennial` in the *kind* only (`perennial-desk.tsx:107-109`), so a plain `structure` record is invisible even though `blockChoices` would accept it by id (`perennial-plan.ts:110-125`).
- Owner hours are charged per action (`tools/registry/perennial-blocks.ts:31-87`) but no capacity card shows today's worked hours, and `extendedSystems.wellbeing` is not read anywhere in `_astro`, so a refusal arrives as `OWNER_HOURS_EXCEEDED`.

## Proposed UX

- **Entry:** Office -> Perennials tab -> Cherry block card. The header keeps blocks/acres/varieties but splits "juvenile / bearing" and shows a frost chip only when the forecast is cold.
- **Block card (always visible):** variety, training-system badge, age `2 yr`, a horizon pennant `First harvest year 5 · this run ends sooner`, crop load `58% of 68% target`, structure condition and resale, and a lien chip when one exists.
- **Horizon card:** shown in the establish dialog and pinned to the block card: "Cherries crop from year five. This run is one year. Payback is beyond the horizon; the exit is structure resale." It uses the same numbers as the payback alert, not a second computation.
- **Window ribbon:** one horizontal timeline with prune 355-65 drawn across the year boundary, thin 105-165, a today marker and "next open day". Text reads "open day 355 through day 65".
- **Care panel:** prune and thin stamps, the last action day, per-acre cost, owner hours, and the expected load or harvest-factor swing on each button, labelled `Estimate` until the pass completes.
- **Biennial strip:** last year's score against the running mean, with the 0.1 penalty labelled "only when it applies" and the reason "last year was heavy, so this year is lighter by design".
- **Yield slots:** four rows with year, score, and an advisory/skipped marker greyed and excluded from the mean.
- **Structure panel:** condition, resale basis, and what removal would release; removal opens a confirmation that repeats the salvage basis and the same-year charge rule.
- **Fruit-lot drawer:** grade, pounds, book value, lien state, buyer reply, and `Sell` / `Dispose` verbs; "No cooler - fruit settles at harvest value" is stated, not implied.
- **Establish dialog:** crop, acres, training system with yield and cost factors side by side ("engine values"), cost, owner hours, the five-year bearing line, and the horizon note.
- **Primary flow:** block card -> horizon read -> overdue prune chip -> prune in the wrap window -> thin toward 68% -> next year's strip explains the lighter crop -> remove or keep, with the salvage previewed.

## Data and server needs

- Project `perennialBlockView` (`perennial-blocks.ts:1528-1603`) as a first-class `TurnContext` field instead of a nested observation object (`tools/registry/observability.ts:575-589`).
- Surface `perennialBlockAlerts` with `expectedWindow`, `nextOpenDay`, `severity` and `enablingTool` as structured alerts on the block card (`perennial-blocks.ts:1649-1786`; already in `context.alerts` at `observe-views.ts:4399-4400`).
- Expose the `PERENNIAL-<fieldId>` structure (condition, resale) beside the block (`perennial-blocks.ts:481-488`).
- Publish yield-history entries with their `advisory`/`skipped` flags and a stable id so the strip and slots cannot misread them (`perennial-blocks.ts:648-689,912-965`; `sessions/records.ts:99-115`).
- Carry the training factors and profile bands into the establish form from `get_perennial_profiles` (`tools/registry/perennial-blocks.ts:458-514`), which already returns them.
- Publish `workedHoursToday` and `maxHoursPerDay` to the game context so the capacity card is real (`tools/registry/perennial-blocks.ts:89-107`).
- Keep grade, lien rules, salvage and NAV engine-owned; the UI reconciles the ticket and never recomputes them.

## Accessibility

- Keyboard path: Perennials tab -> block list -> block -> care action -> Review -> confirm; the ribbon is focusable and reads its window in words.
- Crop load is a percent with the 68% target in text; pounds, dollars and hours are `tabular-nums` with units.
- Overdue, juvenile, lien and frost states are icon plus words, never colour alone; the frost chip does not flash.
- The biennial strip has a text summary ("last year 0.9, mean 0.7, penalty applies") for reduced motion and screen readers.
- Reduced motion: the ribbon marker and strip are static; the existing `fb-rise`/`fb-stamp` animations fall back under `prefers-reduced-motion` (`global.css:216-219`); sound stays opt-in.

## Player mental model and learnability

- **Prerequisites:** fruit trees take years to bear, pruning and thinning shape future fruit, and a block is an asset with resale value.
- **Likely misconception:** "Good care will make it fruit this year." The horizon card says plainly that the bearing year is beyond the run, so care reads as stewardship of value.
- **First success:** the first dormant prune inside the wrap window, with the stamp landing and the overdue chip clearing.
- **Teaching order:** establish -> horizon truth -> prune -> thin -> load -> structure value -> removal or long-run bearing.
- **Safe practice:** practice block; the horizon card stays visible and removal is previewed.

## Usability risks

- **The player feels cheated after investing in a block that cannot bear** - prevention: the horizon card states the payback gap before the first dollar is spent; recovery: the structure panel shows what is still owned.
- **The wrap-around prune window is missed** - prevention: the ribbon shows both ends and the next open day; recovery: a late prune with the penalty named.
- **Load is read as a quality score** - prevention: "target 68%" with the overload direction; recovery: the thin moves it toward target.
- **Trust risk: removal is expected to recover establishment cost** - prevention: the remove dialog shows the resale basis, not the cost; recovery: the ledger shows the single salvage posting.

## Emotional experience and pacing

- **Before:** a deliberate, almost romantic commitment to a long horizon.
- **During:** calm care with the background knowledge that this is for later.
- **After:** quiet satisfaction in a well-kept structure; a pang at the horizon.
- **Peak and ending:** the first prune in its window is a small peak; keeping or removing the block is the ending. Remove the feeling of being tricked by the wait.

## Juice and feedback moments

- **Block established** (level 2): the rows appear and the horizon card settles beside the structure value; reduced motion: static card; sound: a soft planting thud, opt-in.
- **Prune in the wrap window** (level 1): the overdue chip clears and the stamps update; reduced motion: static; sound: none.
- **Thin completes** (level 1): the load bar moves toward 68%; reduced motion: final bar; sound: none.
- **Structure value milestone** (level 3, rare): the NAV panel marks a new value tier; reduced motion: static tier; sound: one warm low chime, opt-in.

## Open questions

- Should a cherry block be offered at all in a standard-length run, or only in a long-horizon mode?
- How can juvenile care be satisfying without a harvest to anchor it?
- Is structure value a strong enough second reward, or does the block need a mid-run milestone?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The five-year bearing horizon and no in-run sale path are stated before establishment.
- [ ] Harvest before age 5 is rejected as not bearing, with the bearing year named.
- [ ] The wrap-around prune window is reachable and readable in words.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, yield history and structure value survive the year boundary.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the five-year bearing gate are engine truth.
- Buyer grades, liens and structure salvage are engine truth; the UI never recomputes NAV.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The Perennials desk is a generic state walk: `EntityRecordView.fields` keeps at most fourteen scalars (`sessions/records.ts:125,149-165`) and duplicate `kind:id` records collapse (`199-216`), so several cherry blocks can fold into one row and the fields arrive in schema order, not the order a player reads.
  - The computed block view - `yearsToBearing`, `cropLoadPct`, `standHealthPct`, `diseasePressurePct`, `lastPruneYearIndex`, `nextTool`, `nextHarvestYearIndex`, `bearsWithinHorizon` (`perennial-blocks.ts:1528-1603`) - is published inside the field observation (`tools/registry/observability.ts:575-589`), but `liveMetricsFor` only reads top-level scalars of a matching field (`record-context.ts:37-64`), so only `perennialQualityFactor` surfaces. The desk reads `perennialBlock.yearsToBearing` for a "ready" count and never displays it (`perennial-desk.tsx:89-102`).
  - The five-year wait is the emotional core and has no surface: the "Not bearing yet" panel only fills when a record reports a bearing-ish field (`perennial-desk.tsx:502-526`), which the raw block record does not, so a juvenile cherry block can show "No block is reported as not bearing."
  - Establishment is Manual-only. The Guided catalog has no perennial action at all (`action-catalog.ts`), so a student cannot establish a cherry block from the Guided Farm and never sees the training-system trade-off (`perennial-blocks.ts:243-253`) or the 2,000,000¢/acre cost before commitment.
  - The wrap-around prune window is not drawable: `windowAlerts` computes `dueDay - currentDay` and drops negatives (`perennial-plan.ts:403-409`), so `355-65` is read as a window that ended on day 65. The engine's real alert already carries `expectedWindow` and `nextOpenDay` (`perennial-blocks.ts:1692-1701`) and lands in the generic Alerts list.
  - The ×0.85 unpruned penalty, the overload term, frost injury and the biennial dip are computed (`perennial-blocks.ts:1487-1509`) and never attributed. The vintage table reads generic year rows and cannot distinguish a real harvest from an advisory or skipped entry (`perennial-plan.ts:337-363`), while the engine deliberately excludes both from the mean (`perennial-blocks.ts:1501-1504`).
  - Fruit-lot cards drop the fields the engine already stamps: no lien chip, no buyer reply, no "instant sale, no cooler" basis, and the sell and dispose verbs are absent from the Guided catalog even though the tools exist (`tools/registry/perennial-blocks.ts:375-393`).
  - Structure resale is a `PERENNIAL-<fieldId>` structure record, but the block board filters records by `perennial` in the *kind* only (`perennial-desk.tsx:107-109`), so a plain `structure` record is invisible even though `blockChoices` would accept it by id (`perennial-plan.ts:110-125`).
  - Owner hours are charged per action (`tools/registry/perennial-blocks.ts:31-87`) but no capacity card shows today's worked hours, and `extendedSystems.wellbeing` is not read anywhere in `_astro`, so a refusal arrives as `OWNER_HOURS_EXCEEDED`.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.

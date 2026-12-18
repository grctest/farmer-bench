# Flower cooler - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/infrastructure-09-flower-cooler.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the engine owns a real cooler: `build_structure` offers `structureKind: flower_cooler` (`structures.ts:370-383`), the build posts $4,000 and creates a 2,400-bunch structure with a fixed 3.5 °C / 92.5% RH hold plus a linked infrastructure asset (`infrastructure-assets.ts:368-380`, `578-642`), nightly energy and handling cost is computed from the holding values and posted once per day (`infrastructure-assets.ts:644-714`), a failed cooler raises spoilage to ×1.25 (`infrastructure-assets.ts:1187-1194`), and the Florist bench shows per-lot grade, vase life, holding temperature, the sale gate, a cull tray and the cooler/decay disclosures (`florist-bench.tsx:217-313`, `377-441`). What moved since the previous report: the bench now has a per-lot sale gate with a cooler block (`flower-plan.ts:28-116`), a cull tray with disposal actions (`florist-bench.tsx:315-376`), and the storage lot view carries holding temperature and RH (`protocol.ts:1550-1592`). What is still missing: there are no setpoints (the engine has no setter and `hold_flowers` ignores caller values, `storage.ts:1814-1819`), no capacity readout on the bench, no grade forecast or nightly decay line, no store/take-out verbs, no build card, and the bench's "cooler action" can match the dairy bulk-tank cooler instead of the flower cooler (`florist-bench.tsx:115-117`).

## What the prompt asks for

- Make the cooler a real building the player chooses to build, place and pay for, with capacity in bunches.
- Give the player temperature and humidity setpoints whose effect on stored bunch grade is visible.
- Show nightly decay honestly: a warm, crowded or failed cooler loses grade; a cool, humid one holds it.
- Connect decay to money: the florist price follows the stored grade.
- Make the cooler an enabling tool: grading and selling flowers asks for a working cooler and explains why.
- Include running cost, failure, repair and resale so the asset feels owned, not conjured.
- Guided Farm: a `Flower cooler` card under `Buildings & works`, a `Store in cooler` verb on the harvest, a `Cold storage` chip on lots and a `Cooler needed` gate on the florist sale dialog.
- Manual: build / inspect / repair, `Hold flowers`, the setpoint form and a storage panel with bunch counts.
- AI cockpit: a `Cold chain` monitor with capacity, setpoints, nights held, grade forecast, condition and the model's decisions.
- A cooler card with dials (current vs target), capacity and condition bars, `Energy $/day`, `Nights this season` and a `Sellable` / `Warm` / `Failed` chip.
- A bunch lot list, a grade forecast strip (`A -> B in 2 nights -> C in 5`), a build dialog and an empty state.
- Before/after feedback per night, an Inbox alert on failure, a settlement line on sale, a refusal that never discards bunches, an in-dialog receipt and the deal visible before storing or selling.
- Tutorials (build and store, change a setpoint, repair), later layers (humidity control, backup power, second cooler, mastery badge), specific failure messages, crew and thermostat automation.
- Accessibility: numbers and units on dials, letter-plus-word grades, typed/stepped dials, focus trap, static forecast under reduced motion, stacked cards on narrow screens, 44 px targets, clean axe and a keyboard path.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build and pay for the cooler | partial | partial | partial | `build_structure` offers `structureKind: flower_cooler` (`structures.ts:370-383`), charging $4,000 and 24 owner hours (`infrastructure-assets.ts:368-380`, `578-608`); it is an uncovered specialist action (`action-catalog.ts:2694-2717`), not a `Buildings & works` card |
| Capacity in bunches | partial | partial | no | engine capacity is 2,400 with a capacity gate (`infrastructure-assets.ts:374`, `401-415`); the storage structure view carries capacity/used/free (`protocol.ts:1531-1548`) but the Florist bench never reads it and shows only `bunches on hand` from the enterprise budget (`florist-bench.tsx:146-152`) |
| Temperature and humidity setpoints | no | no | no | holding values are build-time structure fields (`infrastructure-assets.ts:636-637`) with no writing tool; `hold_flowers` explicitly ignores caller setpoint keys (`storage.ts:1814-1819`) |
| Nightly decay shown per lot | no | no | no | `flowerCoolerSpoilageFactor` is computed (`infrastructure-assets.ts:1190-1224`) but the bench prints `NotPublished` for the decay rate (`florist-bench.tsx:438-441`) |
| Grade -> price | partial | partial | no | grade ladder with haircuts renders when the enterprise slice carries it (`florist-bench.tsx:489-526`); the sale gate marks settlement price `not-published` (`flower-plan.ts:97-103`) |
| Cooler needed gate on sale | yes | partial | no | `COOLING_REQUIRED` / `COOLER_FULL` alerts (`observe-alerts.ts:2666-2705`) feed the cooler block of `flowerSaleGate` (`flower-plan.ts:28-48`), shown per lot in a disclosure (`florist-bench.tsx:300-309`) |
| Hold flowers | partial | partial | partial | `hold_flowers` is an action of `manage_storage` (`storage.ts:2344-2393`, `1758-1839`); the bench offers no store verb and the only covered `manage_storage` shortcut is dry grain (`action-catalog.ts:833-840`) |
| Inspect cooler | partial | partial | no | cooler temperature/RH comes from held lots (`florist-bench.tsx:90-99`, `386-398`); a cooler with no lots shows nothing beyond the generic record line; condition and capacity are not on the bench |
| Repair | partial | partial | no | `repair_infrastructure_asset` exists (`infrastructure.ts:301-412`) but the bench's `coolerAction` is any action whose text matches `/cooler/i` (`florist-bench.tsx:115-117`), which can be the dairy `Service the bulk-tank cooler` (`action-catalog.ts:566-573`) |
| Running cost | partial | partial | no | energy + handling post nightly (`infrastructure-assets.ts:644-714`); only the enterprise `coolerCents` budget line shows it (`florist-bench.tsx:186-190`), with no $/day on a card |
| Failure, resale | partial | no | no | structure failure raises spoilage to ×1.25 and alerts (`infrastructure-assets.ts:1187-1194`; `observe-alerts.ts:2666-2684`); resale value is engine state (`infrastructure-assets.ts:633-634`) with no UI |
| Grade forecast strip | no | no | no | no component; decay per night is not projected (`florist-bench.tsx:438-441`) |
| Bunch lot list with take out | partial | partial | no | lots render with grade, quantity, vase life, holding temp/RH and the ladder (`florist-bench.tsx:217-313`); no `Take out` verb |
| Empty state | partial | no | no | the bench returns `null` when there are no flower lots and no enterprise rows (`florist-bench.tsx:72-74`); no `No cooler yet` teaching state |
| AI decisions with forecast seen | no | no | partial | the AI timeline lists log lines and tool calls (`AIScreen.tsx:636-641`); the decision trace groups by domain with tool counts and errors (`decision-trace.ts:175-246`), with no grade forecast or setpoint |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- **The setpoint form has no server backing.** `holdingTempC` / `holdingRhPct` are written only at build time (`infrastructure-assets.ts:636-637`), and `hold_flowers` ignores caller setpoints (`storage.ts:1814-1819`). A dial that cannot save is worse than no dial; the card must show the fixed holding spec as `Holding 3.5 °C · 92.5% RH (fixed)` until a setpoint tool exists.
- **Capacity is invisible where the decision happens.** The `COOLER_FULL` alert is honest and now carries `heldBunches` / `capacityBunches` in its engine data (`observe-alerts.ts:2688-2702`), and the storage structure view has capacity/used/free (`protocol.ts:1531-1548`), but the desk alert view keeps only id, code, message and enabling tool (`protocol.ts:1594-1599`) and the bench never shows `held / 2,400 bunches` before the player cuts or stores.
- **The cooler action is ambiguous.** `actions.find((action) => /cooler/i.test(...))` (`florist-bench.tsx:115-117`) can bind the dairy bulk-tank service action (`action-catalog.ts:566-573`); on a mixed farm the florist bench would offer the wrong cooler's repair.
- **The `COOLING_REQUIRED` copy names the wrong tool.** The alert message says `hold flowers with hold_produce before cut` while `enablingTool` resolves `hold_flowers` (`observe-alerts.ts:2675-2676`).
- **No grade forecast or nightly line.** The engine applies decay but publishes no per-night grade-step or reason (`florist-bench.tsx:438-441`); the player learns a drop only from the vase-life number.
- **No build card.** `build_structure` is buried in the specialist tail with a raw `structureKind` enum (`structures.ts:370-383`; `action-catalog.ts:2694-2717`); the dialog's deal block prints only the selected target because no cooler-specific summary exists (`action-summary.ts:452-484`).
- **No store/take-out verbs on the bench.** `hold_flowers` exists inside `manage_storage` (`storage.ts:1758-1839`, `2344-2393`) but the bench offers no button and no lot picker; the prompt's `Store in cooler` and `Take out` are absent.
- **Failure is not owned per lot.** The cooler alert is desk-level. The per-lot sale gate now shows the cooler block (`florist-bench.tsx:300-309`; `flower-plan.ts:32-48`), which is an improvement, but a failed cooler does not mark the lots it held or show the spoilage factor on each row; the alert's `spoilageFactor` is dropped by the desk view (`observe-alerts.ts:2677-2683`; `protocol.ts:1594-1599`).
- **Power is disconnected.** There is a power panel (`power-panel.tsx`), but no link from a cooler failure or the `COOLING_REQUIRED` alert to power or generator state.
- **No receipt specifics.** The shared receipt shows money lines and a flavour line (`action-dialog.tsx:1043-1100`); no bunch before -> after, capacity, grade now or expiry.
- **No teaching.** The tutorial objectives are plant/tend/harvest/sell/chore/bees/wildlife/pond/day 7 (`tutorial.ts:99-175`); no cooler step or flower cold-chain goal.
- (new) **The bench's cooler section is read-only and infers the cooler from lots, records or an alert** (`florist-bench.tsx:105-114`, `377-442`); it has no condition, capacity, operating cost or `Nights this season`, so the `Sellable` / `Warm` / `Failed` status chip the prompt asks for does not exist.
- (new) **The energy formula reads the holding values but the bench never shows the daily number it posts** (`infrastructure-assets.ts:644-674`, `683-714`); only the annual enterprise `coolerCents` line is visible (`florist-bench.tsx:186-190`).
- (new) **A failed cooler asset can block selling without raising spoilage.** The cooling gate refuses when the linked asset is `failed` or the structure condition is at the failure threshold (`infrastructure-assets.ts:458-461`), but `flowerCoolerSpoilageFactor` reads only the structure condition (`infrastructure-assets.ts:1190-1194`). So an asset-failed cooler can refuse the sale while the nightly spoilage stays 1.0 - the opposite of the prompt's "failed cooler speeds spoilage".

## Proposed UX

- **`Flower cooler` card (Processing desk beside the Florist bench, and the Infrastructure structures list):** status chip (`Sellable` / `Warm` / `Failed`), a capacity bar `held / capacity bunches`, condition bar, `Holding 3.5 °C · 92.5% RH` with `fixed by the build spec` when no setpoint exists, `Energy + handling $/day` from the posted ledger lines, and `Nights this season`.
- **Bunch lot rows:** grade as `A - premium`, nights held, `vase 6 of 12 d`, holding °C/RH, one `Take out` verb and one `Store` verb when the lot is not held.
- **Store flow:** lot picker (variety, bunches, grade, nights held; bunches default to the whole lot) -> confirm block with `remaining capacity`, `temperature now`, and the grade outlook at the fixed hold -> confirm -> receipt `bunches before -> after · capacity · grade now`, with `Store another lot` / `Done`.
- **Sale gate:** keep the per-lot `Sale gate` disclosure (`florist-bench.tsx:300-309`) and add the cooler's own line `Cooler needed: build or repair it to hold or sell flowers` with a `Build cooler` / `Repair cooler` button bound by structure, not by text match.
- **Build card:** a small sheet with cost `$4,000`, 24 owner hours, 2,400-bunch capacity, 3.5 °C / 92.5% RH, expected daily energy, resale basis and `Flowers are graded and sold through it`; the confirm button names the structure.
- **Failure state:** a red `Failed` chip, `spoilage ×N` on the card, affected lots kept listed with their grade, and one `Repair` primary action linking the cooler asset.
- **Empty state:** `No cooler yet. Build one to hold cut flowers.` with the build button and a two-line why (grade holds longer cold; the florist sale needs it).
- **Setpoints (when the engine gains them):** bounded steppers with `°C` and `% RH` chips, safe band marked, last-good defaults, and the forecast recomputed on change.
- **AI cockpit:** a `Cold chain` group in the decision trace listing build, hold, repair and sale calls with the capacity and hold temperature at the time.

## Data and server needs

- Publish the cooler structure as a typed desk slice: `structureId`, `conditionPct`, `bunchCapacity`, `heldBunches`, `remainingBunches`, `holdingTempC`, `holdingRhPct`, `operatingCentsPerDay`, `spoilageFactor`, `failed`, `resaleValueCents`. The bench currently reconstructs temperatures from lot rows (`florist-bench.tsx:90-99`) and the storage structure view lacks the hold and cost (`protocol.ts:1531-1548`).
- Keep the engine's cooler alert data instead of dropping it: `structureId`, `heldBunches`, `capacityBunches`, `spoilageFactor` are emitted (`observe-alerts.ts:2677-2702`) but the desk alert view keeps only four fields (`protocol.ts:1594-1599`).
- Add a `setFlowerCoolerSetpoints` (or equivalent) engine tool before the UI promises dials; `hold_flowers` must stop ignoring setpoints (`storage.ts:1814-1819`).
- Publish a per-night decay reason (`warm hold`, `power failure`, `RH low`) and a grade-step forecast, or keep the forecast explicitly `not published` as the bench does now (`florist-bench.tsx:438-441`).
- Project the grade-based settlement price or the haircut ladder per lot so the sale dialog can show the discount before the sale (`flower-plan.ts:97-103`).
- Fix the `COOLING_REQUIRED` message to name `hold_flowers` (`observe-alerts.ts:2675`).
- Give the florist bench a structure-bound repair/build action reference instead of a text search (`florist-bench.tsx:115-117`).
- Surface the cooler's power dependency from the power seam (`power-panel.tsx`) if a power failure is meant to warm the cooler.

## Accessibility

- Every dial and bar carries a number and unit: `3.5 °C`, `92.5% RH`, `240 / 2,400 bunches`; colour is never the only carrier.
- Grade chips read `A - premium`, `B`, `C`, `cull` in words; the ladder marks the current rung with brackets and weight, not colour alone (`florist-bench.tsx:283-299`).
- Dial values can be typed and stepped with arrow keys; the cooler dialog traps focus and returns it to the cooler card (`action-dialog.tsx:166`).
- Reduced motion keeps the forecast strip static and removes the bar fill; no information is carried by a fan animation.
- Narrow screens: the lot table collapses to stacked cards; at 360 px the card, forecast and sale dialog stack with no horizontal overflow and 44 px targets.
- Axe clean with the cooler dialog open; the `Sellable` / `Warm` / `Failed` chip is announced as text; setpoint fields are named by their visible labels.
- A keyboard-only path reaches build, store, take out, repair and sale in that order.

## Player mental model and learnability

- **Prerequisites:** the student knows cut flowers are graded and sold for a price and that heat speeds spoilage; the glossary already defines vase life, bunch, cold chain and market cap (`glossary.ts:860-883`).
- **Likely misconception:** a cooler is a freezer, so colder must be better. The card must show the safe holding band and the grade outcome at the current hold, and capacity in bunches as a hard limit.
- **First success:** store one lot and see `Grade A · 1 night held · vase 6 of 12 d` the next morning.
- **Teaching order:** build the cooler, store a lot, read the grade ladder, hit capacity once, repair a failure, sell by grade.
- **Safe practice:** a starter cooler with spare capacity so the first lot can be stored, taken out and re-stored without a cull.

## Usability risks

- **Overfilling the cooler** - prevention: the store step shows remaining capacity in bunches; recovery: the refusal lists the lots to sell or move out and keeps the lot intact (`infrastructure-assets.ts:506-548`).
- **Missing a power failure overnight** - prevention: an Inbox alert, a red status chip and the spoilage factor; recovery: the card links to the generator panel and offers `Repair`.
- **Trusting the grade forecast as a promise** - prevention: it is labelled a forecast and recomputed when condition changes; recovery: the sale dialog shows the actual stored grade and discount before the sale.
- **A missing temperature reading read as cold** - prevention: `no reading` plus the last known value and its time, never a comfortable default; the bench already says `A cooler is recorded but no holding reading is published` when a cooler is recorded (`florist-bench.tsx:399-403`); recovery: the card flags the gap.
- **A lot silently dropping off the list after a failure** - prevention: failed-cooler lots stay listed with the spoilage factor and a `Repair` action; recovery: the repair receipt lists the affected lots and their new grade.
- **Repairing the dairy cooler from the flower bench** - prevention: bind the action to the flower cooler structure id (`florist-bench.tsx:115-117`); recovery: the repair sheet names the structure and its lots.

## Emotional experience and pacing

- **Before:** pride at the armful of zinnias and the humming cold room.
- **During:** caretaker attention - capacity, the holding number, the nightly line.
- **After:** satisfaction at a premium sale, or a fair sting when a warm night slips a lot from A to B.
- **Peak and ending:** the nightly grade hold is quiet drama; the florist settlement line is the ending that connects the cooler to the check.

## Juice and feedback moments

- **Lot stored** (level 2): the capacity bar fills and the lot row appears with `nights held 0`; reduced motion: instant rows; sound: none.
- **Nightly decay line** (level 1): a compact `A -> B · warm hold` line per lot; reduced motion: same; sound: none.
- **Cooler failure** (level 2): the status chip turns red and the outlook slides toward C; reduced motion: static red chip and values; sound: optional alert with a visual equivalent.
- **Premium sale** (level 3, milestone): the settlement line shows grade, discount and final price as the count settles; reduced motion: final price highlighted; sound: none.

## Open questions

- Is capacity in bunches readable to a student, or should the card also show an acre equivalent?
- Should the grade forecast update live while a setpoint is dragged, or only on release?
- How many nights of decay are needed before a grade drop feels earned rather than arbitrary?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build a cooler, store a flower lot and explain why the lot has the grade it does.
- [ ] Capacity in bunches is enforced, and a full cooler refuses with a specific next step.
- [ ] Changing temperature or humidity visibly changes the grade forecast (or the card states the hold is fixed when no setpoint exists).
- [ ] A failed cooler both blocks selling and speeds spoilage, whether the failure is the structure condition or the linked asset; repair restores both.
- [ ] The sale price reflects the stored grade and is shown before the sale.
- [ ] Energy cost appears in the journal and the season summary, and the card shows the daily figure.
- [ ] No path silently discards bunches or mints a cooler for free.
- [ ] No raw tool name, JSON or lot id appears on the cooler surface; lots are chosen by variety, grade and nights held.
- [ ] Temperature, humidity, capacity and decay are bounded, unit-labelled and defaulted to the last good setpoints; a setpoint outside the safe band is explained before saving.
- [ ] The store step shows remaining capacity, current setpoints and the forecast beside the choice, and every store, repair and sale ends in a receipt.
- [ ] A cooler with no temperature reading shows `no reading` with the last known value, not a cold default; a test names that behaviour.
- [ ] The repair/build action is bound to the flower cooler structure, not a text match.
- [ ] At 360 px the cooler card and sale dialog have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- The decay curve, grade discounts, bunch-capacity enforcement, energy formula and the exact enabling-tool gate are engine-owned (`infrastructure-assets.ts:401-415`, `644-714`, `1190-1224`); this report asks that they be surfaced honestly.
- Temperature and humidity setpoints need an engine writing tool and a persisted setpoint model before the UI can offer dials (`infrastructure-assets.ts:636-637`; `storage.ts:1814-1819`).
- Whether a cooled lot is a separate storage entity or a field on the lot is an engine data-model decision (`storage.ts:1758-1839`).
- Florist demand and market price curves belong to the sales and marketing features (`flower-enterprise.ts`; `protocol.ts` flower enterprise desk).
- Per-night grade-step and decay reasons must be published by the engine or stay explicitly `not published` (`florist-bench.tsx:438-441`).

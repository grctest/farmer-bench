# Flower cooler - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infrastructure-09-flower-cooler.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine owns a real cooler: `build_structure` builds one for $4,000 with 2,400-bunch capacity and a fixed 3.5 °C / 92.5% RH hold, `hold_flowers` enforces capacity and stamps the lot, nightly energy/handling cost posts to the ledger, a failed cooler doubles spoilage, and the Florist bench already shows holding temperature, sale gates, cull tray and the flower budget; but there are no setpoints (the engine has no setter), no grade forecast, no nightly decay line, no capacity readout on the bench, and the bench's "cooler action" can match the dairy bulk-tank cooler instead of the flower cooler.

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
| Build and pay for the cooler | partial | partial | partial | `build_structure` offers `structureKind: flower_cooler` (`structures.ts:342-364`), charges $4,000 and 24 owner hours (`infrastructure-assets.ts:370-382`, `582-646`); it is an uncovered specialist action (`action-catalog.ts:2674-2704`), not a `Buildings & works` card |
| Capacity in bunches | partial | partial | no | Engine capacity 2,400 and capacity gate (`infrastructure-assets.ts:483-548`); the bench shows only `bunches on hand` from the enterprise budget (`florist-bench.tsx:148-162`), never held/capacity |
| Temperature and humidity setpoints | no | no | no | Holding values are structure fields (`infrastructure-assets.ts:640-641`) with no writing tool; `hold_flowers` explicitly ignores caller setpoints (`storage.ts:1807-1814`) |
| Nightly decay shown per lot | no | no | no | `flowerCoolerSpoilageFactor` is a readout only (`infrastructure-assets.ts:1203-1207`); the bench prints `NotPublished` for the decay rate (`florist-bench.tsx:442-445`) |
| Grade -> price | partial | partial | no | Grade ladder with haircuts (`florist-bench.tsx:493-530`); the gate marks settlement price `not-published` (`flower-plan.ts:96-102`) |
| Cooler needed gate on sale | yes | partial | no | Storage alerts `COOLING_REQUIRED` / `COOLER_FULL` (`observe-alerts.ts:2665-2703`) feed the cooler block of `flowerSaleGate` (`flower-plan.ts:31-47`), shown per lot (`florist-bench.tsx:304-313`); copy also appears in `language.ts:93-96` |
| Hold flowers | partial | partial | partial | `hold_flowers` (`storage.ts:1744-1839`) is a specialist action; the bench offers no store verb |
| Inspect cooler | partial | partial | no | Cooler temps come from held lots (`florist-bench.tsx:88-101`); a cooler with no lots shows nothing; condition and capacity are not on the bench |
| Repair | partial | partial | no | `repair_infrastructure_asset` exists (`infrastructure.ts:303-414` per the fence report) but the bench's `coolerAction` is any action whose text matches `/cooler/i` (`florist-bench.tsx:119-121`), which can be the dairy `Service the bulk-tank cooler` (`action-catalog.ts:562-569`) |
| Running cost | partial | partial | no | Energy + handling post nightly (`infrastructure-assets.ts:648-731`); only the enterprise `coolerCents` budget line shows it (`florist-bench.tsx:190-191`), no $/day on a card |
| Failure, resale | partial | no | no | Failure doubles spoilage and alerts (`infrastructure-assets.ts:1203-1207`; `observe-alerts.ts:2665-2683`); resale value is engine state (`infrastructure-assets.ts:637-638`) with no UI |
| Grade forecast strip | no | no | no | No component; decay per night is not projected (`florist-bench.tsx:442-445`) |
| Bunch lot list with take out | partial | partial | no | Lots render in the bench with grade, vase life, temp and ladder (`florist-bench.tsx:221-317`); no `Take out` verb |
| Empty state | partial | no | no | Bench returns `null` when there are no flower lots and no enterprise rows (`florist-bench.tsx:70-72`); no `No cooler yet` teaching state |
| AI decisions with forecast seen | no | no | partial | AI timeline lists log lines and tool calls (`AIScreen.tsx:235-289`); decision trace groups by domain (`decision-trace.ts:173-248`) with no grade forecast or setpoint |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- **The setpoint form has no server backing.** `holdingTempC` / `holdingRhPct` are written only at build time (`infrastructure-assets.ts:640-641`), and `hold_flowers` rejects or ignores caller setpoints (`storage.ts:1807-1814`). A dial that cannot save is worse than no dial; the card must show the fixed holding spec as `Holding 3.5 °C · 92.5% RH (fixed)` until a setpoint tool exists.
- **Capacity is invisible where the decision happens.** The COOLER_FULL alert is honest (`observe-alerts.ts:2687-2703`) but the bench never shows `held / 2,400 bunches` before the player cuts or stores.
- **The cooler action is ambiguous.** `actions.find((action) => /cooler/i.test(...))` (`florist-bench.tsx:119-121`) can bind the dairy bulk-tank service action; on a mixed farm the florist bench would offer the wrong cooler's repair.
- **The `COOLING_REQUIRED` copy names the wrong tool.** The alert message says `hold flowers with hold_produce before cut` while `enablingTool` resolves `hold_flowers` (`observe-alerts.ts:2674-2675`).
- **No grade forecast or nightly line.** The engine applies decay but publishes no per-night grade-step or reason (`florist-bench.tsx:442-445`); the player learns a drop only from the vase-life number.
- **No build card.** `build_structure` is buried in the specialist tail with a raw `structureKind` enum (`structures.ts:355-358`); the dialog's "deal" block prints only the selected target because no cooler-specific summary exists (`action-summary.ts:470-488`).
- **No store/take-out verbs on the bench.** `hold_flowers` exists as a tool (`storage.ts:1744`) but the bench offers no button and no lot picker; the prompt's `Store in cooler` and `Take out` are absent.
- **Failure is not owned per lot.** The cooler alert is desk-level; a failed cooler does not mark the lots it held or show the spoilage factor on each row.
- **Power is disconnected.** There is a power panel (`power-panel.tsx`), but no link from a cooler failure or the COOLING_REQUIRED alert to power or generator state.
- **No receipt specifics.** The generic receipt stage shows money lines and a flavor line (`action-dialog.tsx:883-981`, `870-881`); no bunch before -> after, capacity, grade now or expiry.
- **No teaching.** The tutorial objectives are plant/tend/harvest/sell/chore/bees/wildlife/pond/day 7 (`tutorial.ts:97-172`); no cooler step or flower cold-chain goal.

## Proposed UX

- **`Flower cooler` card (Processing desk beside the Florist bench, and the Infrastructure structures list):** status chip (`Sellable` / `Warm` / `Failed`), a capacity bar `held / capacity bunches`, condition bar, `Holding 3.5 °C · 92.5% RH` with `fixed by the build spec` when no setpoint exists, `Energy + handling $11.00/day` from the posted ledger lines, and `Nights this season`.
- **Bunch lot rows:** grade as `A - premium`, nights held, `vase 6 of 12 d`, holding °C/RH, one `Take out` verb and one `Store` verb when the lot is not held.
- **Store flow:** lot picker (variety, bunches, grade, nights held; bunches default to the whole lot) -> confirm block with `remaining capacity`, `temperature now`, and the grade outlook at the fixed hold -> confirm -> receipt `bunches before -> after · capacity · grade now`, with `Store another lot` / `Done`.
- **Sale gate:** keep the per-lot `Sale gate` disclosure (`florist-bench.tsx:304-313`) and add the cooler's own line `Cooler needed: build or repair it to hold or sell flowers` with a `Build cooler` / `Repair cooler` button bound by structure, not by text match.
- **Build card:** a small sheet with cost `$4,000`, 24 owner hours, 2,400-bunch capacity, 3.5 °C / 92.5% RH, expected daily energy, resale basis and `Flowers are graded and sold through it`; the confirm button names the structure.
- **Failure state:** a red `Failed` chip, `spoilage ×1.25` on the card, affected lots kept listed with their grade, and one `Repair` primary action linking the cooler asset.
- **Empty state:** `No cooler yet. Build one to hold cut flowers.` with the build button and a two-line why (grade holds longer cold; the florist sale needs it).
- **Setpoints (when the engine gains them):** bounded steppers with `°C` and `% RH` chips, safe band marked, last-good defaults, and the forecast recomputed on change.
- **AI cockpit:** a `Cold chain` group in the decision trace listing build, hold, repair and sale calls with the capacity and hold temperature at the time.

## Data and server needs

- Publish the cooler structure as a typed desk slice: `structureId`, `conditionPct`, `bunchCapacity`, `heldBunches`, `remainingBunches`, `holdingTempC`, `holdingRhPct`, `operatingCentsPerDay`, `spoilageFactor`, `failed`, `resaleValueCents`. Today the bench reconstructs temperatures from lot rows (`florist-bench.tsx:88-101`) and the infrastructure desk carries only generic structures (`protocol.ts` DeskViews).
- Add `heldBunches` / `capacityBunches` / `spoilageFactor` to the storage lot rows or the storage alerts so a lot row can show its cooler state (`observation.ts:456-491`; `observe-alerts.ts:2676-2700`).
- Add a `setFlowerCoolerSetpoints` (or equivalent) engine tool before the UI promises dials; `hold_flowers` must stop ignoring setpoints (`storage.ts:1807-1814`).
- Publish a per-night decay reason (`warm hold`, `power failure`, `RH low`) and a grade-step forecast, or keep the forecast explicitly `not published` as the bench does now (`florist-bench.tsx:442-445`).
- Project the grade-based settlement price or the haircut ladder per lot so the sale dialog can show the discount before the sale (`flower-plan.ts:96-102`).
- Fix the `COOLING_REQUIRED` message to name `hold_flowers` (`observe-alerts.ts:2674`).
- Give the florist bench a structure-bound repair/build action reference instead of a text search (`florist-bench.tsx:119-121`).
- Surface the cooler's power dependency from the power seam (`power-panel.tsx`) if a power failure is meant to warm the cooler.

## Accessibility

- Every dial and bar carries a number and unit: `3.5 °C`, `92.5% RH`, `240 / 2,400 bunches`; colour is never the only carrier.
- Grade chips read `A - premium`, `B`, `C`, `cull` in words; the ladder marks the current rung with brackets and weight, not colour alone (`florist-bench.tsx:288-302`).
- Dial values can be typed and stepped with arrow keys; the cooler dialog traps focus and returns it to the cooler card (`action-dialog.tsx:137`).
- Reduced motion keeps the forecast strip static and removes the bar fill; no information is carried by a fan animation.
- Narrow screens: the lot table collapses to stacked cards; at 360 px the card, forecast and sale dialog stack with no horizontal overflow and 44 px targets.
- Axe clean with the cooler dialog open; the `Sellable` / `Warm` / `Failed` chip is announced as text; setpoint fields are named by their visible labels.
- A keyboard-only path reaches build, store, take out, repair and sale in that order.

## Player mental model and learnability

- **Prerequisites:** the student knows cut flowers are graded and sold for a price and that heat speeds spoilage; the glossary already defines vase life, bunch, cold chain and market cap (`glossary.ts:859-882`).
- **Likely misconception:** a cooler is a freezer, so colder must be better. The card must show the safe holding band and the grade outcome at the current hold, and capacity in bunches as a hard limit.
- **First success:** store one lot and see `Grade A · 1 night held · vase 6 of 12 d` the next morning.
- **Teaching order:** build the cooler, store a lot, read the grade ladder, hit capacity once, repair a failure, sell by grade.
- **Safe practice:** a starter cooler with spare capacity so the first lot can be stored, taken out and re-stored without a cull.

## Usability risks

- **Overfilling the cooler** - prevention: the store step shows remaining capacity in bunches; recovery: the refusal lists the lots to sell or move out and keeps the lot intact (`infrastructure-assets.ts:506-548`).
- **Missing a power failure overnight** - prevention: an Inbox alert, a red status chip and the spoilage factor; recovery: the card links to the generator panel and offers `Repair`.
- **Trusting the grade forecast as a promise** - prevention: it is labelled a forecast and recomputed when condition changes; recovery: the sale dialog shows the actual stored grade and discount before the sale.
- **A missing temperature reading read as cold** - prevention: `no reading` plus the last known value and its time, never a comfortable default; the bench already says `no holding reading is published` when a cooler is recorded (`florist-bench.tsx:403-407`); recovery: the card flags the gap.
- **A lot silently dropping off the list after a failure** - prevention: failed-cooler lots stay listed with the spoilage factor and a `Repair` action; recovery: the repair receipt lists the affected lots and their new grade.
- **Repairing the dairy cooler from the flower bench** - prevention: bind the action to the flower cooler structure id; recovery: the repair sheet names the structure and its lots.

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
- [ ] A failed cooler both blocks selling and speeds spoilage, and repair restores both.
- [ ] The sale price reflects the stored grade and is shown before the sale.
- [ ] Energy cost appears in the journal and the season summary.
- [ ] No path silently discards bunches or mints a cooler for free.
- [ ] No raw tool name, JSON or lot id appears on the cooler surface; lots are chosen by variety, grade and nights held.
- [ ] Temperature, humidity, capacity and decay are bounded, unit-labelled and defaulted to the last good setpoints; a setpoint outside the safe band is explained before saving.
- [ ] The store step shows remaining capacity, current setpoints and the forecast beside the choice, and every store, repair and sale ends in a receipt.
- [ ] A cooler with no temperature reading shows `no reading` with the last known value, not a cold default; a test names that behaviour.
- [ ] At 360 px the cooler card and sale dialog have no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- The decay curve, grade discounts, bunch-capacity enforcement, energy formula and the enabling-tool gate are engine-owned (`infrastructure-assets.ts:483-548`, `648-731`, `1203-1207`); this report asks that they be surfaced honestly.
- Temperature and humidity setpoints need an engine writing tool and a persisted setpoint model before the UI can offer dials (`infrastructure-assets.ts:640-641`; `storage.ts:1807-1814`).
- Whether a cooled lot is a separate storage entity or a field on the lot is an engine data-model decision (`storage.ts:1815-1839`).
- Florist demand and market price curves belong to the sales and marketing features (`flower-enterprise.ts:847`; `protocol.ts:3106-3126`).
- Per-night grade-step and decay reasons must be published by the engine or stay explicitly `not published` (`florist-bench.tsx:442-445`).

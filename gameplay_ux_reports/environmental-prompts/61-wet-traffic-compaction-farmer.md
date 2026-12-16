# Wet-traffic compaction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/61-wet-traffic-compaction-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine already writes a persisted compaction number with a bounded wet-pass uplift and a 0.75 yield floor, and a compaction chip plus a deep-compaction alert reach the dashboard, but no surface previews the debit, shows the yield factor, or keeps a compaction history.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/61-wet-traffic-compaction-farmer.e2e.ts` · 12 expected · 2 unexpected · 0 flaky · 202 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The field card shows soil moisture, trafficability with the engine's reason, and the… | UNEXPECTED FAIL | Error: the farm has fields · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0 (artifact: ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-61-w-f7ab8-value-before-any-operation-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-025/environmental-prompts-61-w-f7ab8-value-before-any-operation-/error-context.md) |
| A heavy pass on wet soil previews the compaction debit and the yield-factor change, and… | gap holds | gap: no order preview names the compaction debit even though the uplift helper already prices weight, tyre pressure, traffic lane and WFPS (soil-grading.ts:97-123); no projection is published at decision time (C7) [assertion: Error: expect(locator).toBeVisible() failed] |
| Compaction persists across days and is visibly relieved by tillage, freeze-thaw or… | gap holds | gap: no compaction history or relief readout exists - the relief shares per tillage system, freeze-thaw and root relief are engine-only, and the alert is the only persistence story (tillage-policy.ts:24-59,130-166); an unconditional nightly x0.999 decay erodes ~30% a year (C4) [assertion: Error: expect(locator).toBeVisible() failed] |
| The same compaction value is shown everywhere it is read: field card, operation… | gap holds | gap: compactionAtHarvest is stamped on the harvest result and never read by the client, so the field card, operation preview and harvest summary cannot agree (crop-completion-harvest.ts:1583-1585); the engine itself reads one persisted value in settlement, the explain view, growth quality and the grid kernel (stage 5) [assertion: Error: expect(locator).toBeVisible() failed] |
| The yield factor is labelled an estimate until harvest and the harvest summary… | gap holds | gap: no yield factor is shown at all, so it cannot be tagged a modelled estimate or reconciled at harvest - the engine curve is max(0.75, 1 - compaction x 0.6), flat at 0.75 from compaction 0.42 (stage 5) [assertion: Error: expect(locator).toBeVisible() failed] |
| A blocked pass names the next workable window or a valid alternative | gap holds | gap: trafficability is a badge plus reason, but no next workable window is published and no lighter-implement or other-field alternative is offered (field-desk.tsx:1222-1231); a forced pass is priced in wear and fuel but not in compaction [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears in the order dialog; the field is chosen… | gap holds | gap: there is no field picker showing name, acres and crop, and fields are listed by raw id [assertion: Error: no snake_case engine identifiers outside the allowed set] |
| The pass depth is bounded, unit-labelled and defaulted; the compaction bar is never an… | gap holds | gap: no depth stepper exists with mm units, bounds and a default, and no compaction bar is rendered at all [assertion: Error: expect(locator).toBeVisible() failed] |
| The order preview shows the deal - implement weight, compaction debit, yield factor… | gap holds | gap: the order preview carries no implement weight, compaction debit or yield factor before -> after - implement_weight_kg is catalog data no client prints (equipment.ts:133-141) [assertion: Error: expect(locator).toBeVisible() failed] |
| The compaction bar and trafficability pill at 360 px have no horizontal overflow, 44 px… | gap holds | gap: no compaction bar or trafficability pill with a matched accessible name renders in the desk [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: a wet-soil pass previews a debit, the settled post differs… | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The field card shows soil moisture, trafficability with the engine's reason, and the…` fails before its gap marker: Error: the farm has fields · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0.
- **New truth** - `A test names the behaviour: a wet-soil pass previews a debit, the settled post differs…` was marked as a known gap but now passes; re-verify the surface and remove the marker.



### Notes

- The Guided Farm renders `1 field · 40 ac`, yet `get_field_status` yields 0 rows through `details['fields'] ?? []`, so `soilWaterMm`, `trafficable` and `waterFilledPoreSpace` cannot be read.
- The unexpected pass is on the `test.fail` note `gap: there is no wet-soil pass preview, settled post or compaction history to compare`: both `getByText(/compaction.*estimate|estimate.*compaction/i)` and `getByText(/compaction.*history|history.*compaction/i)` matched visible text.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A field Soil block with moisture in mm and % of capacity, water-filled pore space (WFPS) with the 0.85 line marked, trafficability with the engine's reason, compaction 0-1 with a plain word, infiltration and the yield factor.
- A wet-pass decision: the order dialog previews implement weight, compaction debit and yield factor before -> after, labelled as an estimate until the pass settles.
- Persistence: compaction carried across days and seasons until tillage, freeze-thaw or roots relieve it, never a notice that expires by morning.
- Cause and effect at harvest: the compaction factor and its 0.75 floor visible on the field, and the harvest summary attributing the shortfall.
- Relief as a real choice: tillage, freeze-thaw and rooting with documented shares, and deep ripping bound to a real work order with hours, fuel and cost.
- A taught distinction between "wet today" (trafficability) and "scarred" (compaction).
- A blocked pass that names the next workable window or a lighter implement, with the refusal journaled.
- A post-pass receipt: field, implement and weight, moisture at the time, compaction before -> after, yield factor before -> after.
- Traffic lanes as a way to halve the debit, introduced mid-game.
- Accessibility: bar plus word plus number, units, keyboard path, reduced motion, 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Moisture and trafficability with reason | partial | partial | partial | `FieldEnvironmentBoard` prints the soil-water gauge, a trafficable badge and the reason (`field-desk.tsx:1197-1326`, reason at 1295-1299); the field record hints repeat the block (`field-desk.tsx:192-198`) |
| Compaction persisted value | partial | partial | partial | A `Compaction` stress chip shows a percent (`crop-plan.ts:149-160`); the machine dossier warns when the field fact is above zero (`machine-dossier.ts:1310-1319`); the value is projected from state (`observe-views.ts:3441-3446`) |
| Plain-word compaction label and yield factor | no | no | no | Only a raw percentage is rendered (`crop-plan.ts:154-157`); `compactionYieldFactor` is never read by the client |
| WFPS with the 0.85 activation line | no | partial | partial | WFPS is published (`observe-views.ts:3231,3547`) and shown by the stand card (`field-stand-card.tsx:146,347-352`), with no 0.85 marker and never in the field Soil block |
| Wet-pass warning with debit and yield delta | no | no | no | The shared dry run exists for field work (`input-schema-fallbacks.ts:334-346`), but no preview block names compaction, weight or a factor (`action-dialog.tsx:467-473`) |
| Implement weight in the preview | no | no | no | `implement_weight_kg` is catalog data (`equipment.ts:133-141`) and no client surface prints it |
| Relief card (tillage, freeze-thaw, rooting) | partial | partial | no | A tillage-system action exists (`action-catalog.ts:354-360`) and the policy table publishes relief multipliers (`tillage-policy.ts:24-59,130-166`), but no card says what relief it buys |
| Deep rip as a work order | partial | partial | no | `start_work_order` accepts `deepDepthCm`/`shankSpacingCm` (`registry-work-orders.ts:800-855`) while the till action exposes only machine, operator, depth and passes (`action-catalog.ts:165-174`) |
| Blocked pass names the next window | no | no | no | Trafficability is a badge plus reason (`field-desk.tsx:1222-1231`); no next-fit estimate is published anywhere |
| Harvest summary attributes compaction | no | no | no | `compactionAtHarvest` is stamped on the harvest result (`crop-completion-harvest.ts:1583-1585`) and never read by the client; `FieldPerformanceCard` only lists alert-linked factors (`crop-desk.tsx:1376-1420`) |
| Compaction history across seasons | no | no | no | `fieldHistory` carries only crop, year and yield (`field-history.ts:6-12,21-45`); no compaction series is projected |
| Infiltration consequence | partial | partial | partial | Infiltration capacity is published from texture and organic matter (`observe-views.ts:3675-3682`) but never shown in the field desk and is not compaction-adjusted there |
| Post-pass receipt | no | no | no | The generic receipt prints up to four `*Cents` lines (`action-dialog.tsx:900-940`); nothing names compaction, weight or moisture at the time |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The field Soil block never shows compaction, WFPS or the yield factor together: `FieldEnvironmentBoard` stops at soil water and trafficability (`field-desk.tsx:1197-1326`) while compaction lives in a separate chip strip (`crop-plan.ts:149-160`).
- The 0.85 WFPS activation point, the 0.25 uplift cap and the 0.75 floor are engine constants (`soil-grading.ts:97-123,221-230`) the player never sees; the chip's `%` is unlabelled and has no band word.
- No order preview names the compaction debit even though the uplift helper already prices weight, tyre pressure, traffic lane and WFPS (`soil-grading.ts:97-123`) and planting persists the result (`crop-completion.ts:1168-1237`).
- `trafficLaneId` halves the uplift (`soil-grading.ts:118-122`) but the order form exposes neither a lane choice nor the halved debit.
- The till action is the only relief verb surfaced (`action-catalog.ts:354-360`); the relief shares per tillage system (`tillage-policy.ts:24-59`), the per-tick relief (`tillage-policy.ts:130-166`), freeze-thaw and root relief have no readout.
- Deep rip settings are hidden behind optional `start_work_order` arguments (`registry-work-orders.ts:800-855`); no card binds a ripping order with hours, fuel and the carryover projection.
- The harvest result's `compactionAtHarvest` (`crop-completion-harvest.ts:1583-1585`) never reaches the harvest summary or the field performance card, so the yield drag is unattributed.
- The deep-compaction alert is the only persistence story: it appears in the alerts tab as an engine sentence with `get_soil_report` as the enabling tool (`observe-alerts.ts:2792-2822`), and no history chart shows the pass that wrote the value.
- There is no word label (`firm`/`heavy`) and no band; a player reads `42%` with no scale.
- The glossary defines `Trafficable` (`glossary.ts:72-77`) but has no compaction entry, so the wet-versus-compacted distinction is never taught.
- A missing compaction value renders as an absent chip rather than "not read", which is indistinguishable from zero.

## Proposed UX

- **Field Soil block** (one compact card row group, always the same order): `Soil water 78 of 102 mm`, `WFPS 0.79 · above the 0.85 smear line? No`, a trafficability pill (`Too wet for heavy work - saturated 0-10 cm` or `Fit`), a compaction bar `0.42 · firm` with `Yield factor 0.75 (floor)` beside it, and `Infiltration 12 mm/h`. Every number has a unit; the bar is display-only.
- **Order dialog Ground conditions strip** above Review for till, plant, harvest, stone pick and haul: `Implement: row cultivator 2,400 kg`, `Wet-soil debit +0.06 compaction (estimate)`, `Yield factor 0.88 -> 0.83 (estimate)`, and a lane chip `Controlled traffic lane - debit halved` when a lane applies. The strip stays calm at level 1 and the confirm button never hides the estimate tag.
- **Blocked state**: Review stays visible and disabled with the reason on its face (`Too wet - next workable window in 2 days, estimate`), plus two enabled alternatives, `Use a lighter implement` and `Choose another field`. No dead end.
- **Relief card** in the field plan: three rows, each with the documented share and what it needs - `Tillage (no-till policy): -2% per pass, fuel cost`, `Freeze-thaw: 9 days ahead, free`, `Cover-crop roots: gradual, needs a cover season` - plus `Deep rip` opening the real work order with hours, fuel and `Carryover 0.34 -> 0.31 next year`.
- **Post-pass receipt** inside the same dialog: `Elm field · row cultivator 2.4 t · moisture 0.79 WFPS`, `Compaction 0.36 -> 0.42`, `Yield factor 0.88 -> 0.83`, with the settled values replacing the estimates and `Do another field`.
- **History sparkline** on the field record: compaction over the season with a marker per pass and per relief, each marker labelled with the cause; the alert links into the same chart.
- **Harvest summary line**: `Compaction at harvest 0.42 - up to 6% of this yield` with `Why?` expanding to the passes that raised it.
- **Empty state**: `No compaction recorded on this field. Heavy passes on wet soil are what create it.`
- **Estimate styling**: a dotted underline plus the word `estimate` on every projected value; the posted value is solid and replaces it in place, never animated to a different end number.

## Data and server needs

- A compaction series per field (day, value, cause: pass, relief, freeze-thaw, roots) for the history chart; `fieldHistory` today stores only crop, year and yield (`field-history.ts:6-12`).
- A wet-pass preview projection that runs `compactionUplift` with the chosen machine's weight, tyre pressure, lane and current WFPS and returns debit plus yield factor before/after as estimates (helpers exist at `soil-grading.ts:97-123,221-230`).
- Implement weight and tyre pressure exposed from the equipment catalog (`equipment.ts:133-141`) to the order view.
- A band/word label for compaction and a next-workable-window estimate (with band and basis) from the weather engine.
- Infiltration capacity after compaction, or an explicit statement that the published capacity is texture-only (`observe-views.ts:3675-3682`).
- The harvest compaction attribution (`compactionAtHarvest`, `crop-completion-harvest.ts:1583-1585`) on the harvest summary, with the yield-factor share.
- A relief projection per tillage system, freeze-thaw days ahead and cover-crop rooting share, plus the deep-rip carryover estimate (`soil-grading.ts:127-215`).

## Accessibility

- Keyboard path: field record -> Soil block -> order dialog -> Ground conditions -> Review -> receipt, with focus returned to the same field record.
- Compaction is bar, word and number together; wetness and trafficability each carry an icon and text, never colour alone.
- All values use tabular figures and units (mm, %, WFPS fraction, 0-1 factor, t, mm/h); the factor is always three characters or fewer with a fixed decimal count.
- Reduced motion: the bar snaps to its settled value with a 150 ms highlight; the history sparkline renders statically.
- Plain copy on first use: `WFPS - how full the soil's pores are with water; above 85% the soil smears under a machine`.
- At 360 px the Soil block stacks rows vertically with wrapped text, and the trafficability pill and Review button stay 44 px tall; axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** soil holds water, machines are heavy, and wet ground deforms.
- **Likely misconception:** "Compaction is a soil type" or "the warning clears tomorrow" - the fix is a persisted bar with its history and a separate wetness row.
- **First success:** one knowingly wet pass ticks the bar up, then a tillage relief ticks it down.
- **Teaching order:** trafficability -> wait or go -> the debit -> persistence across days -> relief -> the harvest line.
- **Safe practice:** practice mode with a low-value field where a warned pass is allowed and relief can follow.

## Usability risks

- **A wet field is read as a compacted field** - prevention: two rows with different labels and different timelines; recovery: the history shows moisture returning to normal while compaction stays.
- **The warning is dismissed as noise** - prevention: it carries the projected yield factor, not just "wet"; recovery: the harvest summary attributes the loss to the pass.
- **The yield factor is read as exact** - prevention: it is labelled a modelled estimate with a floor note, and only harvest settles it; recovery: the season line compares the projection with the actual yield.
- **Relief is assumed free or instant** - prevention: the relief card lists fuel, hours and the freeze-thaw wait; recovery: each relief is a work order with a receipt.
- **A blocked pass is a dead button** - prevention: the reason and next window sit on the disabled Review, with lighter-implement and other-field alternatives enabled; recovery: the refusal is journaled with the moisture at the time.
- **A missing read is read as dry soil** - prevention: `moisture not read` blocks the heavy-pass recommendation instead of showing 0%; recovery: the gate stays closed until a value arrives.

## Emotional experience and pacing

- **Before:** urgency - the window is closing and the crop is waiting.
- **During:** a deliberate pause weighing two honest costs instead of a block.
- **After:** the calm of a dry pass or the dull weight of a knowingly smeared field, then a plan to fix it.
- **Peak and ending:** the peak is the first relief pass dropping the bar; the ending is the harvest line showing what compaction cost. Remove guilt copy and red alarm flashes; keep it matter-of-fact.

## Juice and feedback moments

- **Compaction bar rises after a wet pass** (level 2): the bar fills to the settled value and the word flips from `firm` to `heavy`; reduced motion: final bar with a 150 ms highlight; sound: a low, short earth thud, opt-in.
- **Relief pass completes** (level 2): the bar retreats and a marker drops onto the history chart; reduced motion: static chart; sound: a soft tillage pass, opt-in.
- **Trafficability blocked** (level 1): a calm amber pill with the reason and the next window; reduced motion: static pill; sound: none.

## Open questions

- Is one compaction bar per field enough, or does a student need the zone view to believe persistence?
- How much of the WFPS math must be visible before the 0.85 line feels fair rather than arbitrary?
- Should a warned-but-allowed pass require a second acknowledgement, or does that become nagging?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field Soil block shows moisture, trafficability with reason, WFPS and the persisted compaction value with a word band and yield factor before any operation.
- [ ] A heavy pass on wet soil previews the weight, the compaction debit and the yield-factor change, and the settled value posts on the receipt.
- [ ] Compaction persists across days and is visibly relieved by tillage, freeze-thaw or rooting - never reset by a notice expiring.
- [ ] The same compaction value is shown in the Soil block, the order preview and the harvest summary.
- [ ] The yield factor is labelled an estimate until harvest, and the harvest summary attributes the loss.
- [ ] A blocked pass names the next workable window or an enabled alternative.
- [ ] No raw tool name, JSON or field id appears in the dialog; the field is picked by name, acres and crop.
- [ ] The pass depth is bounded, unit-labelled and defaulted; the compaction bar is never editable.
- [ ] The deal - weight, debit, factor before -> after - is visible above Review, and the receipt repeats the settled values.
- [ ] At 360 px the Soil block has no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: a wet-soil pass previews a debit, the settled post differs only by settlement, and the history records the pass.

## Core dependencies (out of scope)

- The compaction uplift curve, the 0.85 WFPS activation, the 0.25 cap and the 0.75 yield floor are engine calibration (`soil-grading.ts`); the UI displays them.
- Live WFPS at operation time and the zone-level infiltration modifier are engine-owned; where the engine supplies a static saturation the UI must not claim a live measurement.
- Trafficability gating and tillage policy multipliers are engine authority (`tillage-policy.ts`).
- Harvest yield settlement and the persisted deep-compaction carryover remain engine authority (`crop-completion-harvest.ts`, `soil-grading.ts`).

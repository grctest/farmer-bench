# Combines and headers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/04-combines-and-headers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the harvest order accepts a machine, operator, header and combine settings with an engine dry run, and the desk already shows header/loss rows, tank and fuel readings, field conditions, a booking board and repair with order resume, but there is no harvest dashboard tying field, tank, truck and bin together, no curated unload action, no per-setting loss/dockage preview and no wet-holding clock on the lot card.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/04-combines-and-headers.e2e.ts` · 10 expected · 4 unexpected · 0 flaky · 220 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A header mismatch is refused before dispatch with the crop scope named | gap holds | gap: the header is a generic select in the harvest form with no crop-scope filter; scope is validated only when the configure tool runs, and no pairing card names the crop before dispatch (report; V5 refuses or prices the mismatch engine-side, V6 refuses a header on a non-combine) [assertion: Error: expect(locator).toBeVisible() failed] |
| Combine settings show expected loss and dockage before harvest | gap holds | gap: headerLoss lists whatever setting keys the machine reports after the fact; there is no per-setting expected loss or dockage estimate before harvest (report; V7 proves combineLossFromSettings reduces the lot once, clamped to 25% rotor loss) [assertion: Error: expect(locator).toBeVisible() failed] |
| The dashboard shows tank, truck and bin capacity together, and a pause names the… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/grainTank/i).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-04--5e669-e-names-the-blocking-cause-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-04--5e669-e-names-the-blocking-cause-/error-context.md) |
| Moisture and wet holding are per lot and reach drying cost and buyer grade | gap holds | gap: wet hours appear only on storage lot rows and the lot passport; no single lot card ties moisture and wet holding to a drying cost and the buyer grade (report; V12 stamps the wet-holding clock at harvest and gate 8 regrades wet lots at Night) [assertion: Error: expect(locator).toBeVisible() failed] |
| Rock ingestion posts damage, downtime and repair once | gap holds | gap: a rock strike appears only as a journal alert; no receipt posts damage, downtime and repair once, and the repair quote carries parts, labour, total and days only (report; V9 posts 25,000c + 2-day downtime once, V10 fails because the rock trap cannot be engaged) [assertion: Error: expect(locator).toBeVisible() failed] |
| Lot creation and sale reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-04--9f2dc-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-04--9f2dc-concile-once-in-the-ledger-/error-context.md) |
| Combine and header are pickers, and a header outside the crop scope is disabled with… | gap holds | gap: the fleet picker lists machines, but the header picker in the harvest form is a generic field with no crop-scope filter and no disabled row carrying the crop name (report; V5/V6 prove the engine refuses the mismatch, but the picker never pre-disables it) [assertion: Error: expect(locator).toBeVisible() failed] |
| Every setting is bounded, has a preset default, and shows its expected loss and dockage… | gap holds | gap: the settings are raw bounded numbers in the form with no preset default, and headerLoss reads them only after the fact - no expected loss or dockage is labelled as an estimate before harvest (report; gate 3 clamps rotor loss to 0..25%, lodging loss to 6% and header mismatch to 18% + 5% dockage) [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest dialog shows tank and destination capacity before dispatch, and the receipt… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/grainTank/i).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-04--96e5f-uantity-moisture-and-grade-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-04--96e5f-uantity-moisture-and-grade-/error-context.md) |
| The harvest dashboard fits 360 px without horizontal overflow; axe reports no serious… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 4 (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-04--f211f-ous-or-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-04--f211f-ous-or-critical-violations-/error-context.md) |
| Moisture and wet holding are per lot on the receipt and reach the drying cost | gap holds | gap: the harvest receipt is the shared money-line ticket - it shows no per-lot moisture or wet holding and no drying cost (report; V12 stamps the wet-holding clock on the minted lot) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The dashboard shows tank, truck and bin capacity together, and a pause names the…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/grainTank/i).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `Lot creation and sale reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.
- **New truth** - `The harvest dialog shows tank and destination capacity before dispatch, and the receipt…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/grainTank/i).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `The harvest dashboard fits 360 px without horizontal overflow; axe reports no serious…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 4.



### Notes

- Axe at 360 px reports `color-contrast` and `label-content-name-mismatch`.
- `getByText(/grainTank/i)` finds no element in the `Farm office` dialog (2 tests); the snapshot lists `FuelTankL` as a term.
- `getByText('Year boundary')` is a strict-mode violation: 2 elements match - the `Year boundary` heading and the `No carryover is reported yet; it appears after the first crop-year boundary.` paragraph.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline: combine and header pairing, condition, hours, service, calibration, settings, rock trap, tank load; field lodging, stones, moisture, weather; storage capacity and truck slots.
- The limit named: 4/7 ac/h, 32/45 L/h, 350/420 bu tanks, 6.1 m headers at 8 kph, header crop scopes and T2 for the class 9.
- First effects: a wrong-header refusal, cracked-grain dockage, a rock strike with downtime, a full tank pausing the pass.
- Compounding: rotor and shatter loss at extreme settings, moisture-coupled loss, wear, fuel, repair debt, spoilage in wet holding.
- The spread: the tank fills and starves the truck; the truck is down and starves the tank; wet grain heats and drags other lots down.
- At the year boundary: settings, wear, repair debt, lot grade and wet holding survive.
- First warnings: tank nearly full, moisture rising, header mismatch, rock, calibration overdue - cause, ids, deadline, action.
- Recovery at a real cost: reconfigure, clean, unload, repair, dry, dispose - once and bounded, keeping residual quality loss.
- Cracked, wet or contaminated grain is docked or refused; the header and combine sell for less.
- Lot creation, fuel, repair, drying, sales and NAV settle exactly once.
- A pairing card with a crop-scope verdict; a settings panel with four sliders, a loss readout and presets.
- A harvest dashboard with field progress, tank fill, truck positions, bin space and a pause banner with the blocking cause.
- A grain lot card with quantity, moisture, grade, dockage, contamination, storage location and wet-holding clock.
- A storage and drying desk with bin capacity, moisture per lot, heating risk, dryer batch capacity and cost.
- Header and combine as pickers; a header outside the crop scope disabled with the crop named.
- Every setting bounded, with a preset default and expected loss and dockage labelled as estimates before harvest.
- The harvest dialog shows tank and destination capacity before dispatch; the receipt shows the lot's quantity, moisture and grade.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline pairing, tank, field, storage | partial | partial | partial | `MachineView` tank fields `protocol.ts:2982-2983`; `headerLoss` `machine-dossier.ts:1223-1251`, `equipment-desk.tsx:1340-1354`; field conditions `:1356-1389`; storage `storage-desk.tsx:540-886`; destinations `destination-board.tsx:45-157`; no rock-trap or lodging readout |
| Name the limit | partial | partial | no | Catalog `equipment.json:196-247`, `:776-836`; hp/width badges `equipment-desk.tsx:1171-1199`; tank `:941-969`; no per-job limit panel; header scope not in the picker |
| First effect (header, rock, full tank) | partial | partial | partial | Header scope checked by the configure tool `machinery-configure.ts:207`; paused orders `work-orders-desk.tsx:137-143`, `:384-445`; rock alerts in the journal |
| Compounding loss and spoilage | partial | partial | no | `headerLoss` rows only `machine-dossier.ts:1223-1251`; lot passport moisture flags `lot-quality.ts:375`; no loss per setting |
| Spread across tank, truck and bin | partial | partial | partial | Destination board `destination-board.tsx:90-131`; storage risk table `storage-desk.tsx:814-885`; no truck slots beside harvest |
| Year boundary | partial | partial | partial | Carryover `finance-desk.tsx:1332-1437`; lot grade in storage; settings persistence not shown |
| First warning | partial | partial | partial | Alerts `journal-panel.tsx:487-542`; paused reason `work-orders-desk.tsx:137-143`; no harvest card |
| Recover at a real cost | partial | partial | partial | Repair/resume `equipment-desk.tsx:1565-1598`; dry `action-catalog.ts:830-836`; dispose `:822-828`; unload is only an uncurated specialist tool |
| Face the buyer | partial | partial | partial | Grain sale wizard `grain-sale-wizard.tsx:120-166`; sale gate; lot quality |
| Reconcile once | partial | partial | partial | Settlement receipt board `settlement-desk.tsx:389-391`; dedupe line `journal-panel.tsx:204-208` |
| Header picker filtered to crop | partial | partial | partial | Header is a generic field in the harvest schema `field-work.ts:655-659`; the configure tool validates scope `machinery-configure.ts:172-215` |
| Settings bounded with presets and loss estimates | partial | partial | no | Schema bounds `field-work.ts:663-703`; no presets or per-setting loss in the UI; `headerLoss` reads settings after the fact |
| Harvest dialog shows tank and destination capacity; receipt shows lot | partial | partial | partial | Engine dry run `action-dialog.tsx:457-511`; destination board lives in Settlement, not the harvest dialog |
| One dashboard with tank, truck, bin and pause cause | partial | partial | partial | Machine tank `equipment-desk.tsx:941-969`; pause reason `work-orders-desk.tsx:137-143`; no combined harvest view |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No harvest dashboard: the field's acres left, moisture and stones, the tank level, truck positions and bin free space never appear together; the destination board is in the Settlement desk (`destination-board.tsx:45-157`) and the paused order is in the Work Orders desk (`work-orders-desk.tsx:137-143`).
- `unload_grain` is a real engine tool with capacity and once-only checks (`machinery-logistics.ts:645-740`), but it is not curated in `action-catalog.ts`; at best it appears as an uncurated specialist tool with no prefilled combine, bin or free-capacity context.
- The header is a generic select in the harvest form (`field-work.ts:655-659`); there is no crop-scope filter, so a wrong header is caught only by the engine preview or configure tool.
- Combine settings are five raw bounded numbers (`field-work.ts:663-703`); the form has no preset, no per-setting loss or dockage estimate and no stop-time warning for a mid-pass change.
- `headerLoss` lists whatever setting keys the machine reports (`machine-dossier.ts:1223-1251`), but it is a post-hoc readout, not a pre-harvest estimate with a source label.
- The grain lot card does not carry the wet-holding clock: the storage risk table shows wet hours (`storage-desk.tsx:876-878`) and the lot passport flags moisture (`lot-quality.ts:375`), but the single lot card the prompt asks for does not exist.
- Truck slots and truck position are absent from the harvest decision; the player can start a pass without knowing whether a truck will be free before the tank fills.
- Rock-trap state and lodging are not displayed though they change the pass and the breakdown.
- There is no pause banner next to harvest naming the blocking cause and the next action; the player must go to another desk to find it.
- Drying is a generic `manage_storage` action (`action-catalog.ts:830-836`) with no batch capacity, moisture target advice or cost preview on the harvest side.

## Proposed UX

- **Harvest dashboard** on the field and Equipment desk: three columns - **Field** (acres left, crop moisture, lodging and stones, weather), **Tank** (gauge against 350/420 bu, an Unload button), **Logistics** (truck slots with position, bin free capacity, drying queue). A pause banner sits above with the blocking cause and one next action.
- **Pairing card:** combine and header with a crop-scope verdict and a plain reason when mismatched; the header picker disables the wrong scope with the crop named.
- **Settings panel:** concave, fan, rotor, sieve and speed, each bounded with a preset default ("balanced", "aggressive", "gentle") and expected loss and dockage as labelled estimates. A mid-pass change shows the stop time or is disabled with its reason.
- **Curated unload action** built from `unload_grain`: combine and bin prefilled, the bin's free capacity and the tank's held bushels shown before confirm.
- **Grain lot card:** quantity, moisture, grade, cracked-kernel dockage, contamination chips, storage location and a wet-holding clock with heating risk.
- **Drying card:** bin capacity, moisture per lot, heating risk, dryer batch capacity, cost and aeration.
- **Primary flow:** notice the harvest card -> choose header, settings and the next action -> confirm with acres, expected loss and dockage, fuel, tank fill and destination capacity -> see the lot, tank drop, truck move and journal line -> adjust before the tank fills or the grain heats.
- **Progressive disclosure:** the pairing verdict first; settings collapsed to a preset with one expanded slider; lot detail and dockage on demand. Never open four panels of settings at once.
- **Manual:** combine, header, truck and settings pickers in a dense form. **AI cockpit:** the harvest call, tank and lot deltas, and any rejected header or unload with its code.

## Data and server needs

- `MachineView` already publishes `grainTankBu` and `grainTankCapacityBu` (`protocol.ts:2982-2983`) plus fuel, attachment and header ids; the dashboard should read them directly.
- `unload_grain` needs `machineId`, `structureId` (or `binId`) and optional `bushels`, and returns `GRAIN_TANK_EMPTY` or `TANK_CAPACITY` with the numbers (`machinery-logistics.ts:648-740`); curate it and prefill from the paused harvest.
- Header crop scope comes from the catalog rows (`equipment.json:776-836`) and the engine's `headerCoversCrop` check (`machinery-configure.ts:172-215`).
- Per-setting loss and dockage must come from the engine harvest model; if it cannot publish them, the panel says "preview not available" rather than estimating.
- Storage lots already carry moisture, grade, wet-holding hours and limits, and heating risk (`storage-desk.tsx:294-320`, `:814-885`); the lot card should reuse them.
- Truck slots and destination capacity come from `destinationBoard` (`haul-plan.ts` via `destination-board.tsx:58`) and the storage structures.
- Lot creation, fuel, repair, drying and sales settle once; the receipt shows the settled lot and the journal keeps the dedupe line (`journal-panel.tsx:204-208`).

## Accessibility

- Keyboard path: dashboard -> field -> settings -> harvest -> unload; focus returns to the dashboard.
- Loss, moisture, dockage and heating are icon plus text with numeric readouts; no colour-only grade.
- Bushels, moisture in %, loss in %, speed in kph or mph with a toggle; tabular figures throughout.
- Reduced motion: the tank gauge snaps to its value; no shaking on a rock strike; the lot card appears at final numbers.
- Plain-language tooltips for concave, sieve, dockage, wet holding and mycotoxin via `glossary.ts`.
- At 360 px the dashboard stacks field, tank, truck and bin as four labelled rows, and the settings sliders keep a number input; no horizontal scroll.
- Harvest and Unload are at least 44 px; axe should report no serious or critical violations on the harvest dashboard and settings panel.

## Player mental model and learnability

- **Prerequisites:** a combine cuts and threshes; a header must match the crop; grain quality depends on moisture and handling; the tank must be emptied.
- **Likely misconception:** "harvest is just driving the combine." The dashboard must show the three-way race - field, tank, truck - so the player sees that a truck delay stops the combine as surely as a breakdown.
- **First success:** harvesting a field with low loss, unloading in time and seeing a clean lot in the bin.
- **Teaching order:** pairing -> settings and loss -> unload -> moisture and drying -> rocks and repair -> shared capacity -> lot contamination.
- **Safe practice:** practice mode; settings show expected loss before dispatch; unload and dry are reversible before sale.

## Usability risks

- **A student harvests with a mismatched header** - prevention: the pairing card refuses before dispatch with the crop scope shown; recovery: reconfigure and resume.
- **The tank overflows because the truck was late** - prevention: the dashboard shows tank fill and truck position together; recovery: pause with the blocking cause and the unload action.
- **Wet grain is blended into a dry lot** - prevention: the lot card separates moisture per lot and the unload destination shows the receiving lot's moisture; recovery: dry the wet lot and keep the lots separate.
- **Loss and dockage numbers are trusted without a source** - prevention: each readout is labelled estimate or settled lot value; recovery: the lot card and journal show the settled dockage.
- **A setting is changed mid-pass without a shown cost** - prevention: the panel shows the stop time or disables the change with its reason while harvesting; recovery: the loss readout shows the effect afterwards.
- **A full bin is discovered when the truck arrives** - prevention: the destination picker shows free capacity beside each bin and truck; recovery: the pause names the full bin and offers another.

## Emotional experience and pacing

- **Before:** the anticipation and pressure of a short window.
- **During:** focused flow, then the sharp interruption of a rock or a full tank.
- **After:** satisfaction from a clean lot, or the honest calculation of a wet one.
- **Peak and ending:** the peak is a full, clean harvest with every truck moving; the ending is the year's grain lots and their grades. Remove panic: a pause is explained, never a silent stall.

## Juice and feedback moments

- **Field harvested** (level 3): the field strip clears and the lot card lands with quantity and grade counting up to the settled values; reduced motion: final card; sound: a rich engine fade, opt-in.
- **Rock strike** (level 2): the combine tile holds a down badge and the repair chip appears; reduced motion: static badge; sound: one hard knock, opt-in.
- **Truck unload** (level 2): grain flows from tank to truck and the tank gauge drains; reduced motion: final gauge; sound: a soft pour, opt-in.
- **Lot sale** (level 3): grade, dockage and net settle on one ticket; reduced motion: final ticket; sound: a quiet stamp.

## Open questions

- Should combine settings be free to change at any time, or cost a brief stop?
- How much of the truck/bin logistics should be automated for beginners?
- Is wet holding best taught through a dryer or through a refused sale first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A header mismatch is refused before dispatch with the crop scope named.
- [ ] Combine settings show expected loss and dockage before harvest.
- [ ] The dashboard shows tank, truck and bin capacity together, and a pause names the blocking cause.
- [ ] Moisture and wet holding are per lot and reach drying cost and buyer grade.
- [ ] Rock ingestion posts damage, downtime and repair once.
- [ ] Lot creation and sale reconcile once in the ledger.
- [ ] Combine and header are pickers, and a header outside the crop scope is disabled with the crop named.
- [ ] Every setting is bounded, has a preset default, and shows its expected loss and dockage as labelled estimates before harvest.
- [ ] The harvest dialog shows tank and destination capacity before dispatch, and the receipt shows the lot's quantity, moisture and grade.
- [ ] The harvest dashboard fits 360 px without horizontal overflow; axe reports no serious or critical violations.

## Core dependencies (out of scope)

- Loss, dockage, moisture, heating and mycotoxin are engine harvest and drying models; the UI displays them.
- Header compatibility, grain grades and settled lot prices are engine/catalog truth.
- Truck scheduling and bin capacity are engine state; the UI can only show what is projected.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

# Dairy cow and milk - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/03-dairy-cow-and-milk.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk already gives each herd a tank gauge with engine marks, a dump-share readout, a milk sale gate, parlour session counts and a withdrawal line, but the permanent cost of a missed milking, SCC bands and grade discounts, the dry-off card, a deliberate dump, and commingled-tank spread are missing.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/animals/03-dairy-cow-and-milk.e2e.ts` · 14 expected · 1 unexpected · 0 flaky · 265 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The milking card shows the permanent yield loss from a missed session, and a double… | gap holds | gap: Gate 3 (Pass) caps missedMilkings at 3 and cuts yield 15% per session, but the parlour row only shows done/due and missed - the permanent loss from missedMilkingFactor and the "a double session cannot repay it" rule never reach the player [assertion: Error: expect(locator).toBeVisible() failed] |
| Tank temperature comes from the engine's head-weighted reading and a caller-supplied… | gap holds | gap: Gate 6 (Pass with minor gaps) - with no tank bound the head-weighted temperature is not shown at all; the cooler capacity the observation carries is never displayed either [assertion: Error: expect(locator).toBeVisible() failed] |
| A mastitis case raises SCC, starts a withdrawal and discounts the commingled load | gap holds | gap: Gate 4 (Partially functional) - SCC is a bare number with no band, no mastitis threshold and no link to the mastitis count; L-01 lets SCC decay for free and L-04 overwrites per-cow SCC at collection; the grade and its discount factors are not published on the desk [assertion: Error: expect(locator).toBeVisible() failed] |
| The dump notice appears before the full-dump threshold and names the enabling action | gap holds | gap: there is no dump notice and no dump verb - tankDumpNotice and milkSpoilageShare exist in the engine but the catalog offers no deliberate dump, so the loss cannot be acted on [assertion: Error: expect(locator).toBeVisible() failed] |
| A held or warm load is refused or discounted at every milk outlet | gap holds | gap: Gate 8 (Pass with one low-severity gap) keeps the outlet truth engine-side - no milk sale gate or outlet list is rendered without a milking herd, the hold is disclosed only as remaining ticks (M-01: 14 ticks, not 56) and the temperature discount factors never reach the player [assertion: Error: expect(locator).toBeVisible() failed] |
| Dry-off and rebreeding read persisted clocks and cannot be skipped for free | gap holds | gap: Gate 5 (Pass) persists the dry-off and lactation clocks, but the desk has no clock, no days-in-milk row and no rebreeding window, so neither cost can be read before it is skipped [assertion: Error: expect(locator).toBeVisible() failed] |
| A replacement cow inherits no phantom premium from the culled cow | gap holds | gap: Gate 8 keeps replacement pricing state-derived, but there is no cull/replace surface, so no premium attribution is shown or cleared [assertion: Error: expect(locator).toBeVisible() failed] |
| The treatment dialog shows the product, the withdrawal days and the milk to be… | gap holds | gap: Gate 7 (Pass) guards the treatment once per phase, but the dialog is a generic tool form - no product picker, no withdrawal days and no milk to be discarded before confirm [assertion: Error: expect(locator).toBeVisible() failed] |
| The milk ticket receipt shows litres, grade, discount and cash, and a refusal keeps the… | gap holds | gap: Gate 9 (Pass with one open shared defect) posts milk lots once, but no milk ticket or receipt is reachable in the desk, so litres, grade, discount and cash never appear together, and a refusal cannot keep the temperature and release action [assertion: Error: expect(locator).toBeVisible() failed] |
| Tank temperature is a read-only engine value with its unit and band; no control lets… | gap holds | gap: the engine value itself is not shown with its unit and band when no tank is bound, so only the absence of a control can be verified; the tank gauge is a single reading with no trend [assertion: Error: expect(locator).toBeVisible() failed] |
| The dairy page at 360 px has no horizontal overflow and 44 px action targets | UNEXPECTED FAIL | Error: the 6-head dairy purchase should succeed: TOOL_FAILED · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false (artifact: ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-03-da-37323-w-and-44-px-action-targets-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-002/consequences-animals-03-da-37323-w-and-44-px-action-targets-/error-context.md) |
| Axe reports no serious/critical violations with the treatment and dump dialogs open | gap holds | gap: there is no dump dialog to open; no dump verb exists [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The dairy page at 360 px has no horizontal overflow and 44 px action targets` fails before its gap marker: Error: the 6-head dairy purchase should succeed: TOOL_FAILED · expect(received).toBe(expected) // Object.is equality · Expected: true · Received: false.



### Notes

- The 360 px test's 6-head dairy purchase returns `TOOL_FAILED`. A beef purchase of the same shape reproduces `INVARIANT_VIOLATION: farm state embeds 6 catalog object reference(s)`, so this is probably the same core refusal - not verified for dairy.
<!-- test-run-evidence:end -->

## What the prompt asks for

- See the baseline: head, lactation day, daily milk kg, SCC and grade, tank temperature and cooler capacity, component tests, dry-off and rebreeding clocks, care stamps, milk hold and withdrawal.
- Name the trigger: a skipped milking session, a skipped udder check or SCC test, a failed cooler, milk held too long, a dirty tank, an overrun dry-off, or a diseased cow commingled into the tank.
- Feel the first effect: the milking factor, yield, SCC and grade, tank temperature, hold stamp and treatment record change visibly.
- Watch it compound: each missed session permanently removes yield, mastitis lifts SCC, the component discount deepens, the tank heat-leaks, the spoilage share grows toward a full dump, dry-off overrun costs condition.
- See it spread: one high-SCC or HPAI cow contaminates the common tank and the rest of the herd; a failed cooler spoils every commingled lot; the cull and calf outlets carry the same health truth.
- Find it again after the year boundary: SCC, mastitis and treatment records, withdrawal, milk hold, tank and dump stamps, lactation and dry-off state, dumped-lot history and cull records.
- Act on the first warning: a tank card that names the cause, severity, affected ids, deadline and the enabling action before the tank dumps.
- Recover at a real cost: restore the cadence, treat the udder with withdrawal, run the diagnostic, service the cooler, clean the tank, dump the load, enforce dry-off, cull and replace - charged once and bounded.
- Face the buyer: warm, high-SCC, positive-screen or held milk is refused or discounted, and a diseased cow's milk never pays premium at any outlet.
- Reconcile: milk lot quantity, dumped share, cash, receivables, veterinary liability, replacement purchase and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header: lactation day, milk units, SCC, tank, withdrawal | partial | partial | no | `HerdMilkRoom` `dairy-desk.tsx:88-302`; `SpeciesHeader` dairy facts `herd-plan.ts:1853-1877`; `MilkingPanel` `animals-desk.tsx:1032-1154` |
| Milking card: sessions due, last session, permanent penalty | partial | partial | no | Parlour row `animals-desk.tsx:1101-1124`; `missedMilkingFactor` `dairy-operations.ts:171-177`; crew view `observe.ts:2709-2721`, `observe-views.ts:5361-5398` |
| Bulk tank: temperature, cooler capacity, spoilage share, dump threshold, holds | partial | partial | no | `TankThermometer` `animals-desk.tsx:978-1030`; marks `dairy-plan.ts:49-83`; `bulkTankObservation` `dairy-operations.ts:515-530`; `tankDumpShare` `dairy-operations.ts:642`; `milkHold` `observe.ts:1620-1628` |
| Component card: fat, protein, SCC band, grade, discounts | partial | partial | no | Fat and protein rows `dairy-desk.tsx:225-246`; `milkGrade` `dairy-operations.ts:757-785`; `milkAndBlock` `dairy-operations.ts:786-847`; grade not shown in the desk |
| Health board: mastitis, treatment log, withdrawal, HPAI hold | partial | partial | no | Mastitis count `animals-desk.tsx:1118-1121`; `mastitisSccUplift` `dairy-operations.ts:994-1007`; treatment clock `herd-plan.ts:407-455`; hold row `dairy-desk.tsx:247-254` |
| Dry-off and rebreeding card | partial | partial | no | Calving due row `dairy-desk.tsx:195-204`; `dairy-dry-off` verb exists `action-catalog.ts:1001-1009`; no dry-off clock or card |
| Milk sale gate | yes | partial | partial | `milkSaleGate` `dairy-plan.ts:398-460`; `SaleGateBanner` `sale-gate-banner.tsx:35-99`; `milkOutletBlock` `dairy-operations.ts:911-993` |
| Commingled-tank spread | partial | no | no | Tank is farm-wide with no per-herd attribution note `animals-desk.tsx:1136-1139`; `headWeightedTankTempC` `dairy-operations.ts:495-514` |
| Deliberate dump with its loss | no | partial | no | `tankDumpNotice` `dairy-operations.ts:689-721`; `milkSpoilageShare` `dairy-operations.ts:722-743`; no dump verb in `action-catalog.ts:540-590` |
| Year-boundary carry-over | no | no | no | Current-session records only `animals-desk.tsx:2022-2028` |
| Receipt and reconciliation | partial | partial | no | Milk ticket referenced in the prompt; preview/receipt stages `action-dialog.tsx:86`, `action-dialog.tsx:427-443` |

## Gaps

- No milking verb and no permanent-loss readout in the desk. The parlour row says `done/due · missed` (`animals-desk.tsx:1101-1107`), but `missedMilkingFactor` (`dairy-operations.ts:171-177`) and the "a double session cannot repay it" rule never reach the player.
- SCC is a bare number in a definition list (`dairy-desk.tsx:209-214`) with no band, no mastitis threshold and no link to the mastitis count beside it; `mastitisSccUplift` (`dairy-operations.ts:994-1007`) is computed but not displayed.
- Milk grade and the discount factors are missing: `milkGrade` (`dairy-operations.ts:757-785`) and `milkAndBlock` (`dairy-operations.ts:786-847`) exist, yet the desk explicitly says the grade and component price are settled at the outlet and not published (`dairy-desk.tsx:1148-1151`).
- The cooler capacity the observation carries (`coolerCapacityCPerTick`, `observe.ts:1444`) is never shown, so "the cooler is too small for this heat" cannot be diagnosed before the tank warms.
- There is no way to dump a load deliberately: the catalog has bind, emergency cool, service and treat (`action-catalog.ts:540-590`) but no dump, even though `tankDumpNotice` (`dairy-operations.ts:689-721`) and the disposal outlet (`dairy-operations.ts:848-860`) exist.
- Dry-off is a catalog verb (`action-catalog.ts:1001-1009`) with a milk-forgone/feed-saved preview promised in its description, but the Dairy desk has no dry-off clock, no days-in-milk row and no rebreeding window.
- One high-SCC cow's effect on the commingled tank is invisible; the desk only notes that per-herd attribution is unavailable (`animals-desk.tsx:1136-1139`).
- The tank gauge is a single reading with no trend (`animals-desk.tsx:978-1030`), so a warming curve is visible only as a number that changed since the last turn.
- Dumped-lot history and year-boundary records are absent; the History tab only lists current linked records (`animals-desk.tsx:2022-2028`).

## Proposed UX

- **Entry:** Dairy desk -> the milk-room summary -> one herd card -> tank. The summary chips (dumping, cooler down, withdrawal) already exist (`dairy-desk.tsx:313-347`); each chip should jump to its herd.
- **Tank hero:** one big head-weighted temperature, the safe band in words, the dump threshold, the cooler state and capacity, and the active hold - with the gauge's marks kept as ticks (`animals-desk.tsx:998-1027`).
- **Milking card:** sessions due today, the last session, and the permanent yield loss already taken, in percent and units, with a "Milk now" button.
- **Component card:** fat and protein with their test date, SCC as a banded scale with the mastitis threshold, the grade estimate, and each discount factor with its cause.
- **Health board:** mastitis cases, the treatment log, the withdrawal countdown, and a treatment preview that states withdrawal days and litres to be discarded.
- **Dry-off card:** days in milk, the dry date, the next breeding window, and a dry-off preview comparing milk forgone with feed saved.
- **Dump flow:** a confirm dialog showing litres x price lost now against the refused-load discount later, ending on a receipt that keeps the dumped lot's history.
- **Sale gate:** keep the ordered gate (`dairy-plan.ts:398-460`); turn the remedy strings into buttons and keep a refused load's temperature and release action on screen.
- **Receipt:** the milk ticket shows litres, grade, discount and cash; the dump receipt shows litres and dollars lost.

## Data and server needs

- Publish per-session milk yield and the cumulative missed-session loss from `missedMilkingFactor` and `dailyMilkKg` (`dairy-operations.ts:156-177`) to the parlour projection.
- Add SCC band, mastitis threshold, grade estimate and discount factors from `milkGrade`/`milkAndBlock` (`dairy-operations.ts:757-847`) to the dairy desk view.
- Include cooler capacity and spoilage share from the herd observation and `milkSpoilageShare` (`dairy-operations.ts:722-743`) beside the tank temperature.
- Add a dump-load route with the loss preview, reusing `tankDumpNotice` (`dairy-operations.ts:689-721`).
- Publish the dry-off clock and rebreeding window on the herd row, not only as a tool input.
- Keep the autonomy label on the desk; `farm-summary.tsx:305` already renders `Guided Farm · <autonomy>`.

## Accessibility

- The tank gauge already exposes its marks in the accessible name (`animals-desk.tsx:1005-1021`); keep the numeric value and band words as text, never colour only.
- Numbers carry kg, L, °C, days and dollars with `tabular-nums` (`dairy-desk.tsx:178-255`).
- The bulk-tank temperature is read-only; no control may let the player type it (`action-catalog.ts:552-570`).
- Action buttons are `size="sm"` at 28 px (`button.tsx:25`), below the 44 px target for milk, dump and cooler service.
- At 360 px the tank card and the sale gate must stack without horizontal scroll; the current two-column definition list (`dairy-desk.tsx:178`) needs a one-column fallback.
- Reduced motion: the tank gauge settles instantly; no flashing on a mastitis or dump event; sound is opt-in for the cooling hum.

## Player mental model and learnability

- **Prerequisites:** cows must be milked on schedule, a tank must stay cold, and treated milk has a withdrawal.
- **Likely misconception:** "a missed milking can be made up later." The milking card must show the loss already taken, because a double session does not restore it.
- **First success:** one full day of on-time milking with the tank holding in the safe band.
- **Teaching order:** milking cadence -> tank temperature -> SCC and mastitis -> treatment and withdrawal -> milk hold -> dry-off -> cull and replace.
- **Safe practice:** practice mode; a treatment is previewed with its withdrawal; a dump is previewed with its loss.

## Usability risks

- **Warm milk is sold before it dumps** - prevention: the tank card shows the temperature trend and the dump threshold, and the sell action is blocked at the gate; recovery: dump, service the cooler, then retry.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and the days remaining; recovery: link to the health board countdown.
- **A missed milking is assumed recoverable** - prevention: the milking card shows the permanent loss; recovery: restore the cadence, but the loss stays on the record.
- **Trust risk: SCC and grade are estimates until the buyer settles** - prevention: label the collection-time reading separately from the settlement; recovery: the milk ticket shows the final grade and discount.
- **A dump is one tap away from an accidental loss** - prevention: the dump dialog shows the litres and their value and needs an explicit confirm; recovery: the receipt records the dumped lot and the history keeps it.
- **A not-yet-milked day reads as zero yield** - prevention: the card distinguishes "not milked yet" from a settled 0 kg; recovery: the milk action clears it and the yield posts on the receipt.

## Emotional experience and pacing

- **Before:** the rhythm of animals that depend on you twice a day.
- **During:** tension when the tank climbs; tenderness when a cow comes back.
- **After:** quiet pride in a clean load, or grief at a cull.
- **Peak and ending:** the dump notice is the peak - dread with a deadline - and the settlement ticket is the ending. Remove panic, keep urgency.

## Juice and feedback moments

- **Clean milking** (level 1): the milk level rises and the tank temperature holds; reduced motion: static fill; sound: none.
- **Tank cooling** (level 2): the temperature needle settles into the safe band; reduced motion: final number; sound: soft hum, opt-in.
- **Load settles** (level 3): grade, litres and discount land on one ticket; reduced motion: final ticket; sound: quiet chime, opt-in.
- **Dump** (level 2): the tank empties with a sober notice, never a celebration; reduced motion: static notice; sound: one low note.

## Open questions

- Should the player see per-cow SCC or only the tank reading?
- How harsh should a missed milking be for a student's first week?
- Should HPAI milk holds appear in the standard ruleset or only in `realism_v1`?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The milking card shows the permanent yield loss from a missed session, and a double session does not restore it.
- [ ] Tank temperature comes from the engine's head-weighted reading and a caller-supplied reading cannot clear it.
- [ ] A mastitis case raises SCC, starts a withdrawal and discounts the commingled load.
- [ ] The dump notice appears before the full-dump threshold and names the enabling action.
- [ ] A held or warm load is refused or discounted at every milk outlet.
- [ ] Dry-off and rebreeding read persisted clocks and cannot be skipped for free.
- [ ] A replacement cow inherits no phantom premium from the culled cow.
- [ ] The treatment dialog shows the product, the withdrawal days and the milk to be discarded before confirm.
- [ ] The milk ticket receipt shows litres, grade, discount and cash, and a refusal keeps the temperature and the release action on screen.
- [ ] Tank temperature is a read-only engine value with its unit and band; no control lets the player type it.
- [ ] The dairy page at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the treatment and dump dialogs open.

## Core dependencies (out of scope)

- Milk yield, SCC uplift, spoilage and tank temperature are engine calibration; the UI displays them.
- Milk grade, settlement multipliers and hold rules are engine/catalog truth.
- Settlement, dump share and NAV are engine settlement; the UI reconciles but never recomputes.

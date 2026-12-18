# Dairy cow and milk - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/03-dairy-cow-and-milk.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk gives each herd a tank gauge with the engine's target, safe-max and full-dump marks, a dump-share readout, an ordered milk sale gate with cold-chain rows, cooler state, parlour counts, SCC, mastitis cases, milk hold and withdrawal text, and the herd page repeats the tank on its Milking tab. The biggest missing piece is still the consequence chain: a missed milking's yield cut, the SCC band that turns mastitis into a tank-grade discount, and any deliberate dump or dry-off decision are engine-side, so the player sees numbers change without seeing why or what to do. The tank-hold row no longer prints an unpublished countdown as a number, which is the one concrete trust fix visible this pass.

## Since the last report

- **Fixed** - tank temperature is read-only with its unit, a band label, the engine marks and the dump threshold (`dairy-desk.tsx:155-177`; `tankMarkText`/`dumpThresholdText` `dairy-plan.ts:47-80`), and no dairy action field lets a player set it (`action-catalog.ts:544-594`).
- **Remains** - the milking card shows done/due/missed (`animals-desk.tsx:1202-1208`) but never the per-missed-session factor or the yield already lost (`missedMilkingFactor` `dairy-operations.ts:168`), even though the herd-status tool now publishes `missedMilkings` and `milkingsPerDay` (`foundation.ts:707-708`). The engine still recomputes misses per day (`livestock-tick.ts:1048-1071`), so "permanent" needs a product decision, not just a UI line.
- **Remains** - SCC is a bare number with no band, mastitis threshold or discount link (`dairy-desk.tsx:210-215`), though the thresholds live in one place (`MILK_SCC_THRESHOLDS` `dairy-operations.ts:1141-1145`), the discount is priced (`milkSccDiscountFactor` `dairy-operations.ts:1148-1155`) and the mastitis uplift is computed (`dairy-operations.ts:985`).
- **Remains** - milk grade and its discount factors are absent; both desks say the grade is settled at the outlet (`dairy-desk.tsx:260-265`, `animals-desk.tsx:1249-1252`), while `milkGrade` and `milkAndBlock` already price it (`dairy-operations.ts:750-900`).
- **Remains** - cooler capacity is published (`observe.ts:1436`; `observe-views.ts:4255`) but `DairyHerdRow` never maps it (`dairy-plan.ts:113-159`), so "the cooler is too small for this heat" cannot be seen before the tank warms.
- **Remains** - there is no deliberate dump verb (`action-catalog.ts:544-594`); the engine dumps automatically at the outlet (`registry-livestock.ts:1605-1717`) and `tankDumpNotice` (`dairy-operations.ts:693-712`) has no UI.
- **Remains** - dry-off is a Guided verb (`action-catalog.ts:1005-1013`) whose receipt carries milk forgone and feed saved (`registry-livestock-husbandry.ts:188-195`), but the Dairy desk still has no days-in-milk benchmark, dry-off clock or rebreeding window (`dairy-desk.tsx:179-258`). The engine window is now internally aligned at 305 days / 60-day dry period (`dairy-operations.ts:1103-1119`, `calibrated-livestock.ts:447-456`), which makes the missing clock cheaper to add, not visible.
- **Remains** - the tank is one gauge with no trend (`dairy-desk.tsx:155-177`) and the herd page still notes that the tank is farm-wide with no per-herd attribution (`animals-desk.tsx:1237-1240`).
- **Newly found** - the sale gate resolves a remedy by tool name only (`sale-gate-banner.tsx:59-65`). The milk-hold remedy is `get_dairy_status` (`dairy-plan.ts:455`), but the catalogue action's tool name is `manage_dairy` (`action-catalog.ts:586-593`), so the hold can never show its button; conversely the cold-chain remedy `manage_dairy` (`dairy-plan.ts:467`) can open whichever `manage_dairy` action sorts first (`dairyActions` `dairy-desk.tsx:42-56`) - likely "Bind a bulk tank" - instead of "Service the bulk-tank cooler".
- **Newly found** - `coolerCapacityCPerTick` is part of the regex that decides a row is dairy-capable (`dairy-plan.ts:174`) while the value itself is not carried on `DairyHerdRow` (`dairy-plan.ts:113-159`): the client uses a field it never shows.

## What the prompt asks for

- See the baseline: head, lactation day, daily milk kg, SCC and grade, tank temperature and cooler capacity, component tests, dry-off and rebreeding clocks, care stamps, milk hold and withdrawal.
- Name the trigger: a skipped milking session, a skipped udder check or SCC test, a failed cooler, milk held too long, a dirty tank, an overrun dry-off, or a diseased cow commingled into the tank.
- Feel the first effect: the milking factor, yield, SCC and grade, tank temperature, hold stamp and treatment record change visibly.
- Watch it compound: each missed session removes yield, mastitis lifts SCC, the component discount deepens, the tank heat-leaks, the spoilage share grows toward a full dump, dry-off overrun costs condition.
- See it spread: one high-SCC or HPAI cow contaminates the common tank and the rest of the herd's milk; a failed cooler spoils every commingled lot; cull and calf outlets carry the same health truth.
- Find it after the year boundary: SCC, mastitis and treatment records, withdrawal, milk hold, tank and dump stamps, lactation and dry-off state, dumped-lot history and cull records.
- Act on the first warning: a tank card naming cause, severity, affected ids, deadline and enabling action before the tank dumps.
- Recover at a real cost: restore cadence, treat the udder with withdrawal, run the diagnostic, service the cooler, clean the tank, dump the load, enforce dry-off, cull and replace - charged once and bounded.
- Face the buyer: warm, high-SCC, positive-screen or held milk is refused or discounted, and a diseased cow's milk never pays premium at any outlet.
- Reconcile: milk lot quantity, dumped share, cash, receivables, veterinary liability, replacement purchase and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd header: lactation day, milk units, SCC, tank, withdrawal | partial | partial | no | `HerdMilkRoom` `dairy-desk.tsx:89-305`; header facts `herd-plan.ts:1854-1881`; `MilkingPanel` `animals-desk.tsx:1133-1255` |
| Milking card: sessions due, last session, permanent penalty | partial | partial | no | Parlour rows `animals-desk.tsx:1202-1223`; `missedMilkingFactor` `dairy-operations.ts:168`; crew view `observe-views.ts:5347-5379` |
| Bulk tank: temperature, cooler capacity, spoilage share, dump threshold, holds | partial | partial | no | Gauge and marks `dairy-desk.tsx:155-177`; `tankMarkText` `dairy-plan.ts:47-63`; `dumpThresholdText` `dairy-plan.ts:69-80`; `milkSpoilageShare` `dairy-operations.ts:715-731`; capacity published but unmapped `observe.ts:1436` |
| Component card: fat, protein, SCC band, grade, discounts | partial | partial | no | Fat/protein rows `dairy-desk.tsx:226-237`; SCC `dairy-desk.tsx:210-215`; `milkGrade` `dairy-operations.ts:750-773`; grade not shown |
| Health board: mastitis, treatment log, withdrawal, HPAI hold | partial | partial | no | Mastitis count `dairy-desk.tsx:216-221`; `mastitisSccUplift` `dairy-operations.ts:985`; hold `dairy-desk.tsx:248-257`; withdrawal `dairy-desk.tsx:65-82` |
| Dry-off and rebreeding card | partial | partial | no | Calving due `dairy-desk.tsx:196-205`; dry-off verb `action-catalog.ts:1005-1013`; economics `dairy-operations.ts:1489-1512`; no clock |
| Milk sale gate | yes | partial | partial | `milkSaleGate` `dairy-plan.ts:402-520`; `SaleGateBanner` `sale-gate-banner.tsx:48-141`; engine outlet block `dairy-operations.ts:901-981` |
| Commingled-tank spread | partial | no | no | Farm-wide tank note `animals-desk.tsx:1237-1240`; head-weighted temperature `dairy-operations.ts:488` |
| Deliberate dump with its loss | no | partial | no | `tankDumpNotice` `dairy-operations.ts:693-712`; `milkSpoilageShare` `dairy-operations.ts:715-731`; no dump verb `action-catalog.ts:544-594` |
| Year-boundary carry-over visible | no | no | no | History is current linked records only `animals-desk.tsx:2130-2136` |
| Receipt and reconciliation | partial | partial | no | `ToolReceipt` `action-dialog.tsx:1082-1094`; "Do another" `action-dialog.tsx:1128-1130`; settlement ticket `action-dialog.tsx:1136-1160` |

## Gaps

- No milking action on the herd page: `MilkingPanel` is read-only (`animals-desk.tsx:1133-1255`), while `collect` exists as a Guided verb (`action-catalog.ts:422-430`) and the parlour's next step is a raw string (`manage_livestock action=collect`, `observe-views.ts:5375`, rendered `animals-desk.tsx:1223`).
- The missed-milking penalty is invisible: `missedMilkingFactor` (`dairy-operations.ts:168`) multiplies the day's yield (`livestock-tick-helpers.ts:540-564`), but the desk shows only counts (`animals-desk.tsx:1202-1208`).
- SCC has no band or threshold: `MILK_SCC_THRESHOLDS` (`dairy-operations.ts:1141-1145`) define elevated/mastitis/limit, `milkSccDiscountFactor` prices them (`dairy-operations.ts:1148-1155`), and the desk prints a bare cell count beside the mastitis count (`dairy-desk.tsx:210-221`).
- Grade and discount factors are withheld by design: the desk says they are settled at the outlet (`dairy-desk.tsx:260-265`, `animals-desk.tsx:1249-1252`), so the player cannot see that mastitis lifted SCC into a worse grade before the sale.
- Cooler capacity is dropped in the client projection: published at `observe.ts:1436` and `observe-views.ts:4255`, absent from `DairyHerdRow` (`dairy-plan.ts:113-159`) and from both tank views (`dairy-desk.tsx:155-177`, `animals-desk.tsx:1079-1131`).
- There is no dump decision: the engine dumps automatically (`registry-livestock.ts:1605-1717`) and the notice builder is ready (`dairy-operations.ts:693-712`), but the player has no verb to take the loss deliberately.
- Dry-off has no decision surface: the verb and its economics exist (`action-catalog.ts:1005-1013`, `dairy-operations.ts:1489-1512`), yet the desk never shows the 245-day dry-off point (`calibrated-livestock.ts:447-456`) or the milk-forgone versus feed-saved trade before opening a generic form.
- The milk sale gate is a client mirror, not the engine outlet block: it can show "Clear" while `milkOutletBlock` (`dairy-operations.ts:901-981`) refuses for SCC or a dumped tank; the buyer residue row is always "not-published" (`dairy-plan.ts:508-514`).
- The tank has no trend: one gauge (`dairy-desk.tsx:155-177`) against a model that computes a warming curve (`nextTankTempC` `dairy-operations.ts:207-249`).

## Proposed UX

- **Entry:** Dairy desk -> milk-room summary -> one herd card -> tank. The summary chips already exist (`dairy-desk.tsx:316-350`); each chip should jump to its herd.
- **Tank hero:** one big head-weighted temperature, the safe band in words, the dump threshold, cooler state and capacity, and the active hold - keep the gauge's marks as ticks (`dairy-desk.tsx:155-177`).
- **Milking card:** sessions due today, the last session, and the yield already lost in kg and percent, with a "Milk now" button that opens `collect` (`action-catalog.ts:422-430`).
- **Component card:** fat and protein with their test date, SCC as a banded scale with the 200/250/400 thresholds, the grade estimate, and each discount factor with its cause (`dairy-operations.ts:1141-1155`).
- **Health board:** mastitis cases, treatment log, withdrawal countdown, milk hold, and a treatment preview stating withdrawal days and litres to be discarded.
- **Dump flow:** a confirm dialog showing litres x price lost now against the refused-load discount later, ending on a receipt that keeps the dumped lot's history - needs a dump verb (`dairy-operations.ts:693-712`).
- **Dry-off card:** days in milk against the 245-day dry-off point, the dry date, the next breeding window, and a preview comparing milk forgone with feed saved (`calibrated-livestock.ts:447-456`, `dairy-operations.ts:1489-1512`).
- **Sale gate:** keep the ordered gate (`dairy-plan.ts:402-520`), but resolve each remedy to the exact action it names, and replace the "Clear" rows for checks the engine owns with the outlet block's own codes and release actions (`dairy-operations.ts:901-981`).
- **Receipt:** the milk ticket shows litres, grade, discount and cash; the dump receipt shows litres and dollars lost.

## Data and server needs

- Publish per-session milk yield and the cumulative missed-session loss to the parlour projection (`dairy-operations.ts:153-173`; `observe-views.ts:5347-5379`), reusing `missedMilkings`/`milkingsPerDay` (`foundation.ts:707-708`).
- Add SCC band, mastitis threshold, grade estimate and discount factors from `milkGrade`/`milkAndBlock` (`dairy-operations.ts:750-900`) to `DairyHerdRow` (`dairy-plan.ts:113-159`).
- Map `coolerCapacityCPerTick` into the dairy row and show spoilage share (`observe.ts:1436`; `dairy-operations.ts:715-731`).
- Add a dump-load route with its loss preview, reusing `tankDumpNotice` (`dairy-operations.ts:693-712`).
- Publish the dry-off clock and the 245-day marker on the herd row, not only inside the tool (`calibrated-livestock.ts:447-456`).
- Return the engine outlet block's code, payable multiplier and enabling tool to the milk sale gate instead of a client-side mirror (`dairy-operations.ts:901-981`).

## Accessibility

- The tank gauge exposes its band in the label and its value as text through `MetricGauge` (`dairy-desk.tsx:161-167`; `game-ui.tsx:138-207`), so colour is never the only carrier.
- Numbers carry kg, L, °C, cells/mL, days and dollars with `tabular-nums` (`dairy-desk.tsx:179-258`).
- Tank temperature is read-only: no control in the dairy catalogue accepts it (`action-catalog.ts:544-594`).
- Action buttons are `size="sm"` at 28 px (`dairy-desk.tsx:286-301`; `button.tsx:25`), below the 44 px target for milk, dump and cooler service.
- The paired definition list is always two columns (`dairy-desk.tsx:179`); at 360 px the tank card and sale gate need a one-column fallback. Not verified this pass.
- Reduced motion is global (`global.css:216-236`, `global.css:263-274`); the tank gauge settles instantly and mastitis or dump events never flash.

## Player mental model and learnability

- **Prerequisites:** cows must be milked on schedule, a tank must stay cold, and treated milk has a withdrawal.
- **Likely misconception:** "a missed milking can be made up later." The milking card must show the loss already taken, because a later session does not restore that day's yield (`dairy-operations.ts:168`, `livestock-tick.ts:1048-1071`).
- **First success:** one full day of on-time milking with the tank holding in the safe band.
- **Teaching order:** milking cadence -> tank temperature -> SCC and mastitis -> treatment and withdrawal -> milk hold -> dry-off -> cull and replace.
- **Safe practice:** practice mode; a treatment is previewed with its withdrawal; a dump is previewed with its loss (`action-dialog.tsx:470-489`).

## Usability risks

- **Warm milk is sold before it dumps** - prevention: the tank card shows the temperature and dump threshold and the sell gate shows the cold-chain row (`dairy-plan.ts:458-507`); recovery: dump, service the cooler, then retry.
- **A withdrawal block reads as a bug** - prevention: the sell button names the product and days remaining (`dairy-desk.tsx:65-82`, `herd-plan.ts:881-891`); recovery: link to the health board countdown.
- **A missed milking is assumed recoverable** - prevention: the milking card shows the loss taken (`animals-desk.tsx:1202-1208`); recovery: restore the cadence, but the lost day stays on the record.
- **Trust risk: SCC and grade are estimates until the buyer settles** - the desk shows a bare SCC and no grade, so the player cannot tell estimate from settled at all (`dairy-desk.tsx:210-215`, `dairy-desk.tsx:260-265`). Prevention: label collection-time readings separately from settlement and show the factors. Recovery: the milk ticket shows the final grade and discount.
- **A dump is one tap away from an accidental loss** - prevention: the dump dialog would show litres and value and need an explicit confirm; today no dump action exists, so the risk is the opposite: the engine dumps without consent (`registry-livestock.ts:1605-1717`). Recovery: the receipt records the dumped lot.
- **A not-yet-milked day reads as zero yield** - prevention: distinguish "not milked yet" from a settled 0 kg (`animals-desk.tsx:1202-1208`); recovery: the milk action clears it and the yield posts on the receipt.
- **Disabled-action risk: action buttons vanish silently.** `HerdMilkRoom` filters actions by whether they accept a herd id (`dairy-desk.tsx:109-111`, `dairy-desk.tsx:280-301`), so a lot-targeted milk sale (`sell_direct`, `sell_product`) is absent and the room says "No dairy actions target this herd right now" even though a sale exists in the Market desk (`action-fields.ts:688-692`, `action-fields.ts:795-799`). Prevention: keep the action visible, disabled, with its reason and a link to the Market desk.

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
- Should a missed milking be modelled as a same-day factor (as today) or a cumulative, permanent scar?
- Should HPAI milk holds appear in the standard ruleset or only in `realism_v1`?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name - parlour next step is `manage_livestock action=collect` (`observe-views.ts:5375`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - the shared dialog does (`action-dialog.tsx:470-489`); no dump exists.
- [ ] The result is visible in the journal/inbox and can be inspected - the receipt is (`action-dialog.tsx:1055-1133`); the journal shows only farm-wide deltas (`feedback.ts:77-115`).
- [ ] The milking card shows the permanent yield loss from a missed session, and a double session does not restore it - counts only (`animals-desk.tsx:1202-1208`).
- [x] Tank temperature comes from the engine's head-weighted reading and a caller-supplied reading cannot clear it - `headWeightedTankTempC` (`dairy-operations.ts:488`); no tool field accepts a tank temperature (`action-catalog.ts:544-594`).
- [ ] A mastitis case raises SCC, starts a withdrawal and discounts the commingled load - SCC and mastitis counts are shown (`dairy-desk.tsx:210-221`), but no band, uplift or discount is.
- [ ] The dump notice appears before the full-dump threshold and names the enabling action - no dump notice or action in the UI (`dairy-operations.ts:693-712`).
- [ ] A held or warm load is refused or discounted at every milk outlet - engine-side (`dairy-operations.ts:901-981`); the client gate cannot show the same codes (`dairy-plan.ts:402-520`).
- [ ] Dry-off and rebreeding read persisted clocks and cannot be skipped for free - a dry-off verb exists (`action-catalog.ts:1005-1013`), but the desk has no clock or rebreeding window.
- [ ] A replacement cow inherits no phantom premium from the culled cow - no cull/replace surface on the dairy desk.
- [ ] The treatment dialog shows the product, the withdrawal days and the milk to be discarded before confirm - the client has no `manage_dairy` field metadata (`action-fields.ts`), so it shows none of these.
- [ ] The milk ticket receipt shows litres, grade, discount and cash, and a refusal keeps the temperature and the release action on screen - no milk ticket in the dairy desk; the receipt is shared and generic (`action-dialog.tsx:1082-1094`).
- [x] Tank temperature is a read-only engine value with its unit and band; no control lets the player type it - `dairy-desk.tsx:155-177`; `dairy-plan.ts:47-80`; no dairy field accepts it (`action-catalog.ts:544-594`).
- [ ] The dairy page at 360 px has no horizontal overflow and 44 px action targets - not verified this pass; buttons are 28 px (`button.tsx:25`) and the definition list is two columns (`dairy-desk.tsx:179`).
- [ ] Axe reports no serious/critical violations with the treatment and dump dialogs open - no dump dialog exists; not verified this pass.

## Core dependencies (out of scope)

- Milk yield, SCC uplift, spoilage and tank temperature are engine calibration; the UI displays them.
- Milk grade, settlement multipliers and hold rules are engine/catalog truth.
- Settlement, dump share and NAV are engine settlement; the UI reconciles but never recomputes.

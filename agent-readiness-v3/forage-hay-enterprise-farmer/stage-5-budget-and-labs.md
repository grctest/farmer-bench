# Stage 5 — Budget and labs

Agent goal: set a head-day forage budget, see cover days, order a lab test and read the result after the shared latency; quality should affect price.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise`: `setForageBudget` records head-day intent, `forageCoverDays` reports cover, and lab results resolve "after the shared latency rule from `information-programs#Physical letters and light triage`". `lat.md/livestock-systems.md#Nutrition and growth` says rations consume hay; `lat.md/information-programs.md#Physical letters and light triage` describes the `lab_report` letter with delayed result and light triage. `lat.md/enterprise-economics.md#Chains and sale paths` says sale paths resolve a lot's settled value and quality index.

## What works now (verified seed 1)

- `manage_forage {action:'budget', targetHeadDays:120, note:'winter'}` returns `OK` with `coverDays: 0` and stores the record via `src/farmbench/engine/forage.ts#setForageBudget:610-635` (`src/farmbench/tools/registry-work-order-forage.ts:79-102`).
- **S9 FIXED:** `forageCoverDays` (`:657-666`) now derives daily need from `dailyForageAllowanceKgPerHead(herd.speciesId)` (`src/farmbench/engine/livestock-nutrition.ts:32-41`), which is built from `winterRationForHousing` hay+silage kg/head/day with a modest fallback for ration-fed species. The v2 constant `HAY_KG_PER_HEAD_DAY = 0.03` is gone, so cover figures are grounded in the ration table.
- `manage_forage {action:'test', lotId}` charges `FORAGE_TEST_COST_CENTS` (4,500¢) and records a pending test via `testForageLot` (`src/farmbench/engine/forage.ts:564-607`). Verified: test id `FORAGE-TEST-0-8-0`, `resultDay: 11` (ordered day 8 + `FORAGE_TEST_TURNAROUND_DAYS = 3`, `src/farmbench/engine/forage-constants.ts:3`). After four nights the test resolved with `rfv: 58` and the lot gained `testedRfv: 58` (`:356-382`).
- **S6b FIXED:** the latency is now shared: `src/farmbench/engine/letters.ts:12,23` imports `FORAGE_TEST_TURNAROUND_DAYS` and sets `LETTER_TEMPLATES.lab_report.dueDays` from it; the previous 3-vs-4-day contradiction is gone.
- `src/farmbench/engine/forage.ts#forageAlerts:669-715` raises `forage:cover` when the budget target exceeds current cover and `forage:ready`/`forage:rain` alerts for windrows; these feed `buildObservation` (`src/farmbench/engine/observe.ts:927`).

## What is broken or missing now (current source)

- **S6a still-open (High) — lab RFV does not change price.** The resolved RFV is written only to the forage seam lot (`src/farmbench/engine/forage.ts:381`) and used at `:369-373` to revalue the linked inventory lot's `valueCents` (a NAV/book effect). The sale tool reads `testedRfv` from the **inventory** lot (`src/farmbench/tools/registry/markets.ts:1002`), which never receives that field (verified: inventory lot has no `testedRfv`). Consequently `sell_forage` always uses `rfv = 100` and sells at the full catalog 18¢/kg. Verified: a lot with `testedRfv: 58` and book value 6¢/kg still sold 1,000 kg for 18,000¢ at 18¢/kg. The tool description at `src/farmbench/tools/registry/markets.ts:952` ("adjusted by any recorded forage test RFV") is therefore false, and the design intent that "quality affect price" is not met.
- **F3 (Low) — letter routing dead-end.** `LETTER_TEMPLATES.lab_report.requiredAction = 'test_forage'` (`src/farmbench/engine/letters.ts:21`), and `letterDispatchRequest` (`:245-264`) only produces a dispatch when the routed tool name equals `letter.requiredAction`. No `test_forage` tool exists (the action is `manage_forage {action:'test'}`), so routing a lab-report letter to a real tool cannot succeed. The actual test result arrives through `advanceForageNight`, independently of the letter being opened/routed.
- **Budget is intent-only.** `setForageBudget` stores `targetHeadDays` and a note; nothing enforces or consumes the budget beyond the cover alert. That matches the design ("records head-day intent"), but `forageCoverDays` counts all non-depleted forage lots, including ones already sold down at the inventory layer (F4 in stage 6).

## Exact fixes

- Stamp the resolved RFV onto the inventory lot when the test resolves: in `src/farmbench/engine/forage.ts:374-381`, add `testedRfv: resolved.rfv` to the inventory lot spread so `sell_forage` (`src/farmbench/tools/registry/markets.ts:1002`) picks it up; alternatively have `sell_forage` look up the forage seam lot by `lot.inventoryLotId` and read its `testedRfv`. Then price from that RFV (and quality) rather than base 18¢/kg so a 58-RFV lot settles below an 85-RFV lot.
- Either register a `test_forage` alias tool that calls `testForageLot` (so `letterDispatchRequest` can match), or change `LETTER_TEMPLATES.lab_report.requiredAction` to `manage_forage` and add the lot id to the routed args (F3). Clarify in `lat.md/crops.md#Forage enterprise` whether the letter is the result carrier or a parallel advisory.

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/engine/forage.ts#setForageBudget`, `#forageCoverDays`, `#testForageLot`, `src/farmbench/engine/forage-constants.ts:3`
- `lat.md/information-programs.md#Physical letters and light triage` → `src/farmbench/engine/letters.ts#LETTER_TEMPLATES:16-24`, `#letterDispatchRequest:245-264`
- `lat.md/enterprise-economics.md#Chains and sale paths` → `src/farmbench/tools/registry/markets.ts:996-1006`

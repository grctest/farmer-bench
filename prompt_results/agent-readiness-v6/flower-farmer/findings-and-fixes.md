# Findings and fixes — cut-flower farmer

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.
Counts: Critical 0 · High 0 · Medium 3 · Low 4.

---

## FF-01 (Medium, source-verified) — No separate flower NAV line
- **File/symbol:** `src/farmbench/engine/state/nav.ts#detailedNavSync` → `src/farmbench/engine/scoring.ts#computeDetailedNav` / `#navCore`.
- **Why:** flower bunch lots and the flower cooler fold into generic `inventory`/`structures` slices. There is no `flowers` line, so an operator cannot see the enterprise's net contribution or compare holding vs sale.
- **Exact fix:** add a `flowers` slice in `computeDetailedNav` keyed off `isFlowerLot` (`flower-contract.ts`) and a cooler structure tag, reconciled into the existing total (no double count).
- **Positive regression:** a held bunch lot of N bunches at price P appears once in the flowers slice and the total equals the sum of slices.
- **Negative regression:** a grain lot and the cooler energy liability must not appear in the flowers slice; total unchanged from before the change.
- **Re-verified (source-verified):** `grep flower|ornamental` finds no match in `src/farmbench/engine/state/nav.ts` or `src/farmbench/engine/scoring.ts`, so flower lots still fold into the generic `inventory` slice and there is no flower line.

## FF-02 (Medium, source-verified) — Cut labour silently falls back to a cash debit
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1595-1626` (around `applyFlowerHarvestCompletion`), with `src/farmbench/engine/labor.ts#postFlowerCutLabour`.
- **Why:** when `postFlowerCutLabour` returns a `reason` (no employed worker, missing `cut_gloves` PPE, or shift cap exceeded), the code posts a `labor` debit / `cash` credit of `cutLabourCents` anyway. The cut succeeds without the labour preconditions, and the reason is never surfaced.
- **Exact fix:** treat a non-empty `reason` as a queue/reject: return the order to `queued` with `pausedReason` and an enabling tool (`hire_worker`/`buy_ppe`) instead of posting a synthetic ledger entry.
- **Positive regression:** harvest with no employed worker queues the order and charges nothing.
- **Negative regression:** harvest with an employed, PPE-stocked worker posts exactly one labour line (no double charge).
- **Re-verified (source-verified):** `postFlowerCutLabour` returns a `reason` for no employed worker, missing `cut_gloves`, or the shift cap (`src/farmbench/engine/labor.ts:249-271`); `applyFlowerHarvestCompletion` discards `cutLabour.reason` and posts the `labor`/`cash` entry of `cutLabourCents` anyway (`src/farmbench/engine/crop-completion.ts:1605-1626`). Additional precision: when a worker *is* bound, no immediate ledger line is posted at all - pay accrues on the worker and settles at Night/payroll; the synthetic line exists only on the reason path.

## FF-03 (Medium, source-verified; scope corrected) — Every flower cut is gated on a serviceable cooler
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1445-1477`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`.
- **Why:** a cut cannot settle without a cooler even for cull-bound or immediate-sale bunches; the work order is queued and the stand kept. This makes a 400,000c asset a hard prerequisite for the first cut.
- **Exact fix:** allow completion with `holdingMode: 'no_cooler'` (accelerated `advanceFlowerQuality` decay) when no cooler exists, or explicitly document the cooler as a required establishment cost in the crop guide.
- **Positive regression:** first cut with no cooler mints a lot flagged `holdingMode: no_cooler` and decays faster.
- **Negative regression:** a held lot in a serviceable cooler still uses 3.5 C / 92.5% RH.
- **Re-verified / corrected (source-verified):** the gate and the 400,000c capital basis are real for whole-field completion (`src/farmbench/engine/crop-completion.ts:1445-1477`; `FLOWER_COOLER_CAPITAL_CENTS = 400_000` at `src/farmbench/engine/infrastructure-assets.ts:344`). The word "every" is wrong: zone-scoped harvest settles through `harvestZone` (`src/farmbench/engine/crop-zone-commit.ts:488`) with no `flowerCoolingGate` caller anywhere else (`grep flowerCoolingGate` hits only crop-completion, storage holding, market channels and alerts). See NEW-01.

## FF-04 (Low, source-verified) — `holdFlowers` never persists `holdingMode`
- **File/symbol:** `src/farmbench/tools/registry/storage.ts#holdFlowers:1348-1390`; consumer `src/farmbench/engine/crop-quality.ts:1259-1264`.
- **Why:** the persisted `storageQuality` has no `holdingMode`; Night re-derives it from cooler condition. Works for held lots, but the sale/observation record cannot state the mode the lot was held under.
- **Exact fix:** write `holdingMode: 'cooler'` into `storageQuality` in `holdFlowers` and have `advanceFlowerQuality` prefer the persisted value.
- **Positive regression:** held lot readout reports `holdingMode: cooler`.
- **Negative regression:** a failed cooler still forces `no_cooler` decay despite the persisted label.
- **Re-verified (source-verified):** `holdFlowers` writes `storageStructureId`, `holdingTempC`, `holdingRhPct` and stored day/year but no `holdingMode` (`src/farmbench/tools/registry/storage.ts:1348-1390`); the Night pass re-derives the mode from the linked cooler's condition (`src/farmbench/engine/crop-quality.ts:1253-1264`) and `advanceFlowerQuality` forces 24 C / 55% RH in `no_cooler` mode (`src/farmbench/engine/flower-quality.ts:145-169`), so the label gap does not leak cooler conditions into failed-cooler decay.

## FF-05 (Low, source-verified) — Per-bunch florist premium stored in `premiumCentsPerBu`
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts:1019-1021` (`premiumCentsPerBu: 18`, `unit: FLOWER_SALE_UNIT`).
- **Why:** the field name says bushel while the florist programme is bunch-denominated; readers can mis-scale the premium.
- **Exact fix:** rename to `premiumCentsPerUnit` (or add a unit-typed premium) and update `specialtyProgrammePremiumCentsPerBu` consumers.
- **Positive regression:** florist settlement pays 18c/bunch.
- **Negative regression:** a legacy bushel programme still pays its per-bushel premium unchanged.
- **Re-verified (source-verified):** the florist programme still declares `premiumCentsPerBu: 18` with `unit: FLOWER_SALE_UNIT` and a comment saying it is per-bunch (`src/farmbench/engine/specialty-contracts.ts:1019-1021,1033`); the value is consumed through `specialtyProgrammePremiumCentsPerBu` (`:1055`; `markets-specialty.ts:507,1355`; `observe-views.ts:1151`). Fix assessment: valid, but renaming the field touches every specialty programme consumer - keep the old key as a deprecated alias or migrate all rows in one change.

## FF-06 (Low, source-verified) — Final-cut history assumes uniform per-cut yield
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1570` (`harvestedYieldPerAcre * cutsThisYear`).
- **Why:** each non-final cut resets the stand to full quality, so per-cut yields are effectively equal, but the history multiplies the *final* cut's yield by the cut count rather than summing actual cut yields. A late-season degraded final cut understates cumulative history.
- **Exact fix:** accumulate the persisted per-cut bunch yield in `flowerCutting` and write the sum to history.
- **Positive regression:** three cuts with recorded yields 100/100/80 write 280, not 240.
- **Negative regression:** a single-cut stand writes its one yield unchanged.
- **Re-verified (source-verified):** the final-cut history is still `harvestedYieldPerAcre * cutsThisYear` (`src/farmbench/engine/crop-completion.ts:1570`) while a non-final cut resets `cumulativeQuality` to 1 (`:1577-1588`), so a degraded final cut understates the cumulative record. The zoned path instead appends one history row per cut (`lat.md/flowers.md`), which is the model to copy.

## FF-07 (Low, source-verified) — `hold_flowers` enabling alias points at `hold_produce`
- **File/symbol:** `src/farmbench/engine/enabling-tool-aliases.ts:4`.
- **Why:** an agent told to use `hold_flowers` may be redirected to `hold_produce`, which does not enforce the flower cooler/grade contract.
- **Exact fix:** map `hold_flowers` to itself and list `hold_produce` only for non-ornamental lots.
- **Positive regression:** flower alert surfaces `hold_flowers`.
- **Negative regression:** produce alert still surfaces `hold_produce`.
- **Re-verified (source-verified):** the alias is still `hold_flowers: 'hold_produce'` (`src/farmbench/engine/enabling-tool-aliases.ts:4`), and the flower-cooler alert literally tells the agent to "hold flowers with hold_produce before cut" (`src/farmbench/engine/observe-alerts.ts:2293`). `hold_produce` resolves a produce holding profile and returns `NON_PRODUCE_CROP` for ornamental lots (`src/farmbench/tools/registry/storage.ts:2507-2531`; `src/farmbench/engine/crop-quality.ts:714-722` requires `handling_class === 'produce'`), so the redirect is a dead end rather than a silent cooler bypass. Fix assessment: valid as written.

---

## Confirmed resolved (not re-reported as open)
- **AUD-02:** flower heat rule and branch now exist (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`, `flower-quality.ts:59-66`).
- **AUD-01 / FF-03 cull outlet / FF-04 cooler gate / AUD-03 standing / HI-04 transplants:** confirmed at current owners (`flower-contract.ts`, `markets.json:117-132`, `infrastructure-assets.ts#flowerCoolingGate`, `buyer-standing.ts#buyerStandingBlock`, `transplants.ts#TRANSPLANT_CROPS`).

---

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) - Zoned flower harvest bypasses the cooler gate and the flower cut-labour posting

- **File/symbol:** `src/farmbench/engine/crop-zone-commit.ts:433-500` (`harvest` branch calling `harvestZone`), `src/farmbench/engine/crop-zones.ts#harvestZone:991-1160`, versus `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion:1445-1477,1520-1626`.
- **Why:** the whole-field flower completion enforces `flowerCoolingGate` and books the flower cut through `postFlowerCutLabour` (which records cut hours and enforces the PPE and shift-cap preconditions). The zone commit path does its own flower quality overlay and calls `harvestZone` directly; `grep flowerCoolingGate|postFlowerCutLabour` finds no caller in `crop-zones.ts` or `crop-zone-commit.ts`. A zone-scoped `harvest_field` (public through `src/farmbench/tools/registry-work-order-harvest.ts:725-758`) therefore mints bunch lots with no cooler prerequisite and no flower cut-labour posting - splitting a field into zones avoids the 400,000c cooler and the flower-specific PPE/shift-cap gate. The scheduler still records generic operator hours for progressed orders (`src/farmbench/engine/scheduler/index.ts:1449-1459`), so this is not zero-cost labour overall; it is the flower settlement that is skipped. This also makes FF-03's "every cut" claim false.
- **Exact fix:** route the zone harvest branch through the same two shared helpers as whole-field completion: call `flowerCoolingGate(state)` before `harvestZone` and queue the order with `COOLING_REQUIRED` on failure, and call `postFlowerCutLabour` with the order's operator/awarded hours. Use the same order-scoped posting identity the whole-field path should use (see flower-seasonal-labor NEW-01) rather than the current `crop:year:cut` key. Do not duplicate the constants.
- **Positive regression:** harvest one zone of a flower field with no cooler -> order queued with `COOLING_REQUIRED` and no lot minted; with a cooler and a bound hand -> one cut-labour posting for the zone's hours.
- **Negative regression:** four quarter-acre zone cuts in one year post four distinct labour entries (or one per cut number per field), and a grain zone harvest is unchanged.

## Enhancement pass summary

| Finding | Disposition | Basis |
|---|---|---|
| FF-01 | Confirmed | No flower slice in `state/nav.ts` or `scoring.ts` |
| FF-02 | Confirmed | Reason discarded and cash debit posted anyway (`crop-completion.ts:1605-1626`) |
| FF-03 | Corrected (scope) | Cooler gate is whole-field only; zoned path bypasses it |
| FF-04 | Confirmed | `holdingMode` not persisted; re-derived at Night |
| FF-05 | Confirmed | Bunch premium stored in a bushel-named field |
| FF-06 | Confirmed | Final-cut history multiplies one cut's yield |
| FF-07 | Confirmed | `hold_flowers` aliases to `hold_produce`, which refuses ornamental lots |
| NEW-01 | New (Medium) | Zoned harvest skips cooler gate and flower cut-labour posting |

Counts: confirmed 6 / corrected 1 / invalidated 0 / new 1.

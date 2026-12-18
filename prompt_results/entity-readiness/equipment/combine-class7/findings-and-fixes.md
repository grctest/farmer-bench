# Findings and fixes — The combine (used class 7) (`combine_class7`)

Ranked Critical / High / Medium / Low. Every open finding names the exact source authority to change and a paired positive and negative regression scenario. All findings are **source-verified**; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| C7-OPEN-RESALE | High | Open | Opening catalog resale anchor (5,500,000¢) is ~6.7× the NAV/sale basis (~825,000¢) |
| C7-USED-NAV | Medium | Open | Used purchase (4,987,500¢) mints ~2,066,250¢ of NAV (~2.9M¢ instant loss) |
| C7-TANK-OBS | Medium | Open | Grain-tank capacity (350 bu) and onboard bushels have no status/observation/alert producer |

Critical: **0**. High: **1**. Medium: **2**. Low: **0**.

---

## C7-OPEN-RESALE — High — Open

**Claim.** `src/farmbench/catalog/data/equipment.json#starting_fleet[combine_class7].resale_value_cents = 5,500,000` advertises a condition-60 / 4,100 h combine worth 5.5M¢, but the same record is marked in NAV and priced by `sell_machine` at `5,500,000 × (1 − 0.6 wear − 0.2 age) × 0.75 = 825,000¢`. `get_machinery_status` shows `catalogResaleAnchorCents: 5,500,000` next to `resaleValueCents: 825,000` / `saleQuoteCents: 825,000`, so the agent sees a ~4.675M¢ day-0 write-down it cannot reconcile with the advertised asset. This is "materially misleading" and economically exploitable in reasoning about when to sell; `lat.md/scoring.md#NAV and outcomes` explicitly records the machinery-NAV/as-of-quote split as unrepaired.

**Evidence.** Source-verified arithmetic over `equipment.json#starting_fleet`, `src/farmbench/engine/scenario.ts#createFarm` (derives the basis by dividing the anchor by 60% then applies `withRecomputedResale`), `src/farmbench/engine/machinery.ts#realisticResaleValueCents`/`#machineAgeYears`, `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (wear cap 0.6, aging cap 0.4, haircut 0.25), and `src/farmbench/tools/registry/machinery.ts#sell_machine`/`#get_machinery_status`.

**Exact fix.** `src/farmbench/catalog/data/equipment.json#starting_fleet[combine_class7].resale_value_cents` — set the anchor to the engine appraisal basis consistent with condition 60 / 4,100 h / 4 y (≈825,000¢), or add an explicit `valuation_basis: 'appraisal'` field with the full-condition basis stamped in `src/farmbench/engine/scenario.ts#createFarm` so the catalog anchor is not silently reinterpreted. If the anchor is intentionally a condition-adjusted list value, rename/label it in `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (`catalogResaleAnchorCents` → `catalogListValueCents`) and publish `saleQuoteCents` as the only realisable mark; regenerate standard state hashes per `CHANGELOG.md` comparability practice.

**Regression scenarios.**

- **Positive:** selling the opening combine immediately realizes within a small band of its opening NAV contribution (≈825,000¢), and `catalogResaleAnchorCents` equals (or explicitly labels) the same basis so no unexplained 4.7M¢ delta appears.
- **Negative:** a starting-fleet machine whose hand-stamped anchor exceeds its hours/age appraisal must not simultaneously contribute the appraisal to NAV and advertise the higher anchor as resale; the invariant at `scenario.ts` lines 625–640 must fail if the two bases drift.

---

## C7-USED-NAV — Medium — Open

**Claim.** `buy_machine {used:true}` charges `used_price_cents = 4,987,500` but mints `resaleValueCents ≈ 2,066,250` (basis 9,500,000 × 0.58 = 5,510,000; wear 0.4; age 2 y → aging 0.1; haircut 0.25). Buying used therefore removes ~2.921M¢ of NAV at acquisition. The *basis* is now internally consistent with the sale quote (the prior double-haircut variant is fixed), but the catalog's used price remains ~2.4× the engine appraisal, so the economic gap persists and an immediate sale loses ~3M¢ more.

**Evidence.** Source-verified: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines 1162–1196 (`fullConditionBasisCents = purchase_price_cents` for used, `resaleValueCents = realisticResaleValueCents(...)`), `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`.

**Exact fix.** `src/farmbench/catalog/data/equipment.json#machines[combine_class7].used_price_cents` — align the used list price to the engine appraisal (≈2,066,250¢) or, if a dealer margin is intended, stamp `fullConditionValueCents` from the paid price in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (replace `fullConditionBasisCents = equipment.purchase_price_cents` with the used price basis) so the acquired asset's NAV starts at the engine sale quote for the *price paid*. Keep `recordPurchaseBasis` and `machineSaleQuoteCents` on the same single basis.

**Regression scenarios.**

- **Positive:** buying used at 4,987,500¢ and immediately selling reconciles to exactly one haircut and one condition factor, and a new-vs-used NAV comparison shows only the published 52.5% used discount plus the hours/haircut, with no unexplained drop.
- **Negative:** a used purchase must not realize less than the published condition/hours basis on immediate sale, and the opening NAV delta must equal (sale quote − price paid) exactly once (no double haircut).

---

## C7-TANK-OBS — Medium — Open

**Claim.** `grainTankCapacityBu` (350) and `grainTankBu` are written by the mint (`registry/machinery.ts` lines 1225, 1888) and by harvest settlement (`crop-completion-harvest.ts` lines 1683–1703) and are read by the `GRAIN_TANK_FULL` gate and `unload_grain`, but **no provider-visible read tool or observation publishes them**. `get_machinery_status` machine rows and `equipmentCatalog` rows omit both fields, and `observe.ts`/`observe-alerts.ts` contain no grain-tank field or notice producer. `observe-alerts.ts#ENABLING_TOOL_BY_CODE` maps `GRAIN_TANK_FULL → unload_grain` but nothing emits that code as a proactive alert; the agent can only discover a full tank by a failed `activate_work_order`, contrary to stage 1's requirement that status show the 350 bu tank and stage 5's "observable and recoverable" gate.

**Evidence.** Source-verified: exhaustive search of `src/farmbench/tools/**` and `src/farmbench/engine/observe*.ts` finds `grainTank` only in `registry/machinery.ts` (writes at mint), `registry/machinery-logistics.ts` (unload gate/data), and the capability verdict; no status/observation field.

**Exact fix.** Add `grainTankCapacityBu: machine.grainTankCapacityBu ?? null` and `grainTankBu: machine.grainTankBu ?? 0` to the machine rows in `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (and `grainTankBu` to the `equipmentCatalog` row where capacity is published), and add a `grainTankFull` view to `src/farmbench/engine/observe-alerts.ts`/`observe.ts#buildObservation` with a `GRAIN_TANK_FULL` notice producer in `src/farmbench/engine/machinery-system.ts#createMachinerySystem` when `grainTankBu >= grainTankCapacityBu`.

**Regression scenarios.**

- **Positive:** after a harvest pass the agent can read 350 bu capacity and the onboard count from `get_machinery_status`, and a full tank raises a `GRAIN_TANK_FULL` notice whose enabling tool is `unload_grain`.
- **Negative:** `unload_grain` must still move no more than real onboard lots and refuse an empty/nonexistent tank (`GRAIN_TANK_EMPTY`/`NO_GRAIN_TO_UNLOAD`); adding the readout must not mint bushels or change the tank-full gate.

---

## Resolved since prior audit

These were open in the earlier report or in the prompt's "Current implementation notes"; current source shows them resolved. They are **not** re-reported as open findings.

- **COMMON-06** — `recommendationId` absent from the closed `buy_machine` schema: resolved via `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (snake_case alias normalized).
- **COMMON-08** — lay-up as a silent Night no-op: resolved via `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`, which returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes and posts one 8,500¢ ledger line.
- **"Invariants only at effect/tick boundaries"**: resolved — `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line 1620).
- **F-EQ-02** — odometer live only in the realism ruleset: resolved — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional per-tick pass (line 671).
- **"Rotor-loss / cracked-grain / header-mismatch are notice-only"**: resolved — `src/farmbench/engine/machinery-system.ts#applyCombineLoss` and `src/farmbench/engine/harvest.ts#headerMismatchOutcome` write graded lot quantity/value.
- **`C7-COLD-CAP` / prior `C7-03` — no annual cold-exposure cap**: resolved — `src/farmbench/engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is consumed by `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (line 2643), resetting per year. The prompt note listing it as Medium is stale relative to current source.
- **Prior `C7-01` "double-haircut / inconsistent used basis" sub-claim**: the implementation now mints used NAV via `realisticResaleValueCents` with a single basis (`registry/machinery.ts` lines 1175–1196), so the inconsistency is resolved. The remaining *catalog-price-vs-appraisal* gap is carried above as `C7-USED-NAV` (re-characterized, not the same defect).
- **`C7-CAL-SCOPE` — only twelve calibration kinds**: resolved for this entity — `combine` is one of the twelve (`calibration.ts#CALIBRATION_KINDS`, interval 365 days) and is consumed by `applyCombineLoss`; the "unpaired machine" case is outside `combine_class7` scope.

Back to the [index](README.md).

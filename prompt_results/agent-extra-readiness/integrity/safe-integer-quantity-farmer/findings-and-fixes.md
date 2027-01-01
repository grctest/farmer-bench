# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/extra-prompts/integrity/04-safe-integer-quantity-farmer.md`.

Evidence classes: `lat.md`, `source-verified`, `runtime-probed` (seed 1), `committed-reference`.

## Summary

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F1 | Critical | Mass/volume inventory quantities are exempt from the integer invariant and live tools store fractional quantities | `isFractionalInventoryUnit`; P3, P6, P8b |
| F2 | High | `assertNonNegativeInteger` (the documented physical-quantity guard) has one live caller | `markets.ts:1171`; static |
| F3 | High | `assertSafeInteger` is never used by the invariant hub; the hub re-implements the check inline | `invariants.ts` 0 occurrences; static |
| F4 | Medium | Per-acre application rates are not rounded before reservation or consumption | `crop-operations.ts:554`; P3 |
| F5 | Medium | `processHarvestLot` stores unrounded `kgToLotUnit` results as lot quantities | `postharvest.ts:266,597,628,666,687`; P8b |
| F6 | Low | Post-harvest capacity residual (~1e-12 kg) can produce a zero-cost ledger posting → `HARNESS_ERROR` | `postharvest.ts:508` + `ledger.ts:664`; P8b |
| F7 | Low | Published money helpers have no engine caller (`applyRatioHalfEven`, `allocateMoney`; `fromScaledInteger`) | static caller trace |
| F8 | Low | `fertilise_field` rejects `rateLbPerAcre`; observation omits inventory quantity/unit | P3, P1; `observe.ts:443` |
| F9 | Info | Committed seed-1 365-day artifact records no quantity-integrity evidence and has 0 harvested lots | `docs/reference/scripted-year-baseline.json` |

---

## F1 — Critical — Mass/volume quantities are exempt; fractional quantities are stored by live tools

**Finding.** The invariant hub's `isFractionalInventoryUnit` (`src/farmbench/engine/state/invariants.ts:1693`) returns true for every `CANONICAL_UNITS.mass` (`g, kg, lb, cwt, short_ton, tonne`), every `CANONICAL_UNITS.volume` (`mL, L, US_gal`) and `'t'`. `assertNonNegative` (`invariants.ts:1702`, final check at `1819`) then only requires finite and non-negative for those labels instead of `Number.isSafeInteger`. Two live public-tool paths write fractional values:

- **Fertilise:** `fertilise_field` → `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1407`, unrounded `requestedQuantityLb = rateValue * acres` at `1811`) → `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:528`, `quantityLb = rateLbPerAcre * order.acres` at `554`) → `consumeFertilizerInventory` (`crop-operations.ts:798`, raw float subtraction). **P3:** rate 12.345 lb/ac on 40 ac leaves `4506.2 lb` and the hub passes.
- **Post-harvest:** `process_harvest_lot` → `processHarvestLot` (`src/farmbench/engine/postharvest.ts:508`) uses `kgToLotUnit` (`postharvest.ts:266`) without rounding and stores the result in `gradedLot.quantity` and `rawLot.quantity`. **P8b:** a 1000 cwt lot on an 8000 kg/day line yields `823.6301902520979 cwt` and `169.31501735798597 cwt`; the hub passes. **P6:** injecting `0.5` into `kg`, `cwt`, `short_ton`, `tonne` or `L` passes `assertStateInvariants`.

This contradicts `lat.md/core-primitives.md#Money and rounding` ("physical quantities must instead pass `assertNonNegativeInteger`, which rejects unsafe or negative amounts") and the lens's premise.

**Caller chain.** `invokeTool('fertilise_field')` → `createFertilizerWorkOrder` → `applyFertilizerWorkOrder` → `consumeFertilizerInventory` → `assertStateInvariants`; `invokeTool('process_harvest_lot')` → `processHarvestLot` → `kgToLotUnit` → `assertStateInvariants`.

**Fix (choose the contract, then make code and docs agree):**

- Option A (enforce the prompt): remove mass/volume/`'t'` from the exemption in `isFractionalInventoryUnit`; round at the writers: `quantityLb = Math.round(rateLbPerAcre * acres)` in `applyFertilizerWorkOrder`, `Math.round` on `consumedUnits`/`keptUnits` in `processHarvestLot`; add an `assertQuantityUnit` rule where mass needs fractional in intermediate kg math only.
- Option B (keep fractional mass): update `lat.md/core-primitives.md#Money and rounding` and the lens expectation to say inventory mass/volume are fractional-safe (only count/area units and money are safe integers), and document the fractional allowlist in `lat.md/invariants.md#Invariant hub`.

Either way the docs and the invariant should state one allowlist in one place.

---

## F2 — High — The published physical-quantity guard has only one live caller

**Finding.** `assertNonNegativeInteger` (`src/farmbench/core/money.ts:27`) is named by the docs as the guard that physical quantities must pass. `rg` shows exactly one production call: `assertSaleAmounts` at `src/farmbench/engine/markets.ts:1171`. That function is reached only from `sellSpotLot` (`markets.ts:951`), and it skips the guard for `kg`/`lb`/`L` (`markets.ts:1170`). No call exists in `applyFertilizerWorkOrder`, `processHarvestLot`, `consumeInventoryQuantity` (`storage-logistics.ts:1036`) or the invariant hub.

**Caller chain.** `sellSpotLot` → `assertSaleAmounts` → `assertNonNegativeInteger`.

**Fix.** Call `assertNonNegativeInteger` on every integer-required inventory write: `consumeInventoryQuantity`, `consumeFertilizerInventory`, `processHarvestLot`, and the `rawLot` remainder; or introduce `assertInventoryQuantity(unit, value)` that branches on the documented fractional allowlist and use it in all four. Add a unit test asserting a fractional `bu`/`lot` write throws from each writer.

---

## F3 — High — `assertSafeInteger` is not the guard the invariant hub uses (or calls at all)

**Finding.** `assertSafeInteger` (`src/farmbench/core/money.ts:15`) has 32 textual occurrences in `src/` (imports, helpers, reporting, NAV, ledger sums) but **0** in `src/farmbench/engine/state/invariants.ts`. The hub inlines the integer test at `invariants.ts:1819`:
`!Number.isSafeInteger(value) || value < 0`.
That means the documented "fail-fast guard" is not the live guard at the commit boundary, so any future fix to `assertSafeInteger` will not affect the hub.

**Caller chain.** `assertStateInvariants` (`invariants.ts:256`) → `assertNonNegative` (`1702`) → inline safe-integer check (`1819`).

**Fix.** In `assertNonNegative`, replace the inline expression with a call to `assertSafeInteger` (catching/re-throwing with the labelled message), so the hub and the published helper share one implementation. Also add `assertSafeInteger` usage or document why the hub re-implements it.

---

## F4 — Medium — Per-acre rate application never rounds

**Finding.** `createFertilizerWorkOrder` stores the raw `rateLbPerAcre` and computes `requestedQuantityLb = rateValue * acres` without rounding (`registry-work-orders.ts:1811`); `applyFertilizerWorkOrder` repeats `rateLbPerAcre * order.acres` (`crop-operations.ts:554`). **P3** proves `rate_lb_ac: 12.345` on 40 ac yields `493.8 lb` consumed and `4506.2 lb` left (not a safe integer).

**Caller chain.** `fertilise_field` → `createFertilizerWorkOrder` → `applyFertilizerWorkOrder` → `consumeFertilizerInventory`.

**Fix.** Round once at the reservation boundary (`Math.round(rateValue * acres)`) and reuse the same integer at application; or restrict the schema to integer `rate_lb_ac` (`type: 'integer', minimum: 1`). Assert the stored remainder is a non-negative safe integer.

---

## F5 — Medium — Post-harvest conversion stores unrounded unit quantities

**Finding.** `processHarvestLot` (`postharvest.ts:508`) computes `consumedUnits = kgToLotUnit(...)` and `keptUnits = kgToLotUnit(targetKeptKg, ...)` (`postharvest.ts:266`) and writes them directly to `gradedLot.quantity` and `rawLot.quantity` (`postharvest.ts:597,628,666,687`). **P8b** shows fractional cwt stored.

**Caller chain.** `process_harvest_lot` tool → `processHarvestLot` → `kgToLotUnit`.

**Fix.** Round `keptUnits`/`consumedUnits` to integers for stored unit quantities and reconcile with the kg budget (`Math.round`), or store a canonical integer `quantityKg` and derive display units. Keep `kg` intermediate math fractional if nutrient/water conservation needs it.

---

## F6 — Low — Residual capacity can crash post-harvest with a zero-cost posting

**Finding.** After a partial pass consumed `7999.999999999999` kg of an 8000 kg line, the next `processHarvestLot` on the same line computed `consumedKg ≈ 1e-12`; `labourCents` and `energyCents` rounded to 0, so `costCents = 0`, and `postLedgerEntry` → `validatePostingEntries` (`src/farmbench/engine/ledger.ts:664`) threw `ledger entry amount must be a positive safe integer`. The tool surfaced `HARNESS_ERROR`. **P8b** (runtime-probed).

**Caller chain.** `process_harvest_lot` → `processHarvestLot` → `postLedgerEntry` → `validatePostingEntries`.

**Fix.** Clamp `remaining = Math.max(0, capacity - processedKg)` against the epsilon before computing `consumedKg`, and skip the ledger posting when `costCents === 0` (or restructure `postLedgerEntry` to accept an explicit zero-cost memo). Add a regression test for a capacity boundary.

---

## F7 — Low — Published money helpers have no live engine caller

**Finding.** `applyRatioHalfEven` (`core/money.ts:74`) and `allocateMoney` (`core/money.ts:95`) are only used by `public/core.ts` and tests. `fromScaledInteger` (`core/units.ts:199`) has no production caller outside the barrel. They are named in `lat.md/core-primitives.md#Money and rounding` as active guards/helpers, so they appear to enforce invariants that no live path exercises.

**Caller chain.** none beyond `public/core.ts` (barrel export).

**Fix.** Either wire them into the proration/rounding call sites they were designed for, or document them as public API helpers with no internal caller (and stop citing them as live guards in `lat.md`).

---

## F8 — Low — Tool argument alias and observation surface gaps

**Finding.**
- `fertilise_field` accepts `rate_lb_ac` and `rateLbPerAc`, but not the persisted field name `rateLbPerAcre`; passing the persisted name returns `VALIDATION_ERROR` (**P3**).
- `get_observation` does not include inventory quantities/units; `storageCondition.lots` carries only `{ lotId, moisturePct, condition }` (`engine/observe.ts:443`) (**P1**).

**Caller chain.** `invokeTool('fertilise_field')` schema; `get_observation` → `buildObservation` → `storageCondition` (`observe.ts:443`).

**Fix.** Accept `rateLbPerAcre` as an alias in the schema; add `quantity`/`unit` to `storageCondition.lots` or an `inventorySummary` block in `buildObservation`.

---

## F9 — Info — Year-scale seed-1 artifact cannot verify the quantity invariant

**Finding.** `docs/reference/scripted-year-baseline.json` seed 1 completes 365 days but records `harvestedCropLots: 0` and no safe-integer/quantity summary. A full live 365-day dispatcher walk was not run in this environment (≈10 s+ per simulated day), so year-scale evidence for the quantity half of the lens is absent.

**Fix.** Extend the reference-year output with a quantity-integrity summary (non-integer lot count, max fractional part, exempt-unit breakdown) and add a CI scenario that harvests and grades at least one lot so the fractional path is exercised at year scale.

---

## Notes

- No defect found in the money safe-integer chain: `postLedgerEntry` / `validatePostingEntries` and the hub enforce it (P4, P4b, P6).
- Over-sale and over-application are refused with no negative state write (P9).
- Prior report contents were replaced from the current tree; `prior/` and `probes/` (if present) were left untouched.


---

## Implementation status (2026-12-31)

All nine findings were re-checked against the current tree, fixed at the root cause, and verified with targeted tests/probes. Only pre-existing unrelated test failures remain (listed in verification.md).

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | Critical | Implemented and verified | `src/farmbench/engine/state/invariants.ts` (`isFractionalInventoryUnit` removed; `assertNonNegative` treats every inventory quantity as an integer); `lat.md/core-primitives.md`, `lat.md/invariants.md` | `safe-integer-quantity.test.ts` "invariant hub rejects fractional mass and volume lot quantities"; fertilise probe (4506 lb); post-harvest probe (824/169 cwt); 2-day walk clean |
| F2 | High | Implemented and verified | `src/farmbench/engine/storage-logistics.ts` (`consumeInventoryQuantity`), `src/farmbench/engine/crop-operations.ts` (`consumeFertilizerInventory`), `src/farmbench/engine/postharvest.ts` (`processHarvestLot`), `src/farmbench/engine/markets.ts` (`assertSaleAmounts` now guards all units) | `safe-integer-quantity.test.ts` "consumeInventoryQuantity rejects a fractional settlement quantity"; markets/fertilise probes |
| F3 | High | Implemented and verified | `src/farmbench/engine/state/invariants.ts` imports `assertSafeInteger` and calls it in `assertNonNegative` | hub regressions in `safe-integer-quantity.test.ts`; `bun run biome check` clean |
| F4 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-orders.ts` (`requestedQuantityLb = Math.round(rateValue * acres)`, `reservedInventoryQuantity` rounds per order), `src/farmbench/engine/crop-operations.ts` (`quantityLb = Math.round(...)`), `src/farmbench/engine/crop-zone-commit.ts` (`required = Math.round(...)`) | fertilise probe: rate 12.345 lb/ac on 40 ac leaves 4506 lb (was 4506.2); `safe-integer-quantity.test.ts` fertilise test |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/postharvest.ts` (`kgToLotUnit` rounds mass units; `processHarvestLot` clamps consumed/kept units to capacity and lot) | `tests/unit/engine/v3-w1c-fixes.test.ts` "post-harvest grading rounds lots…" now passes (previously failed); cwt probe; `safe-integer-quantity.test.ts` |
| F6 | Low | Implemented and verified | `src/farmbench/engine/postharvest.ts` (`remaining` clamped at 1e-9; ledger posting skipped when `costCents === 0 && premiumCents === 0`) | post-harvest probe: second pass on a used-out line returns `CAPACITY_EXCEEDED` instead of `HARNESS_ERROR`; `safe-integer-quantity.test.ts` |
| F7 | Low | Implemented (documented) | `lat.md/core-primitives.md` documents `applyRatioHalfEven`, `allocateMoney`, `fromScaledInteger` as public API helpers, not engine write-path guards | `lat check` (no new errors in edited sections); static caller check unchanged (`public/core.ts` + tests only) |
| F8 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` (`storageCondition.lots` adds `productId`, `quantity`, `unit`, `valueCents`); alias `rateLbPerAcre` verified already wired in `registry-work-orders.ts` / `input-schema-fallbacks.ts` | `safe-integer-quantity.test.ts` observation + alias assertions; fertilise probe alias `QUEUED` |
| F9 | Info | Implemented (artifact not regenerated) | `src/farmbench/runner/scripted.ts` (`QuantityIntegritySummary`, `quantityIntegritySummary`); `scripts/reference-year-common.ts` and `scripts/check-reference-year.ts` attempt rows; schema field optional so the committed artifact still validates | `safe-integer-quantity` type surface; committed `docs/reference/scripted-year-baseline.json` is stale-but-valid (optional field) and was **not** regenerated per environment limits |

### Intentional behavior changes

- **Inventory quantities are now whole units in every unit, including mass/volume.** Previously `kg`, `lb`, `cwt`, `short_ton`, `tonne` and `L` lots could hold fractional quantities. Any public path that used to leave fractions now rounds (post-harvest, fertiliser) or rejects a fractional settlement/sale (`consumeInventoryQuantity`, `assertSaleAmounts`). This invalidates the previous golden/reference hashes only for runs that perform post-harvest grading or fractional fertiliser application; the committed reference artifacts were intentionally not regenerated.
- **`fertilise_field` stores the unrounded rate but reserves/applies a rounded total** (`Math.round(rate * acres)`), so the persisted reservation now matches the consumed quantity exactly.
- **Residual capacity at the end of a post-harvest day now reports `CAPACITY_EXCEEDED`** instead of crashing with a zero-cost ledger posting.

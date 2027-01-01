# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, plus fixed-seed (`--seed 1`) runtime probes executed with Bun 1.5.0.

## Evidence classes

| Class | Meaning |
|---|---|
| `lat.md` | Claim read in the cited design doc. |
| `source-verified` | Symbol traced in current source, including its live-caller chain. |
| `runtime-probed` | Executed under seed 1 through `createRun` → `createSession` → `invokeTool`. |
| `committed-reference` | Checked a committed seed-1 artifact. |

## Design-doc anchors (read first, non-test docs only)

| Reference | Resolved | Key claim |
|---|---|---|
| `lat.md/core-primitives.md#Money and rounding` | yes | money integer cents; `assertSafeInteger` guards range; physical quantities pass `assertNonNegativeInteger`; `toScaledInteger` round-trips through safe integers |
| `lat.md/core-primitives.md#Units` | yes | `hundredweightsToKilograms` etc. back conversions |
| `lat.md/invariants.md#Invariant hub` | yes | hub runs non-negative safe-integer sweeps |
| `lat.md/finance.md` | yes | `postLedgerEntry` validates and balances postings |
| `lat.md/engine-support.md` | yes | effect/command commit calls `assertStateInvariants` |

## Source anchors

| Anchor | File | Line | Live caller chain |
|---|---|---|---|
| `assertSafeInteger` | `src/farmbench/core/money.ts` | 15 | `moneyFromCents`, `addSafeIntegers`, `roundHalfEvenRatio`, `applyRatioHalfEven` (money.ts); `toScaledInteger` / `fromScaledInteger` (units.ts); `assertNonNegativeInteger` (money.ts). **0 references in `engine/state/invariants.ts`. 32 textual occurrences in `src/`.** |
| `assertNonNegativeInteger` | `src/farmbench/core/money.ts` | 27 | one production caller: `assertSaleAmounts` (`src/farmbench/engine/markets.ts:1171`); exported via `public/core.ts`. |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | 256 | called from commit/phase-boundary paths (e.g. `applyEffects`); calls `assertNonNegative` (line 1702). |
| `buildObservation` | `src/farmbench/engine/observe.ts` | 5509 | `get_observation` tool (`observe.ts:328`). |
| `get_inventory` tool | `src/farmbench/tools/registry/observe.ts` | 478 | phase `*`; returns `state.inventory` array directly. |
| `lotQuantityKg` / `kgToLotUnit` | `src/farmbench/engine/postharvest.ts` | 230 / 266 | sole caller family is `processHarvestLot` (`postharvest.ts:508`). |
| `processHarvestLot` | `src/farmbench/engine/postharvest.ts` | 508 | `process_harvest_lot` tool. |
| `applyFertilizerWorkOrder` | `src/farmbench/engine/crop-operations.ts` | 528 | work-order completion path; computes `quantityLb = rateLbPerAcre * order.acres` (line 554), calls `consumeFertilizerInventory` (line 798). |
| `createFertilizerWorkOrder` | `src/farmbench/tools/registry-work-orders.ts` | 1407 | `fertilise_field` tool; stores `rateLbPerAcre` unrounded; `requestedQuantityLb = rateValue * acres` (line 1811). |
| `assertSaleAmounts` | `src/farmbench/engine/markets.ts` | 1162 | called by `sellSpotLot` (line 951); exempts `kg`/`lb`/`L` from integer requirement. |
| `consumeInventoryQuantity` | `src/farmbench/engine/storage-logistics.ts` | 1036 | storage/logistics consumers. |
| `postLedgerEntry` / `validatePostingEntries` | `src/farmbench/engine/ledger.ts` | 150 / 664 | every posting path; rejects non-safe/≤0 amounts and unbalanced postings. |
| `isFractionalInventoryUnit` | `src/farmbench/engine/state/invariants.ts` | 1693 | called by `assertNonNegative` (line 1702); exempts `CANONICAL_UNITS.mass`, `CANONICAL_UNITS.volume`, and `'t'`. |
| `toScaledInteger` / `fromScaledInteger` | `src/farmbench/core/units.ts` | 185 / 199 | `toScaledInteger`: `compliance.ts:72`, `marketing-contracts.ts:1399`. `fromScaledInteger`: no production caller outside `units.ts`/`public/core.ts` (tests only). |
| `applyRatioHalfEven` / `allocateMoney` / `roundHalfEvenRatio` / `moneyFromCents` | `src/farmbench/core/money.ts` | 74 / 95 / 49 / 10 | money helpers: `moneyFromCents` is called by `allocateMoney`; `roundHalfEvenRatio` by `applyRatioHalfEven`; **`applyRatioHalfEven` and `allocateMoney` have no engine caller beyond `public/core.ts` and tests.** |

## Probe log (seed 1, `--seed 1`)

Scripts live in `/tmp/safeint-probes/` (not committed). Every run uses the public dispatcher.

| ID | Script | Command / operation | Observed result |
|---|---|---|---|
| P1 | `probe-01-orientation.seed1.ts` | `get_observation`, `get_inventory`, `get_finance` on opening seed-1 state | `get_inventory` OK: 4 lots with `quantity`+`unit`+`valueCents` (diesel 1000 L, layer-ration 2000 kg, straw-bedding 1000 kg, spare-parts 1 lot). `get_observation` OK: 62 keys incl. `cashCents`, `finance`; no inventory quantity/unit (`storageCondition.lots` has only `lotId`/`moisturePct`/`condition`). `get_finance` OK: cashCents 10000000. |
| P2 | `probe-02-unit-conversion.seed1.ts` | unit helpers | `hundredweightsToKilograms(1)=45.359237`, `shortTonsToKilograms(1)=907.18474`, `tonnesToKilograms(0.1)=100`, `kgToLotUnit(100,'cwt')=2.2046226218487757`, `lotQuantityKg('cwt',3)=136.077711`, `lotQuantityKg('short_ton',2)=1814.36948`, `poundsToKilograms(3)=1.3607771100000001`, `bushelsToKilograms('corn',1)=25.40117272`; all non-integer except the 0.1 tonne case. `toScaledInteger(45.359237,1)=45`; `assertSafeInteger(45.359237)` throws. |
| P3 | `probe-03-rate-application.seed1.ts` | `fertilise_field` with `rate_lb_ac=12.345` on F-001 (40 ac) + `applyFertilizerWorkOrder` | Tool QUEUED WO-001 storing `rateLbPerAcre: 12.345`; lot L-FERT 5000 lb → **4506.2 lb** (`isSafeInteger: false`); `assertStateInvariants` PASS. Passing `rateLbPerAcre` instead returns `VALIDATION_ERROR` (needs `rate_lb_ac` or `rateLbPerAc`). |
| P4 | `probe-04-money-postings.seed1.ts`, `probe-04b-sale.seed1.ts` | `postLedgerEntry` edge cases + live `sell_spot` 100 bu corn | Fractional 100.5, negative −100, unsafe 2^53, unbalanced 100/99 all rejected. `moneyFromCents(1.5)` rejected. Live sale OK: cashCents 10045885 (safe int); postings cash debit 46000/crop_sales credit 46000 and marketing 115/cash 115, all safe ints; hub PASS. |
| P5 | `probe-05-guard-invocation.seed1.ts` | direct guard calls | `assertSafeInteger(1.5)` reject; `assertSafeInteger(-1)` accept; `assertSafeInteger(2^53)` reject; `assertNonNegativeInteger(1.5 / −1 / 2^53)` all reject; `addSafeIntegers(2^53, 2)` reject. |
| P6 | `probe-06-hub-assertion.seed1.ts` | `assertStateInvariants` on mutated seed-1 state | **PASS** for fractional `kg`, `cwt`, `short_ton`, `tonne`, `L`; REJECT for fractional `bu` and `lot`; REJECT negative `kg`; REJECT unsafe `kg`; REJECT fractional/unsafe `cashCents`; REJECT negative `debtCents`. |
| P7 | `probe-07c-two-days.seed1.ts` | 2-day walk: `end_phase` ×3 then `end_day`, twice | 8 ticks (days 1→3): zero fractional inventory quantities, zero negatives, zero non-safe-int money values; cash 10000000 → 9857697. After night close phase is `reflection`; `end_phase` there is `PHASE_NOT_ALLOWED`, `end_day` advances to next morning. |
| P8 | `probe-08-fractional-lot.seed1.ts` | `build_postharvest_line` (`grader_sizer`) + `process_harvest_lot` on a 100 cwt lot | 100 cwt lot fully processed → 96 cwt graded (safe int); hub PASS. |
| P8b | `probe-08b-fractional-lot.seed1.ts` | 1000 cwt partial (8000 kg/day capacity) + 10 kg lot | **1000 cwt partial → raw lot `823.6301902520979 cwt`, graded `169.31501735798597 cwt`; hub PASS.** A standalone 10 kg lot processes OK (cost 130). After the partial pass consumed `7999.999999999999` kg, processing the 10 kg lot on the same line threw `HARNESS_ERROR: ledger entry amount must be a positive safe integer` (residual capacity 1e-12 → `costCents` 0). |
| P9 | `probe-09-overdraw.seed1.ts` | over-sale 101 bu of 100; over-apply 4000 lb vs 100 lb available | Both refused: `INVALID_SALE` "insufficient corn inventory"; `INSUFFICIENT_INVENTORY` (availableQuantityLb 100). Inventory unchanged — no negative could be stored. |

## Committed seed-1 reference artifacts

| Artifact | Check |
|---|---|
| `docs/reference/scripted-year-baseline.json` | seed `1`, `days: 365`, `outcome: completed`, `openingNavCents 35110638`, `terminalNavCents 12064668`, `harvestedCropLots: 0`, `finalHash 362bcd64…`. Contains **no** safe-integer or fractional-quantity evidence keys. |
| `realism/bench/bench.json` | seed `1`, 1460 ticks, finalStateHash `a8713b8e…`; no quantity-integrity evidence. |

## Limitations

- **No live 365-day dispatcher walk.** In this environment a simulated day costs ~10 s+ (create + ticks + invariant hash), so the long-season evidence is: (a) a fixed-seed 2-day live walk (P7) and (b) the committed seed-1 365-day reference artifact. Neither records per-lot quantity safe-integer assertions; the committed artifact reports `harvestedCropLots: 0`, so it could not have exercised the post-harvest fractional path.
- Runtime probes used direct engine calls (e.g. `applyFertilizerWorkOrder` after the tool created the work order) where a full multi-day work-order completion would have been slow; the tool-surface inputs were still exercised via `invokeTool`.
- Caller counts were taken from `rg` over `src/farmbench` (test files excluded).

## Summary

- Source anchors checked: 15; missing: 0.
- Design-doc anchors unresolved: 0.
- Runtime probes: 11; all reproducible with seed 1.
- Zero-caller published guards/helpers: 2 (`applyRatioHalfEven`, `allocateMoney`), plus `fromScaledInteger` (no production caller).


---

## Post-implementation verification (2026-12-31)

Commands run after the fixes, with exact results:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/safe-integer-quantity.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/engine/v3-w1c-fixes.test.ts -t "post-harvest grading rounds"` | 1 pass, 0 fail (previously failed) |
| `bun test tests/unit/engine/v3-w1c-fixes.test.ts` | 7 pass, 7 pre-existing unrelated fails |
| `bun test tests/unit/engine/invariants.test.ts tests/unit/engine/postharvest-don-sample-grade.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/harvest.test.ts tests/unit/engine/graded-lot-expiry.test.ts` | 15 pass, 1 pre-existing unrelated fail (`EXPIRED_PRODUCT` vs `UNIT_MISMATCH`) |
| `bun test tests/unit/engine/storage-move-unit.test.ts tests/unit/engine/storage-transaction-depth.test.ts tests/unit/engine/value-added-processing.test.ts tests/unit/engine/enh-storage-quality-cascade.test.ts` | 21 pass, 4 pre-existing unrelated fails |
| `bun test tests/unit/runner/fertilizer-work-orders.test.ts` | 1 fail, pre-existing clock fixture mismatch (`state clock tick/day/phase dimensions disagree`) |
| `bun /tmp/probe-fertilise.ts` | `fertilise QUEUED`; lot L-FERT remaining `4506` (safe int); `assertStateInvariants` PASS; `rateLbPerAcre` alias QUEUED |
| `bun /tmp/probe-postharvest.ts` | `raw 824 cwt` / `graded 169 cwt` (both safe ints); hub PASS; second pass `CAPACITY_EXCEEDED` |
| `bun /tmp/probe-walk.ts` | 2-day seed-1 walk: `bad= 0`, 0 fractional lots |
| `bunx biome check <11 touched source/script files + new test>` | 0 errors (warnings only) |
| `bunx lat check` | 265 pre-existing errors; no errors reported for `core-primitives` / `invariants` edited sections or the new test spec |

### Pre-existing failures note

The failing tests listed above fail for reasons outside this report's scope (clock fixture mismatch in `stateAt`, value-added duplicate/capacity ordering, expiry unit mismatch). They were not introduced by these fixes; the only test that flipped from fail to pass is the post-harvest rounding regression.

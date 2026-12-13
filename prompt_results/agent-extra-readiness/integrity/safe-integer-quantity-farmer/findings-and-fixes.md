# Findings and fixes (ranked)

Counts: **Critical 0, High 1, Medium 3, Low 1.** All findings are source-verified (file:line + live-caller chain); runtime was **not re-probed**.

## S-01 (High) Post-harvest processing stores fractional lot quantities, so a legal tool call always trips the hub

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/postharvest.ts#kgToLotUnit` (251-286), `#lotQuantityKg` (215-248), `#processHarvestLot` (433-660; `consumedUnits` 503-510, `keptUnits` 539-541, `gradedLot.quantity` 584, `rawLot.quantity` 603-606); tool caller `src/farmbench/tools/registry/crop-animal-expansion.ts#process_harvest_lot` (105-130); rejection `src/farmbench/engine/state/invariants.ts#assertNonNegative` (1459-1462, 1519-1525), dispatcher commit `runner/dispatcher.ts:1538-1554`.
- Why: `kgToLotUnit` returns unrounded floats for `lb`, `cwt`, `t`, `tonne` (`postharvest.ts:258-269`) and `targetKeptKg` is fractional for every non-flower line because `trimLossPct` is non-zero (`POSTHARVEST_LINES`, `:45-101`). The graded lot and the raw remainder are written with those floats. The hub requires `inventory.<id>.quantity` to be a non-negative safe integer, so the dispatcher rejects `process_harvest_lot` with `VALIDATION_ERROR`/`INVARIANT_VIOLATION` for typical inputs (100 lb → 97.00000000000001). The action is exposed, reachable and legal, but cannot commit.
- Exact fix: make `kgToLotUnit` integer-valued for every unit (floor like the bushel/flower branches), or round `consumedUnits`/`keptUnits` once at the storage boundary and recompute kg from the rounded units; assert `assertNonNegativeInteger` on every quantity written to `InventoryLotState.quantity`.
- Regression: positive - for each unit (`kg`, `lb`, `cwt`, `t`, `bu`) and a non-multiple quantity, `processHarvestLot` returns `ok: true` with integer graded and raw quantities summing to the input; negative - the hub still accepts the resulting state.

## S-02 (Medium) Per-acre application stores an unrounded inventory remainder

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-operations.ts#consumeFertilizerInventory` (804-849), caller at `:557`; contrast `src/farmbench/engine/compliance.ts:65-77`.
- Why: `quantityLb = rateLbPerAcre * order.acres` is not rounded, and the remainder `lot.quantity - quantityTaken` is written without an integer check (`:833-838`). Fractional rates or zone acreage (work-order acres are exempt from the safe-integer sweep) leave fractional inventory; the hub rejects at commit, failing the work-order completion. The compliance projection rounds the same product with `toScaledInteger`, so the two views disagree.
- Exact fix: round the product once with `toScaledInteger(raw, 1, ...)` and use the same number for reservation, consumption and the compliance view; guard the remainder with `assertNonNegativeInteger`.
- Regression: positive - a fractional rate/acre application leaves integer quantities and reconciles with the compliance view; negative - a whole-number application is unchanged.

## S-03 (Medium) The shared inventory consumers accept and store non-integer quantities; the quantity guard is nearly unused

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (885-930); `src/farmbench/core/money.ts#assertNonNegativeInteger` (34-40) and `#assertSafeInteger` (22-27); sole production caller `markets.ts:1154`; public re-export `public/core.ts:76`.
- Why: the settlement helper checks only finite-positive, not integer, and stores `candidate.quantity - take`. Callers (sales, forage, flower, perennial, value-added, specialty markets) can pass fractional quantities from kg/lb conversions. The documented "validates a non-negative integer physical quantity before it is written into farm state" guard is used in one place.
- Exact fix: call `assertNonNegativeInteger(quantity, 'settlement quantity')` and the same on the remainder inside `consumeInventoryQuantity`; fix callers to pass integers.
- Regression: positive - a fractional settlement quantity throws `RangeError` at the helper, not a later hub `TypeError`; negative - integer sales settle unchanged.

## S-04 (Medium) The hub's money/quantity sweep is a partial allowlist

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants.ts#assertNonNegative` (1419-1558).
- Why: it scans a hand-maintained set of fields and omits many money-bearing seams (labour wages payable, contract `receivableCents`, insurance premium/settled, market/option margin and premium, herd weight/age, structure/machine condition counters, posting entry amounts). The documented guarantee "checks every quantity and money field" is therefore not met, and a new seam is silently unswept.
- Exact fix: derive the sweep from a registry of money/quantity paths (or the state type), add the missing seams, and use finite-aware predicates in domain validators.
- Regression: positive - each newly added seam rejects `NaN`, `-1` and `2^53`; negative - the opening state passes.

## S-05 (Low) `lotQuantityKg` accepts a fractional `kg` quantity

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/postharvest.ts#lotQuantityKg` (215-248, `kg` branch 221-222).
- Why: the `kg` branch returns the quantity unchanged; every other branch either converts or rejects, so a fractional kg lot passes the converter and fails only later at the hub.
- Exact fix: require `Number.isSafeInteger(quantity)` in the `kg` branch (consistent with the `bu` branch's integer requirement).
- Regression: positive - a fractional kg lot returns `undefined`; negative - an integer kg lot converts unchanged.

## Verified strengths (no finding)

- Inventory `quantity` and `valueCents`, cash, debt, loans, obligations and ledger totals are swept as non-negative safe integers (`invariants.ts:1419-1558`), and cash is separately required to be a safe integer (`:1533-1535`).
- Ledger entry amounts are positive safe integers at the writer (`ledger.ts:604-623`), and account totals assert safety on update (`:198-199`).
- `toScaledInteger` rounds half-even and asserts safety (`units.ts:191-205`).
- The dispatcher aborts a non-conforming candidate state (`dispatcher.ts:1538-1554`).

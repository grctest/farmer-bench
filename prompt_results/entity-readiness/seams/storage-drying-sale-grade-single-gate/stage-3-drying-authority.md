# Stage 3: Drying authority

Verdict: **Fully functional** · Evidence class: **source-verified** (static; no runtime probe)

## Persona / evidence frame

Seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). No runtime observation is claimed.

## Complete trace

| Aspect | Current-source evidence | Exact source symbol |
|---|---|---|
| Public tool | `manage_storage` `action: 'dry_batch'` (alias `dry`), plus `aerate`; Night dryer controller in automation. | `src/farmbench/tools/registry/storage.ts:2112` (`'dry_batch'`), `:2385-2389`; `src/farmbench/engine/automation-effects.ts:691`, `:722` |
| Handler | `dry_batch` plans a bounded batch (capacity/rate/fuel), calls `dryGrainLot`, then posts fuel and commercial fee behind one once-key; partial-pass overflow is merged once. | `src/farmbench/tools/registry/storage.ts:1310`, `:1485`, `:1562-1630` |
| Mutation | `dryGrainLot` conserves dry matter, writes a bounded moisture reduction, regrades by moisture, resets the loss share and wet clock, drops stale aeration equilibrium, and accumulates `dryingFeePaidCents`. | `src/farmbench/engine/drying.ts#dryGrainLot` (`:788-909`); `#estimateDrying` (`:460`); `#grainGradeAfterDrying` |
| Night caller | No Night dry is forced; the agent initiates `dry_batch`. Automation effects can dry as a capacity action through the same engine helper. | `src/farmbench/engine/automation-effects.ts:691`, `:722`; `storage.ts:2385` |
| Observation | Batch record carries start/target moisture, hours, fuel, status and cost; storage status publishes grain temperature and risk. | `src/farmbench/engine/drying.ts#recordFinishedDryingBatch` (`:309`); `src/farmbench/engine/drying.ts#planDryerBatch` (`:1095`) |
| Ledger effect | Fuel and commercial drying fee post once per batch via `dryerBatchOnceKey(batchId)` and its `:fee` mirror. | `src/farmbench/engine/drying.ts#dryerBatchOnceKey` (`:93`), `:102`; `storage.ts:1563-1569` |
| Exact source symbol | `dryGrainLot(lot, targetMoisturePct, rateCentsPerBu, dryingTempC?)` — single writer of a moisture change, capped at `MAX_DRYER_BUSHELS_PER_CALL`. | `src/farmbench/engine/drying.ts:788`, `:379` |

## Gate matrix

| Gate | Status | Evidence | Symbol |
|---|---|---|---|
| Exposed | Pass | `dry_batch` / `dry` action is registered with a schema | `storage.ts:2112`, `:2385` |
| Reachable | Pass | Requires a wet `bu` lot, dryer capacity, fuel and cash; `planDryerBatch` derives feasibility from state | `drying.ts#planDryerBatch` (`:1095`); `storage.ts:1310` |
| Executed | Pass | `dry_batch` handler calls `dryGrainLot` and posts the ledger once | `storage.ts:1310`, `:1562-1569` |
| Effective | Pass | Bounded moisture drop, dry-matter conservation, grade re-grade, loss/wet-clock reset; bushel-only gate refuses ornamental bunches | `drying.ts:788-909`; `bushelOnlyLotBlock` at `:801` |
| Observable and recoverable | Pass | Start/target moisture, hours, fuel and cost returned; heat-damage and partial-pass overflow are disclosed | `drying.ts#recordFinishedDryingBatch`; `storage.ts:1571-1630` |
| Settled and durable | Pass | Fuel/fee post once per batch; `dryingFeePaidCents` persists on the lot across the year boundary via `crop-haul.ts` lot transfer. | `drying.ts:818-823`, `:866`; `crop-haul.ts:657-659` |
| Repeatable and economical | Pass | A second charge for the same batch is blocked by the once-key; a no-op dry (already at target) leaves loss untouched; heat damage applies only to accepted bushels on a partial pass. | `drying.ts#dryerBatchOnceKey`; `:824-828`, `:1571-1601` |

## Trace notes

- **Source-verified:** `dryGrainLot` refuses non-bushel / ornamental lots with the shared `bushelOnlyLotBlock`, so a bunch cannot be dried as if it were a bushel (`drying.ts:798-807`).
- **Source-verified:** a moisture-removing batch resets the persisted `storageLossPct` and the `moisturePct` copy, clears the wet clock and drops the stale aeration target — so downstream decay reads cannot keep pricing a condition the dryer fixed (`drying.ts:824-852`).
- **Source-verified:** `dryingFeePaidCents` accumulates on the lot; this is the record the elevator outlet later credits (see stage 5 / F-02). It is written by the single drying writer, not by a caller.

## Findings

None at the drying mutation itself. The *credit* of `dryingFeePaidCents` at settlement is stage 5 / **F-02**.

## Resolved since prior audit

- `dryGrainLot` still charges once per batch and writes a bounded moisture reduction — re-verified at `drying.ts:788-909` with the once-key at `:93`. Not re-reported as open.

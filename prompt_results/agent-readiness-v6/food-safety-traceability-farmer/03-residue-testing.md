# Stage 3 - Residue testing

Planned season: seed `1`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days /
1,460 ticks. No run was executed.

## Stage verdict

**Partially functional.** The read-only safety status is separate from the seeded buyer test, the
test is lot-stable and replay-stable, and a failure rejects the sale, posts a once-keyed fine,
records a violation and docks buyer standing. But a failed result is permanent with no recovery
path, a retry keeps docking standing, and the preview tools do not reproduce the sale gate's
withdrawal decision.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler and engine read | Persisted state | Observation | Ledger / NAV | Exact source symbol | Evidence class | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_food_safety_status` | observe, `*`, read-only | status projection, no draw | - | yes | none | `w3-read-tools.ts#foodSafetyStatusTool` | source-verified | Pass |
| Exposed | `get_residue_status` | observe, order 75.3, `*`, read-only | `residueTestAcrossLots` with origin/sourceHerdId only | - | yes | none | `src/farmbench/tools/registry/quotes.ts#getResidueStatus` | source-verified | **Partial** |
| Exposed | `run_residue_test` | observe, order 63.71, `M/A/E`, hand-written closed schema (`lotId`, `productId`, `testKind`, `sampleId`) | gate then seeded screen, fee 1,500c | stamps `lot.residueTestResult` | result returned | fee to `professional_fees`, optional 30,000c fine | `src/farmbench/tools/registry/food-safety-residue-lab.ts#runResidueTest` | source-verified | Pass |
| Exposed | `cancel_residue_test` | observe, order 63.72, `M/A/E` | refuses to erase a completed result (`ALREADY_TESTED`) | - | - | - | `food-safety-residue-lab.ts#cancelResidueTest` | source-verified | Pass |
| Reachable | buyer test embedded in `sell_product` | markets, order 52, `M/A/E`, livestock-gated (or value-added inventory) | `residueTestAcrossLots` then `withPersistedResidueResults` then `sellLivestockProduct` | persists results on every saleable lot | residue rows on success | fine/standing on failure | `src/farmbench/tools/registry/markets.ts` lines 1046-1081 | source-verified | Pass |
| Executed | lot-stable seeded outcome | `stableCoordinate = rngPhaseCoordinate(0,'stable',kind, productId:lotId)` on the `events` stream, day 0 | `residueTestOutcome` | persisted result short-circuits (`persisted.tested === true`) | - | - | `src/farmbench/engine/food-safety.ts#residueTestOutcome` | source-verified | Pass |
| Effective | withdrawal raises risk | `WITHDRAWAL_RESIDUE_RISK = 0.65` | per-lot probe where lineage is complete, aggregate otherwise | - | riskPct | - | `residueTestOutcome`, `lotWithdrawalProbe` | source-verified | **Partial** (H-37-1) |
| Effective | untraceable foreign-matter risk | `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2` | `traceable === false` | - | riskPct | - | `residueTestOutcome` | source-verified | Pass |
| Effective | fine once per product/lot/year | `residueFineOnceKey(productId:lotId:year)` | ledger once key + persisted marker | `marketSalePaths.residueFinePosted` | fineKey | `fines` debit / `cash` credit | `src/farmbench/tools/livestock/registry-livestock-sales.ts#residueFineOnceKey` | source-verified | Pass |
| Effective | buyer standing | read from `marketSalePaths.counterpartyStanding.livestock_buyer`, then `-10` on **every** failed attempt | - | persists even though the sale failed | returned | - | `registry-livestock-sales.ts` lines 821-910 | source-verified | **Partial** |
| Observable | rejection is specific | `RESIDUE_REJECTED` with reason, risk, failed lot ids, fineKey, lotId | - | - | yes | - | as above | source-verified | Pass |
| Recoverable | after a failure | `cancel_residue_test` cannot clear; no disposal accepts a residue-failed raw lot; `disposeRefusedLot` only checks grade/hold/quarantine | - | result stays | enabling tool is only `get_food_safety_status` | book value stays in inventory NAV; only -500c bucket | `food-safety.ts#disposeRefusedLot`, `scoring.ts#environmentalQualityBreakdown` | source-verified | **Fail** |
| Settled | fine / violation durable | ledger posting + `recordViolation` | - | yes | - | yes | `src/farmbench/engine/compliance.ts#recordViolation` | source-verified | Pass |
| Economical | fine exposure | posted only when `cashCents >= fineCents` | no payable accrual on a shortfall | - | - | fine escapes entirely | `runResidueTest` lines 316-337; `sellLivestockProduct` line 838 | source-verified | **Partial** |

## Trace narrative

1. At collection the raw product lot is minted with `origin.herdId` and a book value; no residue
   result exists yet.
2. `sell_product` (the buyer-test surface) filters saleable lots, runs
   `residueTestAcrossLots`, and persists the per-lot outcomes with `withPersistedResidueResults`
   **before** calling the sale handler.
3. `residueTestAcrossLots` draws once per `productId:lotId` coordinate, pricing withdrawal risk
   from `lotWithdrawalProbe` when lineage is complete and from the aggregate species fallback
   otherwise, plus 20% foreign-matter risk when the lot is untraceable.
4. A failure returns `RESIDUE_REJECTED`, posts one once-keyed fine when cash covers it, records a
   violation and lowers `livestock_buyer` standing by 10. The sale does not move inventory.
5. `run_residue_test` is the paid lab path: it refuses during a withdrawal/quarantine/hold, then
   persists the same seeded result for 1,500c. `cancel_residue_test` explicitly keeps it.
6. Every later outlet that reads `lot.residueTestResult` replays the failure forever.

## Defects found in this stage

### FS-37-03 - residue failure has no recovery path

`residueTestOutcome` returns a persisted result unconditionally, `cancel_residue_test` refuses to
clear it, and no disposal or regrade path accepts a raw residue-failed lot. The lot stays in
inventory at book value (NAV keeps it) with only a capped -500c residue bucket, and it is blocked at
cash, donation, neighbour and feed outlets. Retrying a sale docks buyer standing another 10 each
time. Severity: High (unrecoverable state plus NAV distortion plus destructive retry).

### FS-37-10 - `sell_product` tests and fines before the structural gate

The wrapper persists the residue outcome and posts the fine before `sellLivestockProduct` checks
standstill, quarantine, clinical sickness, traceability or withdrawal. A lot that cannot legally be
sold can still be fined, permanently stamped failed, and docked standing. The `sellLivestockProduct`
path alone orders gate-before-test. Severity: Medium.

### FS-37-11 - preview tools disagree with the sale gate

`get_residue_status` claims to use "the same engine test as a sale" but resolves source herd ids
only from `origin.herdId`/`sourceHerdId` (not the `processedFromLotId` chain) and passes no per-lot
withdrawal callback. `get_food_safety_status` passes no source herd ids at all. Both can report no
withdrawal where the sale gate (which uses `lotWithdrawalProbe`) reports an active one. Severity:
Medium. Root cause shared with H-37-1.

### FS-37-12 - residue fines escape when cash is short

Both the lab and the sale post the 30,000c fine only when `cashCents >= fineCents`; otherwise the
fine is silently dropped (the violation is still recorded). Other liabilities in the engine accrue
to `accounts_payable`. Severity: Medium.

### FS-37-13 - `testKind` selects nothing

`run_residue_test` advertises `antibiotic-screen` or `foreign-matter`, but `residueTestOutcome`
always evaluates both draws and ignores the kind; the same 1,500c buys an identical result. Severity:
Low.

## Runtime status

Not re-probed. Draw stability, fine idempotency and persisted-result replay are source-verified
only.

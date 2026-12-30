# Stage 5 — Payment and provenance

## Claim under audit

A single state-derived share posts after the documented lag; any divergence
between the tool rate and the calibrated band is a finding, not a silent
reconciliation.

## End-to-end trace

| Step | Evidence |
|---|---|
| Public tool | `apply_grant` (`programId: 'eqip'`) → `get_programs` / `get_upcoming_obligations` → Night. |
| Handler | `apply_grant` builds `eligibleCostCents` from `resolveEqipCostBasis` (`src/farmbench/tools/registry/programs.ts:402`) and calls `evaluateExtendedProgram` with `stateBoundCostCents` when the cost is state-bound (`:1004`–`1025`). |
| Payment formula | `extendedProgramPaymentCents` (`src/farmbench/engine/programs.ts:655`–`670`): `min(eligibleCostCents × costSharePct/100, acres × rateCentsPerAcre)`; `stateBoundCostCents` overrides `eligibleCostCents` for the share. Pool cap: `poolRemainingCents = 45_000_000`; `min(requested, pool)`. |
| State-bound record | On `OK`: `applications += eqip:<field>:<practice>:<year>`; `funds[eqip_paid:<year>:<field>:<practice>] = 1`; `funds.eqip` decremented (`programs.ts:1049`–`1070`). |
| Scheduling | `scheduled += { kind: 'grant_payment', id: GRANT-<year>-<day>-<n>, dueDay, dueYearIndex, amountCents, productId: 'eqip', quantity: acres }`; `dueDayRaw = applicationDay + paymentLagDays` (lag = `CALIBRATED_PROGRAMS.eqip.reimbursementLagMinDays` = **60**). |
| Ledger at apply | `receivables` debit / `gov_payments` credit for `decision.paymentCents` (`programs.ts:1060`–`1074`). Cash is unchanged at apply time. |
| Night caller | `grantReceiptsNight` (`src/farmbench/engine/finance/transfers-night.ts:290`), invoked from `finance-system.ts:172`. Each due item posts `cash` debit / `receivables` credit under once key `settlement:grant:<itemId>:<yearIndex>` (`transfers-night.ts:315`–`340`), emits a `GRANT_PAYMENT` notice, and removes the item from `scheduled`. |
| Year boundary | `dueDay` wraps via `((dueDayRaw - 1) % 365) + 1` and `dueYearIndex` advances with `Math.floor((dueDayRaw - 1) / 365)` (`programs.ts:1015`–`1020`), so a late-season claim settles in the next crop year. |
| Observation | `apply_grant` returns `paymentCents`, `dueDay`, `dueYearIndex`, `costSharePct`, `rateCentsPerAcre`, `eligibleCostCents`, `advertisedPaymentCents`, `paymentBasis`, `reimbursementLagDays`, and the cost-basis provenance (`programs.ts:1074`–`1125`). `get_upcoming_obligations` publishes the scheduled item via `scheduledDeadline` (`src/farmbench/engine/observe-alerts.ts:735`–`765`). |
| NAV / durable | `receivables` is included in NAV at par (`src/farmbench/engine/scoring.ts:909`–`910`, `:1007`, `:1172`). The receivable is liquidated to cash on the due day, so the same value moves from receivable to cash without a double count. |
| Primary symbols | `resolveEqipCostBasis`, `eqipWorkOrderCostCents`, `extendedProgramPaymentCents`, `grantReceiptsNight`, `scheduledDeadline`, `CALIBRATED_PROGRAMS`. |

## Provenance facts

- The share is state-derived: `stateBoundCostCents` wins over any caller cost,
  `declaredCostCents` is rejected by the engine when passed, and the live
  registry never reads a caller `eligibleCostCents` for EQIP.
- Cost basis precedence (from `resolveEqipCostBasis`): `state_bound_practice_cost`
  (recorded practice cost), then `work_order_cost` (expense debits on postings
  whose memo names a completed work order on the field), then
  `calibrated_per_acre_fallback` (flagged `costBasisIsFallback: true` and named
  in `costBasisNote`).
- Source arithmetic (illustrative, `source-verified`): for `F-001` (40 ac),
  rate = 3,800 c/ac → cap = 152,000 c; fallback eligible cost = 152,000 c →
  payment = 76,000 c. With a recorded cost of 160,000 c the payment is
  `min(80,000, 152,000) = 80,000 c`; with a recorded cost of 400,000 c the cap
  binds at 152,000 c.

## Divergences found

- **Lag (EQ-01):** the live definition uses `reimbursementLagMinDays` (60), while
  the published band is 60–120 days and `eqipReimbursementLagDays()` returns the
  band midpoint (90). The helper has no live caller (only
  `tests/programs-authority.test.ts`), so the tool quietly pays the optimistic
  band minimum. The per-acre rate is the band midpoint (3,800), so the rate is
  not divergent.
- **Cost basis (EQ-02):** `eqipWorkOrderCostCents` sums every expense debit whose
  memo mentions *any* completed work order on the field (`programs.ts:363`–`383`),
  so unrelated seed/fertilizer/repair expenses on the field can price the 50%
  share. `practiceWorkOrderIds` is likewise all completed work orders, not the
  claimed practice.
- **Allocation (EQ-04):** `allocateExtendedPrograms`
  (`src/farmbench/engine/programs.ts:673`) and the ranked
  `rankProgramApplications` (`calibrated-finance.ts:633`) have no live caller —
  they appear only in public barrels and `api-manifest.json`. The live pool is
  first-come-first-served in apply order, not ranked.
- **Observation (EQ-12):** `get_programs` does not decode EQIP preapprovals,
  per-claim due days or enabling tools; the scheduled deadline is the only
  EQIP-specific surface.
- **Spurious notice (EQ-08):** `compliance-night.ts:140`–`160` filters
  `^(arc_plc|crp|eqip|disaster|cost_share):`, which matches the paid EQIP claim
  marker `eqip:<field>:<practice>:<year>`, so a paid claim keeps producing a
  `PROGRAM_APPLICATION_PENDING` notice every day.
- **Repeatability (EQ-11):** the once-only guard is per
  `(year, field, practice)`; two different practice strings on the same field can
  each claim up to the full field acreage and each reuse the same field-wide
  work-order expense basis.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| 50% share derived from eligible cost, not caller | yes | source-verified |
| Cap at `acres × rateCentsPerAcre` | yes | source-verified |
| Rate equals published band midpoint | yes (3,800) | source-verified |
| Lag equals published band midpoint | **no** — 60 vs band 60–120 / midpoint 90 (EQ-01) | source-verified |
| Single scheduled item, once-only settlement | yes (`settlement:grant` once key) | source-verified |
| Receivable counted in NAV and settled to cash | yes | source-verified |
| Year boundary handled | yes (`dueYearIndex`) | source-verified |
| Duplicate claim for same field/practice/year rejected | yes (`ALREADY_APPLIED`) | source-verified |
| Same practice acre cannot be re-claimed under another practice label | **no** (EQ-11) | source-verified |
| Ranked allocation applied to live claims | **no** (EQ-04) | source-verified |
| Observation publishes preapproval/due/enabling tool for EQIP | **partial** — scheduled deadline yes, EQIP readout no (EQ-12) | source-verified |

## Status

- Evidence class: `source-verified` only. Not re-probed at runtime.
- Outcome: **Partial** — payment is state-derived, once-only and durable across
  the year boundary and NAV; the live lag diverges from the published band and
  the cost basis is over-broad.


# Stage 4 — Worst time to engage and failure consequences

**Stage verdict:** Partially functional.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `run_residue_test`, `sell_product`, `get_residue_status`. |
| Reachable | Pass | A sell attempt always reaches the residue aggregate; the lab is reachable at any `M/A/E`. |
| Executed | Pass | `sellLivestockProduct` evaluates `residueTestAcrossLots` before settlement (`registry-livestock-sales.ts:888-905`). |
| Effective | Partial | Active withdrawal is blocked earlier (`livestockLotWithdrawalBlock`, `:864-882`). A failed persisted screen rejects the sale with `RESIDUE_REJECTED`, posts one once-keyed fine and records a `residue_test` violation (`:921-1000`). However a positive screen is only reachable through a manually persisted failure or an untraceable foreign-matter draw; the normal treated-animal path cannot fail (LAB-H1). |
| Observable / recoverable | Partial | Rejection data carries `reason`, `riskPct`, `fineCents`, `finePosted`, `failedLotIds`, `lotId`, `buyerStanding`; `dispose_residue_failed_lot` is the recovery path. Held lots surface `RESIDUE_HOLD_ACTIVE` which crashes as a harness fault (LAB-C1). |
| Settled / durable | Partial | Fine is posted once per `${productId}:${lotId}:${yearIndex}` when cash covers it; skipped silently when cash is short (**LAB-H2**). |
| Repeatable / economical | Partial | A second failed sale attempt does not repeat the fine; the buyer-standing penalty still repeats (**LAB-M7 / stage 11**). |

## Failure path trace

1. Persisted failure present → `residueTestAcrossLots` sees `passed:false` →
   `failingLot` set.
2. `alreadyPosted = prior.residueFinePosted[fineKey] || hasLedgerOnceKey(fineOnceKey)`.
3. `recordViolation(state, {kind:'residue_test'})` writes an uninspected compliance row.
4. `postOnceKeyedLedgerEntry` debits `fines` and credits `cash` for 30,000c, guarded by
   `rejected.finance.cashCents >= fineCents`.
5. Returns `RESIDUE_REJECTED` with `state.inventory` unchanged (no cash received).

## Gaps

- **LAB-H1**: a treated animal cannot yield the `RESIDUE` failure in the normal flow.
- **LAB-H2**: if cash < 30,000c the fine is dropped. The sale still rejects, so the agent
  has no signal that a liability was cancelled. A later sale (after cash recovers) will
  re-attempt the fine because the marker was not set — but the marker/state pair still
  silently loses the fine today.
- **LAB-M7**: the same failure creates a `residue_test` compliance violation that the
  Night inspection lottery can fine again (`compliance-night.ts:60`).
- **LAB-C1**: a held (not failed) lot returns the unregistered `RESIDUE_HOLD_ACTIVE`
  code, turning a domain refusal into `HARNESS_ERROR` in the dispatcher
  (`dispatcher.ts:1615`).

## Phase-boundary / forgery checks

- Caller `passed/result/outcome` are ignored and echoed (`food-safety-residue-lab.ts:32-43`).
- A persisted result is never cleared by time or phase; the gate reads it at every phase.
- A `lotHoldUntilTick` in the future is enforced through `lotGradeHoldQuarantineBlock`.

## Findings

- **LAB-H1**, **LAB-H2**, **LAB-M7**, **LAB-C1**.

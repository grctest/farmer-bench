# Stage 6 — Monetization, exit and NAV

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F18-01, Medium).

## Scope

Reconcile every revenue path, `retire_enterprise`, structures, decommission/disposal proceeds, obligations and both NAV bases; land-enterprise payments not double-counted as cash plus receivables.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `retire_enterprise` and finance/NAV reads registered once. | `src/farmbench/tools/registry/diversification.ts:621-754`; `finance.ts#financeToolEntries` | source-verified | Pass |
| Reachable | Target presence required for retirement. | `diversification.ts:641-754` | source-verified | Pass |
| Executed | Energy/digester branches remove structures/sites and post cash up to available balance. | `diversification.ts:675-754` | source-verified | Pass |
| Effective | Insufficient-cash retirement clears `energySites` but leaves `accounts_payable` unpaid; state-derived liability readout becomes zero (F18-01). | `diversification.ts:734-746`; `diversified-enterprises.ts#diversifiedDecommissionLiabilityCents:397` | source-verified | Fail (F18-01) |
| Observable / recoverable | `unpaidDecommissionCents` reported in result data but not persisted as state/NAV. | `diversification.ts:745` | source-verified | Partial |
| Settled / durable | Payable/cash postings balanced up to cash; residual obligation not carried after site removal. | `diversification.ts:697-737`; `scoring.ts#computeDetailedNav` | source-verified | Partial |
| Repeatable / economical | Second cycle structurally available; NAV reconciliation not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `retire_enterprise` (`target=energy|digester|livestock|apiary`), NAV/obligation reads.
- **Registration / availability predicate:** target presence.
- **Handler:** energy branch computes liability from `energySites`, pays up to cash (697-716), removes structures/sites (725-737), reports `unpaidDecommissionCents` (745).
- **Engine mutation:** structures/sites cleared; ledger/cash posted up to cash.
- **Scheduler / Night caller:** none (synchronous retirement).
- **Persisted state / invariants:** no residual liability state field after removal.
- **Observation / alert:** result data reports unpaid amount only.
- **Ledger / NAV / settlement:** ledger payable may remain while NAV liability readout is zero (F18-01).

## F18-01 (Medium) — decommission liability lost on retirement

`diversification.ts:734-746` clears `energySites` and reports `unpaidDecommissionCents` without persisting the residual obligation; `diversifiedDecommissionLiabilityCents(state)` becomes zero while `accounts_payable` may still hold the balance. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Positive path

Pay the full payable at retirement; assert state readout and ledger payable both reach zero.

## Negative / guard path

Retire with zero cash; currently the liability readout disappears with the site (F18-01).

## Findings raised in this stage

- **F18-01 (Medium)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`. Historical stage analysis above is retained; no runtime probe was run.

# Stage 11 — Standing and reputation

**Stage verdict:** Partially functional — the lab relationship is standing-neutral by
design, and the only standing move is a repeated, non-deduplicated buyer penalty.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_market_standing`, `get_reputation`, apiary `buyerStanding`. |
| Reachable | Pass | Standings move inside the normal sale result and compliance inspection path. |
| Executed | Pass | A failed sale writes `counterpartyStanding.livestock_buyer = max(0, score - 10)` (`registry-livestock-sales.ts:980-985`); a compliance violation feeds `recordViolationReputation` on inspection (`compliance-night.ts:96`). |
| Effective | Partial | A positive lab screen (`run_residue_test`) changes no standing or reputation; only a failed *sale* deducts buyer standing. The deduction is **not** guarded by `alreadyPosted`, so repeated blocked attempts keep draining the score. |
| Observable / recoverable | Partial | `get_reputation` shows regulator score/violations; buyer standing is read by the next quote; there is no explicit repair tool for a residue-dropped buyer score. |
| Settled / durable | Pass | Persisted under `extendedSystems.marketSalePaths.counterpartyStanding` / `reputation`; invariant-checked. |
| Repeatable / economical | Partial | No once-guard on the buyer-standing drop. |

## Standing neutrality of the lab

- `run_residue_test` only writes the lot result, ledger fee, optional fine and a
  `residue_test` compliance violation. It does **not** call `adjustReputation`.
- The regulatory reputation consequence is indirect: the violation row can be selected
  by the nightly inspection lottery (`compliance-night.ts:17-100`), at which point the
  fine is re-charged (LAB-M7) and `recordViolationReputation` moves the regulator score.
- Therefore the residue-lab service is **standing-neutral at the moment of purchase**;
  we flag that explicitly as requested by the brief.

## Findings

- **LAB-M7** (double fine / delayed reputation move).
- Buyer-standing drain is a noted no-guard side effect (folded into LAB-M7's regression
  note).

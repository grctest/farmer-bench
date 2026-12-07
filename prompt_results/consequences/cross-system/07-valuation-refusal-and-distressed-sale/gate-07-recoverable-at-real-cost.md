# Gate 07 — Recoverable at real cost

Regrade, test, cleanout, wait-out, repair and appeal are reachable, bounded and charged once;
none restores premium value for free.

| Recovery | Cost/bound | Evidence |
|---|---|---|
| Dry / regrade grain | fuel + fee; heat stamp retained | source-verified `drying.ts:450-603` |
| Residue test / sample | lab fee; persisted `residueTestResult` | source-verified `state/storage-state.ts:181-187` |
| Wait out withdrawal | time; `herdWithdrawalActive` clears only at expiry | source-verified `food-safety.ts#herdWithdrawalActive` |
| Cleanout / isolate | `CO_STORAGE_ISOLATION_COST_CENTS` | source-verified `drying.ts:1082-1101` |
| Repair / lien release | cash + `recordLienRelease` | source-verified `lender.ts#recordLienRelease` |
| Specialty cleanout | `cleanoutComplete` | source-verified `specialty-contracts.ts` |

Verdict: **pass** (source-verified paid recovery).

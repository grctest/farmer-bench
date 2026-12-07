# Gate 10 — Repeatable and economical

Verdict: **Not verifiable** (no runtime probe; second cycle not executed).

| Trace field | Value |
|---|---|
| Second lay cycle | forced molt → 45-day recovery (`MOLT_RECOVERY_DAYS`, poultry.ts:26) → shell quality +4 (:678). Lay multiplier `layerLayMultiplier` (:466) reconciles light, shell and age (:486-504). |
| 365-day terminal | not reached/probed. |
| Guard paths | chore once-per-phase; collection once-per-day; grade monotone. Fail safely: `PRECONDITION_FAILED`, `INSUFFICIENT_PRODUCTION`, `WITHDRAWAL_BLOCKED`, `HOUSING_FULL` (placeChicks :357-362). |
| Economic separation | chore/feed costs are ledger postings distinct from production value. Full economic viability **not verified**. |
| Evidence class | **source-verified** for guards; **not verified** for repeatability/terminal state. |

Runtime is not re-probed; a second-cycle verdict requires an authorized fixed-seed probe.

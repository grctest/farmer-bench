# Verification — conservation easement

Scope: source-only; `bun test`, check chain and live model providers not run; no dispatcher probe authorized.

| Check | Method | Result |
| --- | --- | --- |
| Easement row loads from `LAND_ENTERPRISES` | `land-enterprises.ts:33-41` | Pass — source-verified |
| Public tool entries expose enroll/terminate/status | `tools/registry/land-enterprises.ts:44,79` | Pass — source-verified |
| Enrollment binds unique id and rejects duplicate | `land-enterprises.ts:151-167,172` | Pass — source-verified |
| Acres removed from a fully committed field | `agronomy.ts#cropFullyCommittedForField:742-748` | Pass — source-verified |
| Partial acres strictly excluded | `agronomy.ts:737` uses a multiplier | **C-02** — source-verified |
| Annual payment posts once from state acres × rate | `land-enterprises.ts:168-205` | Pass — source-verified |
| Payment on a documented annual day | no payment day in bands/Night | **C-01** — source-verified |
| Duty breach clawback and enabling tool | `land-enterprises.ts:429-499`; `landEnterpriseAlerts:511-547` | Pass — source-verified |
| Early exit clawback 0.2 debited once | `land-enterprises.ts:287-352` | Pass — source-verified |
| NAV includes enrollment value | `scoring.ts:31,596` | Pass — source-verified |
| Second-season no double payment | same-year re-enrollment blocked; annual new enrollment allowed (`:151-158`) | Pass — source-verified |
| Fixed-seed 365-day terminal state / profitability | not re-probed | **Not verifiable** this session |

Evidence: **source-verified** throughout; **committed-artifact** for README/CHANGELOG doc values; **runtime-probed = none**.

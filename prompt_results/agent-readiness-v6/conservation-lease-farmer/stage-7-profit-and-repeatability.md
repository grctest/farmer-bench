# Stage 7: Profit and repeatability — conservation-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially repeatable** (expiry sweep + re-enrollment work); economic viability **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Payment posts once per enrollment | single `postLedgerEntry` at `:189-205`; no Night re-post verified | source-verified | pass |
| Clawback posts once | `terminate` `:307-323` or breach Night `:459-478` | source-verified | pass |
| Year-boundary release | `sweepExpiredLandEnterprises` `:250-285` | source-verified | pass |
| 365-day fixed-seed run | no probe | not re-probed | cannot claim |
| Seed-1/generic profitability | not used as proof | historical | cannot claim |

## Complete trace
- **Repeatability**: `enrollLandEnterprise` sweeps expired first; new enrollment gets a new id unless previous was terminated in the same year (F3).
- **Ledger/NAV**: cash credited at enrollment; NAV bucket excluded from total (F1) — do not claim NAV recognition.

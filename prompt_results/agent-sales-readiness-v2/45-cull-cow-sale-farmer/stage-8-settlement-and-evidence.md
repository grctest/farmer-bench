# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash/NAV, or is the mechanic cosmetic?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Cash settlement | registry-livestock.ts:2903-2950 | source-verified | Proves reachability, not runtime |
| NAV herd bucket | `scoring.ts#environmentalQualityBreakdown` via `zone-observability.ts#livestockNavValueCents` | source-verified (lat.md/scoring.md:19) | Works |
| Scripted driver uses a live-head outlet | `runner/scripted.ts:1209` (`cull_livestock`) | source-verified | Shows driver usage |
| 365-day cull cash landing | not re-probed | not re-probed | Unverifiable here |

## Trace

Source arithmetic shows cash and NAV both move on a cull sale. The brief forbids running the harness, so I cannot demonstrate a seed-42 run. The shipped scripted driver does call a live-head outlet (`cull_livestock`) in source, which is evidence the outlet is exercised, not evidence of the cull-sale profit.

## Agent view

- **Works:** no cosmetic seam remains in source; settlement is real.
- **Broken:** runtime outcome is unverified in this audit.
- **Fix:** run an authorised fixed-seed probe (seed 42, standard diversified farm, 365 days) recording cash before/after and terminal NAV.

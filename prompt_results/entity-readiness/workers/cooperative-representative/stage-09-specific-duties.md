# Stage 9 — Specific duties: delivery, premium, default

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 5c/bu patronage and 2% channel premium | `src/farmbench/engine/coop.ts:23; src/farmbench/catalog/data/markets/markets.json` | source-verified |
| Same-day booking clearance | `src/farmbench/tools/registry/community.ts:492-525,650-653` | source-verified |
| Default 10 standing / 5% equity | `src/farmbench/engine/coop.ts:44,47` | source-verified |

## Complete trace

- Delivery requires a same-day booking and clears one on success; `deliveryWindowStandingDelta` records missed-window standing.
- Premium is conditional on trusted band (CR-01); patronage only on conforming bushels.
- `applyCoopCallDefault` posts the standing hit and equity write-down with `pay_coop_call` recovery.

## §3 specific checks

- Premium above spot is conditional, not universal.
- Shortfall/missed delivery carries a published penalty; every duty persists state and settles inventory/cash once.

## Findings raised here

- CR-01 (Medium)

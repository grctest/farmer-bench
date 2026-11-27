# Stage 09 — NAV, write-down and scoring

**Verdict: Partial — NAV bucket live; two divergent pricers.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `computeNav` / `computeDetailedNav` apply structure write-down | `engine/scoring.ts#computeDetailedNav:540-740`; `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` | Registered assets priced from published registration cost × bounded condition, minus `repairCostCents` when failed; added once to `structures` at `scoring.ts:557-565` | S |
| Write-down owned by `applyStructureWeatherDamage` | `infrastructure-assets.ts:751-866` lowers asset `conditionPct`; scoring reads condition | Single condition authority; weather path cannot reach assets from live caller (INF-01) | S |
| Failed asset reduces NAV once, restored on repair | `infrastructureAssetNavValueCents` condition/failure read live from asset; repair sets condition 100/`failed:false` | NAV recovers on repair | S |
| Audit bucket serialization | `runner/results.ts#NavBreakdownSchema` optional `infrastructureAssetNavCents:97`; `scoring.ts:626,725` | Exposed without double-counting | S/CA |
| Two pricers | `infrastructure-service.ts#infrastructureAssetNavCents:299-305` uses `condition = failed ? 0 : conditionPct`; `scoring-nav-helpers.ts#...:35-48` uses condition × basis minus repair cost | Different failed-asset values; only the scoring helper is live (grep shows the service helper has no caller outside re-export) | S |

## Complete trace

- **Handler / engine**: NAV aggregation is read-only; `season/attempt.ts#terminalSettlementPosting` posts terminal payout on forced basis only (CA `scoring.md`).
- **Scheduler / Night caller**: Night failure changes condition → NAV changes at next scoring read.
- **Persisted state / invariants**: `assertNavBreakdownReconciles`, `assertStateInvariants`.
- **Observation / alert**: `get_nav_breakdown` (observability domain).
- **Finding INF-05 (Low)**: align the two pricers — make `infrastructure-service.ts#infrastructureAssetNavCents` delegate to `scoring-nav-helpers.ts#infrastructureAssetNavValueCents` (or delete it and update re-exports in `infrastructure-assets.ts:13,30`).
- **Positive regression**: a failed ditch's NAV equals `round(basis × condition/100) - repairCost`, clamped ≥0, and equals either helper's output after alignment.
- **Negative regression**: an absent infrastructure seam contributes exactly zero to both NAV bases.
- **Evidence class**: S/CA; no runtime probe.

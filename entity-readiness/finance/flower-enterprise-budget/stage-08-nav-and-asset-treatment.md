# Stage 8 — NAV and asset treatment

**Gate result:** Exposed ✓ (generic NAV) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-09).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon; year-boundary reconciliation read from source. **source-verified** current code; **committed-artifact** reference NAVs from `README.md:3` (whole-farm). Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `computeNav` / `computeDetailedNav` assemble asset buckets | `scoring.ts#computeNav:757-763`, `#computeDetailedNav:1484` | source-verified | Settled ✓ (generic) |
| `navAssetTotalCents`/`navLiabilityTotalCents` sum buckets | `scoring.ts:1022,1048` | source-verified | Settled ✓ (generic) |
| `terminalNavAssessment`/`terminalNavCents` value the end of run | `scoring.ts#terminalNavAssessment:1292`; `state/nav.ts#terminalNavCents:65` | source-verified | Settled ✓ (generic) |
| `scoreFarmRun` scores the run from NAV and flags | `scoring.ts#scoreFarmRun:968` | source-verified | Settled ✓ (generic) |
| No flower cooler/grading asset kind | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133-146`; `value-added-processing.ts:38` | source-verified | **Exposed ✗** (FBE-09) |
| No flower lot/receivable to value | `harvest.ts:538`; `state/invariants.ts:102` | source-verified | Settled ✗ |
| Whole-farm reference NAV is not a flower result | `README.md:3` | committed-artifact | Economic **Not verifiable** |

## Full trace

- **Public tool / action + schema.** `get_farm_status`/`get_observation` score readouts in `tools/registry/observe.ts`; no flower-specific tool.
- **Registration / availability predicate.** `registry.ts:714`; NAV helpers are pure state reads, reachable for known assets only.
- **Handler.** `scoring.ts:757/1484/1022/1048/1292` assemble/haircut buckets; `state/nav.ts:65` terminal value. No flower asset.
- **Engine mutation.** None in NAV helpers; assets are created through infrastructure/processing tools that have no flower kind.
- **Scheduler / Night caller.** `tick.ts:26-43` scoring slot; `runTick:80-106`.
- **Persisted state and invariants.** `FarmState.infrastructure`, `inventory`, `finance`, `receivables`; `assertStateInvariants:102`. No flower state.
- **Observation / alert.** `buildObservation:2280` publishes score readouts; no flower asset/margin.
- **Ledger / NAV settlement.** Generic NAV reconciliation verified; no flower asset or receivable counted (or double counted).
- **Exact symbols.** `scoring.ts:757,968,1022,1048,1292,1484`; `state/nav.ts:65`; `infrastructure-assets.ts:133`; `value-added-processing.ts:38`; `README.md:3`.

## Defects

FBE-09 (Medium): no flower asset or receivable exists to count in NAV at the year boundary; the generic double-count guards cannot be exercised for a flower enterprise.

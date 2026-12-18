# Stage 8 — NAV and asset treatment

**Stage verdict:** Partially functional. NAV is reconciled and enumerates the cooler as a named sub-bucket; the cooler's resale structure and registered infrastructure basis are nevertheless both summed into the `structures` bucket (FBE-10), and the stale leftover-cull `valueCents` inflates the inventory bucket (FBE-07).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** NAV is published through scoring/observation (`scoreFarmRun`, `terminalNavAssessment`, `computeNav`, `computeDetailedNav`); no direct "compute NAV" flower tool, but `get_flower_enterprise_budget` coexists with the score card.
- **Registration/availability:** scoring runs as the `scoring` tick slot (`tick.ts#CANONICAL_SYSTEM_ORDER`), after finance, before observation.
- **Handler:** `computeNav` → `navCore` → `collectRawSums` → `assembleNav`. `collectRawSums` sums `lot.valueCents` into `inventory`, structure resale bases plus `infrastructureAssetNavValueCents` plus manure into `structures`, `receivables` from the ledger, and liabilities from `debt`/`obligations`. `scoreFarmRun` computes holding and forced bases at opening and terminal; `terminalNavAssessment`/`terminalNavCents` select the policy basis.
- **Engine mutation:** none (scoring is read-only).
- **Scheduler/Night:** scoring runs each tick; year boundary re-scores with opening vs terminal states.
- **Persisted state/invariants:** `NavBreakdown` values must be safe integers; `reconcileNavBreakdown` compares `navAssetTotalCents - navLiabilityTotalCents` to `total`. `navAssetTotalCents` includes `breakdown.structures` (which already contains the enumerated infrastructure sub-bucket — it does not add it twice, but the structure entry and the asset entry are both in `structures`, FBE-10).
- **Observation/alert:** score card publishes holding/forced bases and named audit buckets (`infrastructureAssetNavCents`).
- **Ledger/NAV settlement:** cooler build debits `structures` (cash credit) and creates a 500,000 resale structure + 400,000 infrastructure asset; the build is also expensed in the budget (FBE-03). No path counts the cooler's resale *proceeds* as cash while still holding the asset (structure sale would remove the structure), so the explicit "never count both an asset and its resale proceeds" guard holds at the ledger level; the residual concern is the double basis within `structures`.
- **Exact source symbols:** `scoring.ts#computeNav/#computeDetailedNav/#scoreFarmRun/#terminalNavAssessment/#navAssetTotalCents/#navLiabilityTotalCents/#collectRawSums:766-1013`, `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `state/nav.ts#terminalNavCents`, `infrastructure-service.ts#infrastructureRegistrationCostCents`, `flower-enterprise.ts#settleFloristDemand:583-613`.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| NAV reconciles assets/liabilities and enforces safe ints | `assembleNav:1008-1013`, `reconcileNavBreakdown` | source-verified |
| Cooler counted as infrastructure asset once (named sub-bucket) | `scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `collectRawSums:788-796` | source-verified |
| Receivables/expenses from ledger | `collectRawSums:811-815`, `navAssetTotalCents` | source-verified |
| Score uses opening/terminal, holding/forced correctly | `scoreFarmRun:1291-1360` | source-verified |
| Structure resale + infrastructure basis both in `structures` | `collectRawSums:790-796`, `buildFlowerCoolerStructure:617-639` | source-verified (FBE-10) |
| Stale leftover-cull value inflates NAV `inventory` | `settleFloristDemand:583-613` | source-verified (FBE-07) |

**Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ⚠ (FBE-07/FBE-10) · Repeatable ✓ at the ledger level, ✗ for a clean flower margin.

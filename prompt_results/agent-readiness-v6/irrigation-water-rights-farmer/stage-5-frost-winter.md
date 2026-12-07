# Stage 5 — Frost and winter

Tools: `manage_water_ops` (`M/A/E`, `frost`/`pivot`/`outlet`/`status`), `winterise_irrigation` (`M/A/E`), `plant_field` (`*`) frost gates/overrides. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Water-ops tools registered in `waterOpsToolEntries` | source-verified | `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries:83` |
| Reachable | Frost arm requires eligible field/crop; winterise requires irrigation system | source-verified | `water-operations.ts#frostProtectionEligibility:1316` (via `registry/water-operations.ts:129`) |
| Executed | `armFrostProtection`, `servicePivot`, `setDrainageOutlet` mutate; Night resolves | source-verified | `src/farmbench/engine/water-operations.ts#armFrostProtection:322`, `#servicePivot:600`, `#setDrainageOutlet:637`, `#advanceWaterOpsNight:417` |
| Effective | Frost outcome depends on actual temperature; harvest frost gate; winterisation status | source-verified | `water-rights.ts#frostProtectionOutcome:1335`, `#winterisationStatus:959`; `water-operations.ts#frostHarvestGateForField:718` |
| Observable/recoverable | Burst-pipe refusal and repair recovery; alerts before freeze | source-verified | `water-rights.ts#burstPipeOutcome:991`; `observe-alerts.ts` |
| Settled/durable | Burst stamp persists; repair cost settles once | source-verified | `water-rights.ts:991-1019`; `agronomy.ts:2120-2135` |
| Repeatable/economical | Day-280 winterisation deadline; repeat season possible | source-verified | `water-rights.ts#WINTERISATION_DEADLINE_DAY` (via `winterisationStatus`) |

## Trace

- **Tool/schema:** frost/pivot/outlet/status actions; winterise; plant with frost override.
- **Registration/availability:** `M/A/E`.
- **Handler:** water-operations registry → engine water operations; winterise → `applyWinteriseCompletion`.
- **Engine mutation:** frost protection state, pivot service, outlet, burst stamps.
- **Scheduler/Night caller:** `advanceWaterOpsNight` at Night; frost resolution from weather.
- **Persisted state/invariants:** water ops seam, burst stamps; `assertSensingMarketingWaterState`.
- **Observation/alert:** frost and burst notices.
- **Ledger/NAV:** energy/service/repair costs.
- **Source symbol:** `src/farmbench/engine/water-operations.ts#armFrostProtection`, `#advanceWaterOpsNight`; `src/farmbench/engine/water-rights.ts#burstPipeOutcome`.

## Verdict

Technically functional on read evidence: frost, pivot, drainage, winterisation and burst outcomes have live callers and Night resolution.

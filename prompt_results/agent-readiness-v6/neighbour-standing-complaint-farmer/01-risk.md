# Stage 1 — Risk (spray drift likelihood)

**Stage verdict:** **functionally present with a provider-exposure defect.** The continuous risk is genuinely derived from persisted neighbour geometry and wind, is consumed by both a hard booking gate and an advisory read, and is buffer-aware in the engine. The planned-buffer input, however, is dropped from the provider-facing schema of the read tool that advertises it (finding **NSC-14**, Medium). No runtime probe was run; runtime behaviour is **not re-probed**.

## Full trace

| Layer | Current reality | Evidence class |
|---|---|---|
| Public tool / action | `get_drift_risk` (read, phase `*`). Description advertises `cropId`, `bufferM`, and states caller wind values are advisory-only. `spray_field` (field_work, M/A/E) is the mutation-side consumer. Provider schema for `get_drift_risk` is generated (no hand-written `inputSchema`). | source-verified |
| Exact schema | Generated via `src/farmbench/tools/registry.ts#fallbackInputSchema` → `readToolArgKeys` (`registry.ts:346-389`) with `READ_ARG_ALLOWLIST` (`registry.ts:304-328`). Derived provider properties: `complaint_id`, `crop_id`, `field_id`, `fromDay`, `limit`, `toDay`, `yearIndex`, `zone_id` — **`bufferM` is absent**. Committed manifest `docs/reference/tools/community-9.json` shows the same key set (committed-artifact, dated). `spray_field` has a hand-written schema via `schemaWithExtraArgs(..., ZONE_SCOPE_PROPERTIES)` and declares `bufferM` in its description. | source-verified + committed-artifact |
| Registration / availability | `communityToolEntries` order 91 (`src/farmbench/tools/registry/community.ts:1902-1971`), `phase: '*'`, no `placeholder`/`agentSafe` flag → admitted by `src/farmbench/tools/registry.ts#isAgentAdmitted` and `providerVisibleTools`; `availableToolsForState` keeps it in every phase. `fieldWorkToolEntries` order 15 registers `spray_field`. | source-verified |
| Handler | `get_drift_risk.invoke` (`registry/community.ts:1910-1968`) builds wind from `dailyWeather(seed, day)` (line 1913), reads `bufferM` (1922-1925), calls `driftComplaintRisk` (1935-1940), echoes caller wind as `ignoredArgs` (1926-1932), and publishes `sprayDriftDecision(risk)` (1953). | source-verified |
| Engine mutation | None on the read path. `spray_field.invoke` (`tools/registry/field-work.ts:382-409`) calls `sprayDriftDecision({ risk: driftComplaintRisk(state, {windMs, windDirectionDeg}, cropId) })` and returns `PRECONDITION_FAILED` with `DRIFT_RISK_EXCEEDED` when the risk exceeds tolerance. Note: the hard gate passes **no** `bufferM`; the setback buffer is enforced separately by the label gate (`bufferMet`). | source-verified |
| Scheduler / Night caller | None required for the risk read; the drift Complaint leg is settled on spray-work-order completion (`§02`). | source-verified |
| Persisted state / invariants | Derives only from `state.neighbours` (`NeighbourState.distanceKm`, `bearing`, `kind`, `sensitiveCrop`, `waterBody`, `cropId`) plus weather; no write. `waterSetbackGate` (community.ts:916-952) reads `field.distanceToWaterM` or the water-body neighbour. | source-verified |
| Observation / alert | `buildObservation` projects drift views via `src/farmbench/engine/observe-views.ts:3721-3722` using the same `driftComplaintRisk`/`sprayDriftDecision`. | source-verified |
| Ledger / NAV settlement | None at the risk stage; consequence is realised at the complaint and NAV stages. | source-verified |
| Exact symbols | `src/farmbench/engine/community.ts#driftComplaintRisk` (981-1029), `#neighbourIsDriftExposed` (892-911), `#neighbourWithinDriftDistance` (875-883), `#driftBufferMitigationFactor` (966-973), `#UNKNOWN_WIND_ALIGNMENT` (960), `#DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM` (860), `#waterSetbackGate` (916-952), `#SPRAY_DRIFT_RISK_TOLERANCE` (1033), `#sprayDriftDecision` (1037-1052); `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` (40-65). | source-verified |

## How risk is actually derived (source-verified arithmetic)

`driftComplaintRisk` returns `0` with no neighbours; otherwise, for each neighbour passing `neighbourIsDriftExposed`, it adds
`0.6 × sensitivity × proximity × (0.4 + 0.6 × windFactor) × alignment × bufferFactor`, where sensitivity is `1` (water), `0.9` (sensitive crop/beekeeper), `0.5` (town) or `0.7` (farm), proximity is `1/(1 + distanceKm²)`, `windFactor = clamp(windMs/5, 0, 1.5)`, `alignment = cos(bearing − (windDir+180))` floored at `0` (or `0.5` when direction is unknown), and `bufferFactor = 1 − 0.5·min(1, bufferM/distanceM)`. The total is capped at `0.9` and rounded to three decimals. This is state-derived, not a caller flag. **Source-derived arithmetic**, not a runtime observation.

At the default opening (catalogue neighbours: water body 0.4 km south, beekeeper 0.6 km west, sensitive farm 1.2 km east, farm 0.8 km north, town 2.5 km south), risk can exceed the `0.25` tolerance under moderate wind from the north, so the `spray_field` hold is reachable; under calm/favourable wind it proceeds. Reachability is **source-derived**, not probed.

## Gates

| Gate | Result | Notes |
|---|---|---|
| Exposed | **FAIL (partial)** | Risk tool and spray tool are provider-visible, but `bufferM` is not in the generated `get_drift_risk` provider schema (NSC-14). |
| Reachable | PASS | Adjacent neighbours exist at opening; wind/direction derive from seeded weather. |
| Executed | PASS (leg 1) | Risk computed at booking and at spray completion; see §02 for the complaint settlement. |
| Effective | PASS | Risk > 0.25 returns `PRECONDITION_FAILED` with `DRIFT_RISK_EXCEEDED` from `spray_field`. |
| Observable and recoverable | PASS | `get_drift_risk` publishes risk, decision, tolerance, water setback, neighbours and `enablingTool: 'spray_field'`; hold detail says "hold and re-check wind". |
| Settled and durable | N/A (advisory/read) | No state write at this stage. |
| Repeatable and economical | PASS | Pure function of state + seed-derived weather; replay-stable. |

## Evidence matrix

| Claim | Source symbol / location | Class | Verdict |
|---|---|---|---|
| Risk is state-derived from neighbours, wind, distance and buffer | `community.ts#driftComplaintRisk` 981-1029 | source-verified | confirmed |
| A hard spray hold consumes the risk | `field-work.ts:392-409`, `application-constraints.ts#sprayDriftDecision` 40-65 | source-verified | confirmed |
| Buffer mitigation is live in the engine | `community.ts#driftBufferMitigationFactor`, `driftComplaintRisk` 1016-1019 | source-verified | confirmed |
| Buffer mitigation is reachable from the provider tool schema | `registry.ts#readToolArgKeys` 346-389 + `READ_ARG_ALLOWLIST` 304-328; `docs/reference/tools/community-9.json` | source-verified + committed-artifact | **not confirmed — NSC-14** |
| Caller wind cannot spoof the risk | `registry/community.ts:1926-1934` | source-verified | confirmed |
| Runtime risk value on seed 3 | — | runtime-probed | **not re-probed** |

# Field history and rotation memory (`fieldHistory` / `zoneHistories`) — entity readiness audit

Prompt: `prompts/plan-prompt/land-08-field-rotation-history.md`.
Current source snapshot: commit `4c62961e3` (2026-12-16). The prior report (`04d291f4c`) is treated as a **historical lead only**; all current findings below were re-derived from today's `src/` and `lat.md/`.

## Persona and evidence record

- **Fixed seed:** `1`. **Ruleset:** `standard`, with a `realism_v1` cross-check for zoned-field stages. **Opening scenario:** `standard`. **Horizon:** 365 days, with a 730-day (second-season) extension considered for durability. These are the selected audit persona, not a probe result.
- **Runtime behavior was NOT re-probed.** No fixed-seed dispatcher probe was run (no operator authorization); no `bun test`, check chain or live model provider was invoked. Dispatcher success is not claimed. All stage claims are **source-verified** unless explicitly labelled otherwise.

## Overall verdict

| Axis | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| **Technical support** | **Partially functional** — the bounded four-season field/zone memory, write guards, rotation penalty/credit factors, planting quality, settlement and invariants are live; but the consecutive-crop penalty is applied twice on zoned fields (FH-A), per-zone memory is persisted but not observable (FH-C), and two named helpers are dead (FH-D). |
| **Economic viability** | **Not verifiable** — no authorized fixed-seed 365/730-day run; source-only arithmetic can establish a defect but cannot establish entity profitability. |

## Findings summary

| ID | Severity | Title | Status |
|---|---|---|---|
| FH-A | **High** | Consecutive-crop/rotation penalty applied twice on zoned fields (`agronomy.ts:2038-2046`) | Open — same as prompt note FH-01 / prior FH-A |
| FH-C | **Medium** | Per-zone crop history is persisted and consequential but not disclosed by any observation tool | Open |
| FH-B | **Low** | No invariant asserts the merged field series equals `mergeFieldZoneHistoriesToField(zoneHistories)` | Open — same as prior FH-B |
| FH-D | **Low** | Named zoned harvest writers (`withFieldAndZoneHistory`, `withZonedHistory`) have no production caller | Open |
| FH-E | **Low** | Zoned `plantingRotationQuality` omits the legume-predecessor quality credit that the legacy branch grants | Open |

## Stage verdicts

| Stage | Verdict |
|---|---|
| 1. Identity, catalog and discovery | Fully functional |
| 2. History write and bounding | Partially functional (effect live via other writers; FH-D helper drift) |
| 3. Lease terms and renewal | Fully functional |
| 4. Soil state and quality | Fully functional |
| 5. Field condition and trafficability | Fully functional |
| 6. Crop history and rotation memory | Partially functional (FH-A, FH-E) |
| 7. Spatial zones and per-zone truth | Partially functional (FH-C) |
| 8. Drainage and water interaction | Fully functional |
| 9. Rotation-aware planning | Partially functional (FH-A, FH-E) |
| 10. Observation and alerts | Fully functional (field-level memory; FH-C noted at stage 7) |
| 11. History durability and invariants | Partially functional (FH-B) |
| 12. Profit, invariants and repeatability | Partially functional technically / Not verifiable economically |

## Documents

[Stage 1 — identity, catalog and discovery](stage-1-identity-catalog-discovery.md) · [Stage 2 — history write and bounding](stage-2-history-write-and-bounding.md) · [Stage 3 — lease terms and renewal](stage-3-lease-terms-and-renewal.md) · [Stage 4 — soil state and quality](stage-4-soil-state-and-quality.md) · [Stage 5 — field condition and trafficability](stage-5-field-condition-and-trafficability.md) · [Stage 6 — crop history and rotation memory](stage-6-crop-history-and-rotation.md) · [Stage 7 — spatial zones and per-zone truth](stage-7-spatial-zones.md) · [Stage 8 — drainage and water interaction](stage-8-drainage-and-water.md) · [Stage 9 — rotation-aware planning](stage-9-rotation-aware-planning.md) · [Stage 10 — observation and alerts](stage-10-observation-and-alerts.md) · [Stage 11 — history durability and invariants](stage-11-history-durability-and-invariants.md) · [Stage 12 — profit, invariants and repeatability](stage-12-profit-invariants-repeatability.md) · [Findings and fixes](findings-and-fixes.md) · [Verification and limits](verification.md)

## Key source anchors

`src/farmbench/engine/field-history.ts` · `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` · `src/farmbench/engine/agronomy.ts:2038-2046` · `src/farmbench/engine/spatial/grid-tick.ts:978-983` · `src/farmbench/engine/crop-zone-commit.ts#mirrorHarvestZoneHistories` · `src/farmbench/engine/field-zones.ts#createFieldZones` · `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` · `src/farmbench/tools/registry/observability.ts#get_field_status` · `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` · `src/farmbench/engine/scoring.ts#computeNav`.

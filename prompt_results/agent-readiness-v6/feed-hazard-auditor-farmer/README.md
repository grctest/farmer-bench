# feed-hazard auditor farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — hazard assessment, state-derived Night downgrades, drying/aeration and a quarantine/dispose workflow exist, but the feed action does not refuse hazards and the feed-time mold label is caller-supplied**. Economic viability is **Not verifiable by source alone**.

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Persona
An agent screening every ration and stored lot for hazards, quarantining suspect feed and reformulating around risk. It does not optimize gain, breed, or market — refusal is the whole edge.

## Scope
Hazard detection, refusal and recovery only. Ration optimization, breeding, health programmes and marketing are out of scope except where a hazard decision directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| 1 Orientation | stage-1-orientation.md | Fully functional |
| 2 Triggering | stage-2-triggering.md | Not functional |
| 3 Health cuts | stage-3-health-cuts.md | Partially functional |
| 4 Condition and mortality | stage-4-condition-and-mortality.md | Partially functional |
| 5 Quarantine and replacement | stage-5-quarantine-and-replacement.md | Partially functional |
| 6 Mycotoxin path | stage-6-mycotoxin-path.md | Partially functional |
| 7 Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage, and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `feedHazardTrigger / feedHazardLotNotice / feedHazard` | `src/farmbench/engine/livestock-depth.ts (:108, :116-139)` |
| `assessFeedHazard` | `src/farmbench/engine/livestock-ration.ts` |
| `feedHazardHealthFactor` | `src/farmbench/engine/livestock-health.ts` |
| `reserveQualityReport / conditionDrift / dailyMortality` | `src/farmbench/engine/livestock-reserves.ts` |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts (:663)` |
| `mycotoxinRiskIndex / preSaleStorageRiskView` | `src/farmbench/engine/drying.ts` |
| `siloHeatingRisk / advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts` |
| `failedStorageSpoilageFactor` | `src/farmbench/engine/infrastructure-assets.ts` |
| `manageLivestock` | `src/farmbench/tools/livestock/registry-livestock.ts (:524-703)` |
| `feedSafetyFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts:1179` |
| `storageToolEntries / inputsToolEntries` | `src/farmbench/tools/registry/storage.ts / inputs.ts` |
| `observabilityToolEntries` | `src/farmbench/tools/registry/observability.ts` |
| `advanceStoredCropQuality` | `src/farmbench/engine/crop-quality.ts` |

## Re-run summary
Findings carried forward (all re-verified source-verified): 4. Now-fixed/resolved: see `findings-and-fixes.md`. Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

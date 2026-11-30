# feed-hazard auditor farmer — agent-readiness audit (v6, re-run)

Overall verdict: **Partially functional**. Technical support is **partially functional — the feed handler now refuses moldy/copper-toxic lots with a named enabling tool, feed-time mold risk is derived from the lot assay, and Night downgrades, drying/aeration and a quarantine/dispose workflow exist; the provider schema still omits `feedSafetyAction` and hazard notices have no dedicated alert projection**. Economic viability is **Not verifiable by source alone**.

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Persona
An agent screening every ration and stored lot for hazards, quarantining suspect feed and reformulating around risk. It does not optimize gain, breed, or market — refusal is the whole edge.

## Scope
Hazard detection, refusal and recovery only. Ration optimization, breeding, health programmes and marketing are out of scope except where a hazard decision directly changes them.

## Stage documents
| Stage | File | Technical verdict |
|---|---|---|
| Orientation | stage-1-orientation.md | Fully functional |
| Triggering | stage-2-triggering.md | Partially functional |
| Health cuts | stage-3-health-cuts.md | Fully functional |
| Condition and mortality | stage-4-condition-and-mortality.md | Fully functional |
| Quarantine and replacement | stage-5-quarantine-and-replacement.md | Partially functional |
| Mycotoxin path | stage-6-mycotoxin-path.md | Fully functional |
| Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

## Supporting documents
- `findings-and-fixes.md` — ranked findings with open/resolved status, exact source-symbol fixes, positive/negative regression scenarios, and now-fixed items.
- `verification.md` — evidence classes, symbol-location audit, gate coverage and probe limitations.

## Key symbol index (current owners)
| Symbol | Current location |
|---|---|
| `feedHazardTrigger / feedHazardLotNotice / feedHazard` | `src/farmbench/engine/livestock-depth.ts (:91, :116-142)` |
| `assessFeedHazard` | `src/farmbench/engine/livestock-ration.ts` |
| `feedHazardHealthFactor` | `src/farmbench/engine/livestock-health.ts` |
| `reserveQualityReport / conditionDrift / dailyMortality` | `src/farmbench/engine/livestock-reserves.ts` |
| `advanceHerdForTick` | `src/farmbench/engine/livestock-tick.ts` |
| `mycotoxinRiskIndex / preSaleStorageRiskView` | `src/farmbench/engine/drying.ts` |
| `siloHeatingRisk / advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts` |
| `failedStorageSpoilageFactor` | `src/farmbench/engine/infrastructure-assets.ts` |
| `manageLivestock (feed + refusal)` | `src/farmbench/tools/livestock/registry-livestock.ts (:528-570, :704-730)` |
| `feedSafetyFollowup` | `src/farmbench/tools/livestock/registry-livestock-followups.ts (:1185)` |
| `storageToolEntries / inputsToolEntries` | `src/farmbench/tools/registry/storage.ts / inputs.ts` |
| `observabilityToolEntries` | `src/farmbench/tools/registry/observability.ts` |
| `advanceStoredCropQuality` | `src/farmbench/engine/crop-quality.ts` |

## Re-run summary
Open findings carried forward (source-verified): **2**. Now-fixed/resolved since `b22a8a34`: **2** (F1 (High), F2 (High)). Evidence labels: source-verified / committed-artifact / runtime-probed / historical (definitions above).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 1, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.

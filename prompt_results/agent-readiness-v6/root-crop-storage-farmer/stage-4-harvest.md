# Stage 4 — Harvest

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `harvest_field` resolves once with the expected schema/aliases. | src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries | source-verified | Pass |
| Reachable | Harvest requires mature, trafficable field and a passing label/REI gate. | src/farmbench/engine/application-constraints.ts#harvestAllowed | source-verified | Pass |
| Executed | `harvestToInventory` creates the graded lot; `applyCropWorkOrderCompletion` settles the work order. | src/farmbench/engine/harvest.ts#harvestToInventory | source-verified | Pass |
| Effective | `potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality` and `harvestQualityOverlay` attach grade/storability to the exact lot; tare shrink and root units (`cwt`/`t`) are applied. | src/farmbench/engine/crop-quality.ts#potatoBlightQuality / #potatoCureOutcome / #sugarBeetQuality | source-verified | Pass |
| Observable / recoverable | Harvest refusals are specific (immature/trafficability/label). | src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries | source-verified | Pass |
| Settled / durable | Lot consumed/created once; invariants validate quantity at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second harvest possible; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.

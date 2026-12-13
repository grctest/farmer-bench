# Stage 1 - Identity and profile

**Verdict: Fully functional.** Every advertised number is profile-derived.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Kind loads | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (13-23) includes `robotic_milker` |
| Advertised numbers | Pass | source-verified | `#AUTOMATION_ASSET_PROFILES.robotic_milker` (79-90): capital 18,000,000; annual 900,000; 6 kW; 4 h saved; 1.5 h still required; min scale 40 head; `targetSpeciesIds: ['dairy_cow']`; `ruleKind: 'set_milking'` |
| Power table | Pass | source-verified | `#AUTOMATION_POWER_KW` derived (181-190), re-exported by `src/farmbench/engine/power-system.ts:25` |
| Cap | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS = 20` (56); `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (335-338) |
| Scale from state | Pass | source-verified | `#scaleFor` (80-110), `#scaleForAsset` (118-140) with the dairy-cow species predicate |
| Status readout | Pass | source-verified | `get_automation_status` (`src/farmbench/tools/registry/operations.ts:779-829`) publishes per-asset condition/worn/service/enabling tool (800-812), profile (813), load (814-816), labour/service/alerts (817-819), and the milking effect note (806-810) |
| Caller-supplied economics | None | source-verified | purchase passes only kind/linkedId (`operations.ts:679-690`); cost, power, labour are profile constants |

## Trace

The dairy-cow predicate is the same one the effect uses (`scopedHerds(..., herd => herd.speciesId === 'dairy_cow')`, `automation-effects.ts:309-313`), so a beef herd cannot qualify the purchase for a milker.

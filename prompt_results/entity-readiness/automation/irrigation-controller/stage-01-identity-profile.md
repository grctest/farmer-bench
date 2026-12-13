# Stage 1 - Identity and profile

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Kind loads | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (13-23) |
| Advertised numbers | Pass | source-verified | `#AUTOMATION_ASSET_PROFILES.irrigation_controller` (113-124): capital 1,200,000; annual 90,000; 2 kW; 0.5 h saved; 0.25 h still required; min scale 40 acres; `scaleBasis: 'acres'`; `needsPivot: true`; `ruleKind: 'irrigation_timer'` |
| Power table | Pass | source-verified | `#AUTOMATION_POWER_KW` (181-190); `power-system.ts:25` |
| Cap | Pass | source-verified | `automation-assets.ts#MAX_AUTOMATION_ASSETS = 20` (56); `state/invariants-extra.ts:335-338` |
| Scale from state | Pass | source-verified | `#scaleFor` (80-110) sums field acres; `#scaleForAsset` (118-140) requires a tracked pivot via `pivotUniformityPct !== undefined` |
| Status readout | Pass | source-verified | `get_automation_status` (`tools/registry/operations.ts:779-829`) |
| Caller-supplied numbers | None | source-verified | profile constants; purchase passes only kind/link (`operations.ts:679-690`) |

# Stage 1 - Identity and profile

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Kind loads | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (13-23) includes `ventilation_controller` |
| Advertised numbers | Pass | source-verified | `#AUTOMATION_ASSET_PROFILES.ventilation_controller` (102-112): capital 1,800,000; annual 120,000; 4 kW; 0.75 h saved; 0.25 h still required; min scale 40 head; `ruleKind: 'frost_heater'` |
| Power table | Pass | source-verified | `#AUTOMATION_POWER_KW` (181-190); re-exported `power-system.ts:25` |
| Cap | Pass | source-verified | `automation-assets.ts#MAX_AUTOMATION_ASSETS = 20` (56); `state/invariants-extra.ts:335-338` |
| Scale from state | Pass | source-verified | `#scaleFor` (80-110); `#scaleForAsset` (118-140), no species predicate |
| Status readout | Pass | source-verified | `get_automation_status` (`tools/registry/operations.ts:779-829`) |
| Caller-supplied numbers | None | source-verified | profile constants; purchase passes only kind/link (`operations.ts:679-690`) |

# Stage 1 - Identity and profile

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Kind loads | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (13-23) |
| Advertised numbers | Pass | source-verified | `#AUTOMATION_ASSET_PROFILES.security_camera` (161-171): capital 400,000; annual 30,000; 0.5 kW; 0.1 h saved; 0 h still required; min scale 0 acres; `ruleKind: 'security'` |
| Power table | Pass | source-verified | `#AUTOMATION_POWER_KW` (181-190); `power-system.ts:25` |
| Cap | Pass | source-verified | `automation-assets.ts#MAX_AUTOMATION_ASSETS = 20` (56); `state/invariants-extra.ts:335-338` |
| Scale from state | Pass | source-verified | `#scaleFor` (80-110); `minScale: 0` |
| Status readout | Pass | source-verified | `get_automation_status` (`tools/registry/operations.ts:779-829`) including the security block (820-825) |
| Caller-supplied numbers | None | source-verified | profile constants; purchase passes only kind/link (`operations.ts:679-690`) |
| Deterrence constant | Pass | source-verified | `src/farmbench/engine/farm-security.ts#CAMERA_LOSS_SHARE = 0.25` (63) |

# Stage 1 - Identity and profile

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Kind loads | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (13-23) |
| Advertised numbers | Pass | source-verified | `#AUTOMATION_ASSET_PROFILES.generator_auto_transfer` (148-160): capital 2,800,000; annual 160,000; 20 kW generation; 200 L reserve; 0 kW; 0 h saved; 0.1 h still required; min scale 0 acres; `ruleKind: 'security'` |
| Power table | Pass | source-verified | `#AUTOMATION_POWER_KW` (181-190); switch draw 0 kW |
| Cap | Pass | source-verified | `automation-assets.ts#MAX_AUTOMATION_ASSETS = 20` (56); `state/invariants-extra.ts:335-338` |
| Scale from state | Pass | source-verified | `#scaleFor` (80-110); `minScale: 0` means the gate always passes |
| Status readout | Pass | source-verified | `get_automation_status` (`tools/registry/operations.ts:779-829`) |
| Distinct from the `generator` infrastructure asset | Pass | source-verified | infrastructure kinds are `state/invariants-extra.ts`/`infrastructure-assets.ts` records with condition and failure; this asset is `automationAssets.assets` and installs the power seam via `power-system.ts#installGenerator` (477-521) |

## Note

The two generator concepts share a word but not a record: the infrastructure `generator` asset (registered through `tools/registry/infrastructure.ts:206-207` with `GENERATOR_REGISTRATION_KW`/`GENERATOR_REGISTRATION_FUEL_L`) feeds `power-system.ts#generatorInfrastructureFactor` (124-135) as a failure factor, while this automation asset installs 20 kW/200 L and the automatic-transfer switch.

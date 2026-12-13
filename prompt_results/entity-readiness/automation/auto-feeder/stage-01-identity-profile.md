# Stage 1 - Identity and profile

**Verdict: Fully functional.** Every advertised `auto_feeder` number comes from the profile table, and no caller can supply one.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Profile loads `auto_feeder` | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (13-23); `#AUTOMATION_ASSET_PROFILES` (68-78) |
| Advertised numbers | Pass | source-verified | capital 2,500,000; annual 180,000; power 3 kW; 1.5 h/day saved; 0.5 h/day still required; min scale 40 head; `ruleKind: 'auto_feeder'` (automation-profiles.ts:68-78) |
| Power table derived, not mirrored | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_POWER_KW` (181-190); re-exported by `src/farmbench/engine/power-system.ts` (25) |
| Asset cap | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS = 20` (56); invariant in `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (335-338) |
| Scale reads persisted state | Pass | source-verified | `#scaleFor` (80-110) reduces `state.livestock[].head` / `state.fields[].acres` with `Math.max(0, ...)`; `#scaleForAsset` (118-140) scopes by `linkedId` and profile predicates |
| Status exposes condition/due/load | Pass | source-verified | `get_automation_status` in `src/farmbench/tools/registry/operations.ts` (779-829): per-asset `wornOut`, `serviceDue`, `enablingTool` (800-812), `profiles` (813), `totalLoadKw` (814), `backupCapacityKw`/`loadWithinBackup` (815-816) |
| Caller-supplied numbers | None | source-verified | `buy_automation` passes only `kind` and `linkedId` to the engine (`operations.ts:679-690`); cost, scale and power are profile/state-derived |

## Trace

`auto_feeder` is one of nine published kinds. `scaleForAsset` uses `scaleBasis: 'head'` and has no `targetSpeciesIds`, so any livestock head counts (a general feeder, consistent with the feed-product list in stage 5). The status tool publishes the same profile object the engine reads, so a profile edit changes purchase, Night load, labour and status together.

## Not verifiable

None for identity; runtime behaviour is covered by later stages.

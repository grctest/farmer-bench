# Stage 1 - Identity and profile

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Kind loads | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (13-23) includes `auto_scraper` |
| Advertised numbers | Pass | source-verified | `#AUTOMATION_ASSET_PROFILES.auto_scraper` (91-101): capital 4,000,000; annual 240,000; 2 kW; 1 h saved; 0.25 h still required; min scale 60 head; `ruleKind: 'overnight_work_continuation'` |
| Power table | Pass | source-verified | `#AUTOMATION_POWER_KW` (181-190), re-exported at `power-system.ts:25` |
| Cap | Pass | source-verified | `automation-assets.ts#MAX_AUTOMATION_ASSETS = 20` (56); `state/invariants-extra.ts#assertLeverageState` (335-338) |
| Scale from state | Pass | source-verified | `#scaleFor` (80-110); `#scaleForAsset` (118-140) - no species predicate, so any 60 head qualifies |
| Status readout | Pass | source-verified | `get_automation_status` (`tools/registry/operations.ts:779-829`) |
| Caller-supplied numbers | None | source-verified | cost/power/labour are profile constants; purchase passes only kind/link (`operations.ts:679-690`) |

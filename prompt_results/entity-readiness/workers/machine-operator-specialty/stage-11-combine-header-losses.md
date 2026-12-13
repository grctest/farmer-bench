# Stage 11 - Combine setup, header scope and harvest losses

Stage verdict: **Fully functional** technically.

Header crop scope and combine setting windows are consumed at execution, and out-of-window settings persist a real loss on the harvested lot.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Header scope | [[src/farmbench/engine/machinery.ts#headerCoversCrop]] (1020-1024); `CROP_SCOPE_MISMATCH` in the capability gate (machine-capability.ts:520-560); `harvestImplementCoversCrop` (89-100). |
| Mismatch pricing | [[src/farmbench/engine/harvest.ts#headerMismatchOutcome]] (454-470): 18% field loss plus 5% dockage; applied by `harvestToInventory` when `headerMismatch` is stamped (harvest.ts:840-860).
| Acknowledged mismatch | `mismatchOverride` at order creation stamps `headerMismatch` (registry-work-order-harvest.ts:404-440, 780-845); the refusal is priced, not bypassed.
| Combine windows | [[src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS]] (1780-1787); `combineRotorLossPct` (1796-1826); `crackedGrainDockPct` (1827-1849).
| Persisted loss | machinery-system.ts:1560-1620 applies loss to `L-${order.id}` quantity and value once (`combineLossApplied`), with a `COMBINE_SETTINGS_LOSS` notice.
| Skill / fatigue | Settled value includes `workerSkillFactor` (crop-completion-harvest.ts:1263) - a fatigued hand grades worse (workforce.ts:1168-1175).

## Findings

None.

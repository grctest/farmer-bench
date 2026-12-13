# Stage 1 - Orientation

Goal: verify that disease, quarantine, arrival-standstill, certificate, treatment and withdrawal reads are consistent and name the next containment action.

## Fixed setup

Seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Registration / handler | Engine truth | Observation | Class |
|---|---|---|---|---|---|
| Herd status exposed | `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` maps `PLACEHOLDER_TOOLS` order 130 to `invokeE2` (`foundation.ts:1276-1302`); handler branch `foundation.ts:1041` -> `herdStatus` (`foundation.ts:283`) | reads `state.livestock` directly | provider-visible paginated read (`detail=herd/cohort/individual`, limit <= 25) | source-verified |
| Read-only / any phase | same | `phase: '*'` stamped in `foundationToolEntries` (`foundation.ts:1283`); read-only by `get_` prefix in `src/farmbench/tools/registry-types.ts#isReadOnlyTool` (`registry-types.ts:128-131`) | no mutation | n/a | source-verified |
| Movement history exposed | `get_livestock_movements` | `PLACEHOLDER_TOOLS` order 131 (`foundation.ts:171-176`) -> handler `foundation.ts:1087` | `movementReport` + `movementPage` in `src/farmbench/engine/livestock-movements.ts#movementPage` (`:408-427`, clamped to 200 rows) | returns premises id, standstill flag, page-local certificates, `total`, `nextCursor` | source-verified |
| Inspect scoping | `manage_livestock action=inspect` | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81 (`livestock.ts:88-101`); `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (`registry-livestock.ts:253-301`) | returns the herd, or filtered cohorts/individuals from `parseAnimalScope` | unknown herd id returns the whole list (`registry-livestock.ts:264-266`) | source-verified |
| Standstill read | `manage_livestock action=standstill_status` | follow-up map `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`:1575-1576`); `standstillFollowup` (`:516-529`) | `src/farmbench/engine/livestock-reportable.ts#standstillStatus` (`:285-309`) derives from persisted `herd.disease` | returns `active`, `pathogen`, `daysRemaining`, `reportable`, `movementBlocked`, optional zone radii | source-verified |
| Standstill alias | `manage_livestock action=standstill` | same handler map (`registry-livestock-followups.ts:1574`) | same `standstillStatus` | alias is accepted by the handler but is not named in the tool description | source-verified |
| Arrival standstill read | herd card / alert | `src/farmbench/engine/observe-alerts.ts:3019` and `herdDecisionProjection` (`:3645`) call `arrivalStandstill(herd.movements, ordinal)` | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` (`:1392-1441`) | high-severity alert points at `get_livestock_movements` | source-verified |
| Arrival standstill authority | sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` passes `herd.purchaseOnFile` (`:521-525`) | same helper, purchase-on-file fallback | gate blocks; observation does not read `purchaseOnFile` (see F-BD-02) | source-verified |
| Withdrawal read | herd card / status | `herdWithdrawalClocks` / `herdDecisionProjection` (`observe-alerts.ts:3623`) | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` (`:175-183`) | names blocking treatment and days remaining | source-verified |
| Treatment record | `manage_livestock action=treat` | `recordTreatment` (`livestock-health.ts:144-172`) | bounded 100 animal ids per course, ids `TRT-<group>-<tick>[-suffix]` | withdrawal chain reads the same records | source-verified |
| Next action named | alerts | `herdDecisionProjection`, `noticeEnablingTool` (`observe-alerts.ts:3962-3966`) | enabling tools validated against the registry (`src/farmbench/engine/enabling-tool-integrity.ts`) | standstill alerts name `get_livestock_movements`; sale refusals name `manage_livestock action:standstill_status` | source-verified |

## Trace

`TOOL_REGISTRY` -> `foundationToolEntries` (order 130/131) -> `invokeE2` -> `herdStatus` / movement branch -> persisted `HerdState.movements`, `HerdState.disease`, `HerdState.treatments`, `HerdState.purchaseOnFile` -> alert projection in `buildObservation`. The orientation reads are provider-visible, phase `'*'`, and non-mutating; the standstill order is written only by stage 4's report path. One consistency gap was found: the observation's arrival read omits `purchaseOnFile`, so in a legacy state where the purchase row is absent but `purchaseOnFile` persists, the alert can differ from the sale gate (F-BD-02, Low).

## Verdict

Functional (source-verified). Every containment read exists and names an enabling action; no read can forge state.

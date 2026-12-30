# 04 — Planting and tending

## Scope

`plant_field`, `manage_greenhouse` `scout`/`beneficials`, `release_beneficials`, normal spray work orders, label/REI gates, and weather windows; check noisy sticky-card observations do not leak hidden pressure and biologicals change live pest/yield factors.

## Verdict

**Fully functional (source-verified)** for the protected IPM loop, with minor observability friction. Sticky-card scouting is a bounded, noisy draw; beneficial releases are paid, capped, dated and reduce the greenhouse humidity-disease factor and the field pest factor; spray orders still pass the shared label/REI and work-window gates. GRH-06 (short-cash waiver) covers scouting/energy; GRH-09 (observation disease factor curve) is recorded in stage 1.

## Evidence matrix

| Gate | Result | Source evidence |
|---|---|---|
| Exposed | yes | `manage_greenhouse` (110.1, `M/A/E`) in `greenhouse.ts`; `release_beneficials` in `field-work.ts:1876`; `spray_field` in `field-work.ts:348`; `manage_work_windows` in `work-windows.ts` |
| Reachable | yes | no prerequisite; `beneficials` rejects unknown crop, incompatible guild, missing climate seam (`ENABLING_TOOL_REQUIRED` / `manage_greenhouse action=enable`), duplicate same-day release, record cap, insufficient cash |
| Executed | yes | `scoutGreenhouse`; `releaseBeneficials` + `releaseGreenhouseBeneficials`; `setGreenhouseClimate`; `field-work.ts` spray work order → `createSprayWorkOrder` → label/REI checks |
| Effective | yes | sticky count feeds `greenhouseAlerts` at `STICKY_PEST_ALERT_THRESHOLD` 20; release count reduces `greenhouseDiseaseFactor` by 0.15/release capped 0.5 (and `greenhouseSettlementDiseaseFactor` reaches `agronomy.ts`); `beneficialFieldFactor` scales field pest damage; `beneficialReleases` persisted with 28-day records |
| Observable / recoverable | yes | `greenhouseAlerts` names beneficial vs scout; `manage_greenhouse status` `nextTool`; `get_observation` `alerts`; alert for overdue scouting at 7 days |
| Settled / durable | yes | scouting charges `utilities`/`cash` 1,000¢ via `chargeGreenhouseEnergyOrNotice`; releases post `crop_protection`/`cash` through `releaseBeneficials`; release ids unique across fields |
| Repeatable | yes | 3-day scouting cooldown (`PREREQUISITE` if earlier); active-release cap 6; 28-day expiry; same-day duplicate release refused |

## Complete trace

| Public tool / action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_greenhouse action=scout` | `greenhouse.ts` order 110.1 | phase `M/A/E`; needs climate seam | `scoutGreenhouse` | requires ≥3 days since last scout; `stickyCount = min(40, floor(uniform... × 40 × (0.5 + degreeHours/600)))`; writes `lastScoutDay/Year` | none | `assertGreenhouseState` bounds 0..40 | `greenhouseAlerts` pest alert at ≥20; status `nextTool`; field observation `stickyCount` | `utilities`/`cash` 1,000¢ (waived + notice when cash short; GRH-06) | `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` 641 | source-verified |
| `manage_greenhouse action=beneficials` (`beneficialId`, optional `lotId`) | same entry | phase `M/A/E`; needs crop stand + climate seam | handler: validates id + guild, `beneficialReleasedToday`, active count; calls `releaseBeneficials` then `releaseGreenhouseBeneficials` | paid release stored in `field.beneficials` and mirror record in `climate.beneficialReleaseRecords`; lot consumed when named | `advanceGreenhouseNight` counts active records, expires > 28d | invariants: ≤ 6 releases per field, matching record count | `greenhouseAlerts` names beneficials when a guild targets crop; status `beneficialReleases` | `crop_protection` debit / `cash` credit (field acres × profile cost) in `beneficials.ts` | `src/farmbench/tools/registry/greenhouse.ts` `beneficials` branch; `src/farmbench/engine/beneficials.ts#releaseBeneficials` | source-verified |
| `release_beneficials` | `field-work.ts:1876`, `M/A/E` | phase `M/A/E` | `field-work.ts` handler → `releaseBeneficials` | same engine release, no greenhouse mirror | Night expiry of release records elsewhere (`beneficials.ts`) | same `field.beneficials` cap | `beneficialFieldFactor` in `agronomy.ts#fieldPestQuality` | same ledger pair | `src/farmbench/engine/beneficials.ts#releaseBeneficials` | source-verified |
| `spray_field` | `field-work.ts:348`, `M/A/E` | phase `M/A/E` | work-order creation → `createSprayWorkOrder` | label/REI/buffer checks; spray efficacy; residue | scheduler completion → `applySprayWorkOrder` | `sprayRecords`, `field.lastSpray`; `assertSprayerHygieneState` | `sprayResistanceDecision`, `fieldDecisionProjection`, work-window refusal data (`WORK_WINDOW_CLOSED` + enabling tool) | application cost via order completion | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | source-verified |
| Weather work-window gate | `manage_work_windows` (`work-windows.ts#workWindowToolEntries`) | phase `*` | `assessWorkWindow` | caches day+1 smoke/lightning flags | `advanceWorkWindowNight` in `labor-system.ts#runNightDomainPasses` | `extendedSystems.workWindows` | codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK`; `workWindowAlerts` | none | `src/farmbench/engine/work-windows.ts#assessWorkWindow` / `#workWindowGate` | source-verified |

## Notes

- `scoutGreenhouse` never reads the hidden pest pressure: the only pressure term is the persisted greenhouse `degreeHours`, and the result is a bounded seeded draw (`uniform(seed, 'imagery', day, 'sticky:field')`), so the sticky-card count is a noisy proxy, not a hidden-truth leak.
- The immediate `beneficials` reaction is gated by a 6-release active cap and 28-day records; the same release also feeds the shared `beneficialFieldFactor` used by `agronomy.ts#fieldPestQuality`.
- The `beneficials` action rejects a field with no whole-field `cropStand` (`NO_ACTIVE_CROP`) even when zones carry crops; the standard whole-field flow is unaffected (Low, recorded in findings).

## Evidence class

`source-verified` only. No runtime probe was run.

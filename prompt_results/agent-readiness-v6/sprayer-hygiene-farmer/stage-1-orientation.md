# Stage 1 — Orientation

**Goal:** verify that registered machines, residue, storage expiry, field contamination, REI/PHI, work windows and the next enabling tools are observable before loading or spraying.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1` (default); opening — canonical catalog opening; horizon — 365 days; no dispatcher probe run. Evidence class: `source-verified` only.

## Public surface trace

| Gate | Tool / schema | Registration & availability | Handler | Engine mutation | Persisted state / invariant | Observation / alert | Settlement |
|---|---|---|---|---|---|---|---|
| Machine/residue/contamination/status | `manage_sprayer action=status` | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` order 93.1, domain `field_work`, phase `M/A/E`; no `available`/`prerequisite` predicate so admitted in every M/A/E state | handler `case 'status'` → `hygieneFor` / `isSprayerMachineRegistered` / `contaminationFactor` / `storageEfficacyFactor` | read-only | reads `state.extendedSystems.sprayerHygiene` | returns `enabled`, `registered`, `machines[{machineId,residueProductId,lastCleanoutDay}]`, `rinsateRecords` count, `pollinatorNotices` count, `contaminationByField`, `contaminationByMachine`, `storage[{productId,expiryDay,efficacy}]` | none |
| Field status | `get_field_status` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` order 1.5, `observe`, phase `*`, readOnly | `getFieldStatus` | read-only | reads `field` | publishes `rei`, `sprayApplications`, `harvestWindowRunDays`, `weedSeedbank`, `herbicideCarryover` | none |
| Spray stop / work window | `get_spray_stop_status` | `observability.ts` order 1.96, `observe`, phase `*`, readOnly | `getSprayStopStatus` | read-only | reads `state.clock`, `assessWorkWindow`, `sprayResistanceDecision` | publishes `workWindow.spray.{status,code,enablingTool}`, `stopRule`, `breach`, `resistanceTrajectory`, `enablingTool` (`manage_work_windows` on breach, else `spray_field`) | none |
| Notices | `get_notices` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (paged read, phase `*`) | read-only envelope | none | reads `state.notices` | latest notices (`INSPECTION_FINE`, `SPRAY_DRIFT_COMPLAINT`, `EXPIRED_STOCK_APPLIED`, etc.) | none |
| Observation | `get_observation` → `buildObservation` | `observe.ts#observeToolEntries` order 0 | `src/farmbench/engine/observe-views.ts#buildObservation` | read-only | reads state | `sprayerHygieneAlerts(state)` appended at `observe-views.ts:7621`; PHI clock + plant-back published (`observe-views.ts:4806`, `5337`) | none |

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `manage_sprayer` registered exactly once, phase `M/A/E`, provider-visible | yes (`sprayerHygieneToolEntries`; `TOOL_REGISTRY` spreads it at `registry.ts:159`; no placeholder flag) | `source-verified` |
| `action` accepted (`action`/`verb`) | yes in validation; `verb` is read by the handler but omitted from the provider schema (SH-11) | `source-verified` |
| Registered machines + residue + last cleanout day readable | yes | `source-verified` |
| Field contamination readable | yes, per-field and per-machine, bounded 0..0.2 | `source-verified` |
| Storage expiry readable | partially — `expiryDay` and `efficacy` only; `expiryYearIndex`, `quantityL` omitted (SH-09) | `source-verified` |
| Pollinator notice coverage readable | no — `manage_sprayer status` reports only a count; the create response exposes `pollinatorNoticeActive` for the booked field (SH-09) | `source-verified` |
| REI readable | yes (`get_field_status.rei`) | `source-verified` |
| Work window + stop rule + enabling tool | yes (`get_spray_stop_status`) | `source-verified` |
| PHI + plant-back readable | yes via observation; not on `get_field_status` itself | `source-verified` |
| Alerts name an enabling tool | yes — residue → `manage_sprayer clean`; expired storage → `manage_sprayer inventory`; boom spill → `manage_sprayer status` (no containment action exists, SH-08) | `source-verified` |
| `get_spray_stop_status` seed-dependence | breach check returns `{breached:false}` when `context.seed` is undefined; benign | `source-verified` |

## Stage verdict

**Fully functional (source)** for orientation: an agent can read machine residue, per-field contamination, storage efficacy, REI, work window and stop-rule state, and most alerts name their enabling tool. Two observability holes: pollinator notice coverage and storage quantity/year are not surfaced by `manage_sprayer status` (SH-09).

## Relevant source symbols

`src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` · `src/farmbench/engine/sprayer-hygiene.ts#hygieneFor` · `#isSprayerMachineRegistered` · `#contaminationFactor` · `#storageEfficacyFactor` · `#sprayerHygieneAlerts` · `src/farmbench/engine/observe-views.ts#buildObservation` · `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`

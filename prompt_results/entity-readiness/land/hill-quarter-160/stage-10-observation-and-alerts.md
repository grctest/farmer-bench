# Stage 10 — Observation and alerts

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `get_field_status` (1.5), `get_land_auctions` (106), `get_observation` / `buildObservation`; `zoneBriefingAlerts` merged in |
| Reachable | pass | all read tools are `phase: '*'` and domain-free |
| Executed | source-verified only | `buildObservation` runs each round in provider loop; not run here |
| Effective | partially | soil class is visible; erosion exposure is zero/null until managed (F5); deadlines include lease notice/renewal and rent |
| Observable & recoverable | pass | deadlines carry `enablingTool`; notices/refusals carry specific codes and enabling tools |
| Settled & durable | pass | observation is a pure read of persisted state; `MAX_OBSERVED_NOTICES = 100`, `NEAR_TERM_DEADLINE_DAYS = 3` |
| Repeatable & economical | n/a | read stage |

## Evidence matrix

| Item | Surface | Implementation | Source symbol | Evidence |
|---|---|---|---|---|
| Field read | `get_field_status` | `soilClass`, `trafficabilityReason`, `waterFilledPoreSpace`, `compaction`, `stoneLoad`, `tileInstalled`, `tileBlowout`, `effectiveDrainageMmPerDay`, `erosionLossKgHa` | `tools/registry/observability.ts`, `observe-views.ts:5311` | source-verified |
| Auction read | `get_land_auctions` | `soilClass`, `parcelFeatures` when present, `reserveCentsPerAcre`, `windowCode`, `daysUntilClose`, `topNeighbourId` | `land-auctions.ts:144-330` | source-verified |
| Observation builder | `buildObservation` | assembles alerts, deadlines, notices, fields, auctions; zone alerts merged | `engine/observe.ts#buildObservation`, `observe-views.ts:7597` | source-verified |
| Notice cap | — | `MAX_OBSERVED_NOTICES = 100`; actionable notices kept first/priority, passive remainder by tail, overflow reported in `noticesDropped` | `observe-views.ts:138, 7780-7800` | source-verified |
| Near-term deadline window | — | `NEAR_TERM_DEADLINE_DAYS = 3`; named deadlines within `NAMED_DEADLINE_HORIZON_DAYS = 60`, negative overdue clamped at −7 with `overdue: true` | `observe-views.ts:141, 7670-7700`, `observe-alerts.ts:362-363, 786-826` | source-verified |
| Lease notice alert | observation deadline | `lease:<id>:notice` (`lease_notice`, enabling `give_lease_notice`) and `lease:<id>:renewal` (`lease_renewal`, enabling `get_lease_status`) | `observe-alerts.ts:987-1005` | source-verified |
| Lease rent deadline | observation deadline | `upcomingObligationItems` → `lease_rent` deadline with `get_upcoming_obligations` | `observe-alerts.ts:1040-1050` | source-verified |
| Zone briefing alerts | observation alerts | `zoneBriefingAlerts(state)` flattened into `alertFanIn` | `realism/zone-observation.ts:53`, `observe-views.ts:7597` | source-verified |
| Erosion read | `get_erosion_status` | `erosionLossKgHa`, `slopePct`, `coverPct`, `runoffPKgHa/KKgHa` | `observability.ts:2680-2725` | source-verified |

## Notes

- Every enabling tool named in the lease/rent/zone alerts resolves through the provider-visible registry; `validateRegisteredToolReference` guards them.
- A **hidden deadline** would be a finding, but the lease notice and renewal dates are published in both `get_lease_status` (including `noticeMissed`) and the observation deadlines, and the rent installments are in the payable wall.
- The only observability gap is erosion exposure for an unmanaged parcel (F5); the low soil class itself is disclosed by both `get_field_status` and `get_land_auctions`.

## Stage verdict

**Fully functional (source-verified)** for disclosure of soil class, notices, deadlines and enabling tools; the erosion exposure caveat is F5 (stage 1/5).


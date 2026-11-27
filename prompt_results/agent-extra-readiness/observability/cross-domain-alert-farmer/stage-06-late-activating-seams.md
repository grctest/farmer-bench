# Stage 6 — Late-activating seams

**Claim under test:** confirm a critical alert from a domain that activates late still reaches the merged list.

**Source-verified.** `src/farmbench/engine/realism/zone-observation.ts#buildZoneAlerts` (via `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` lines 484–612) reads `field.zones` stress, `herd.cohorts` health and withdrawal state — all absent in standard. `zoneBriefingAlerts` (zone-observation.ts lines 36–48) maps them with a cause chain (`Cause: ${alert.causeChain.join(' <- ')}`) and severities critical→high etc. `observe-views.ts#buildObservationTail` line 2871 spreads `zoneAlerts` into `allAlerts`. So a late-activated zone/pen domain feeds the merge directly.

**Runtime-probed.** Standard `--seed 1`: 0 zone/pen/withdrawal alerts. Realism-style state with a critical zone (`pestLevel: 0.9`), a critical cohort (`healthPct: 30`) and one treated individual: three zone-sourced alerts appeared in `Observation.alerts` with ids `ZONE_STRESS_ALERT:F-001:Z1` (high), `PEN_HEALTH_ALERT:H-001:C1` (high), `WITHDRAWAL_ACTIVE:H-001` (medium); the two criticals outranked the warn alert. Cause chains were present in the message (length 3 each in the raw `ZoneAlert`).

**Verdict:** PASS — late-activating criticals reach the merged list and outrank warnings (source-verified + runtime-probed). Adjacent finding F1 concerns actionability, not inclusion.

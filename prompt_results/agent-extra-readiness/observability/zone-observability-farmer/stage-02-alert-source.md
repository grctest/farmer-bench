# Stage 2 — Alert source

**Claim under test:** trace `buildZoneAlerts` to see cause chains and severity it attaches.

**Source-verified.** `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (lines 484–612) produces four types. `ZONE_COMPLETE` (severity `info`) from work-order `zoneProgress` entries ≥100% with a three-line cause chain (lines 492–510). `ZONE_STRESS_ALERT` from `max(pestLevel,diseaseLevel,sprayDamage) >= 0.4`, severity `critical` at ≥0.7 else `warn`, with a cause chain including stress max, last-scout date and a sensor-noise note (lines 523–543). `PEN_HEALTH_ALERT` for cohort health <70, critical at <40 else warn, with head report/herd health/treatment cause chain (lines 546–568). `WITHDRAWAL_ACTIVE` (severity `warn`) for treated/infected individuals or legacy group treatments, with an explicit clean-animal sale hint (lines 569–609).

**Runtime-probed.** `--seed 1` standard opening: `buildZoneAlerts(state).length === 0`. Realism-style state: three alerts, each with `causeChain.length === 3`; severities `critical`, `critical`, `warn`.

**Verdict:** PASS — cause chains and severity thresholds are live and match `lat.md/engine-support.md#Zones and spatial readers`.

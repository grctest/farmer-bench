# Stage 3 — Zone wake alerts

**Claim under test:** trace `criticalWakeAlerts` to see the critical zone/pen/withdrawal filter.

**Source-verified.** `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts` (lines 58–65) filters `buildZoneAlerts(state)` to `(ZONE_STRESS_ALERT && severity === 'critical') || (PEN_HEALTH_ALERT && severity === 'critical') || WITHDRAWAL_ACTIVE`. The underlying `buildZoneAlerts` (`src/farmbench/engine/zone-observability.ts` lines 484–612) sets `ZONE_STRESS_ALERT` critical when stress ≥ 0.7 (line 533) and `PEN_HEALTH_ALERT` critical when cohort health < 40 (line 557); `WITHDRAWAL_ACTIVE` is always `'warn'` in both branches (lines 586, 600). `lat.md/engine-support.md#Zones and spatial readers` line 73 states the same filter.

**Runtime-probed.** `--seed 1` realism-style state (`pestLevel: 0.9`, cohort `healthPct: 30`, one treated individual) produced three wake-worthy alerts with severities `critical`, `critical`, `warn`. Standard opening produced zero.

**Verdict:** PASS on the filter as documented. The warn-level withdrawal being wake-worthy is by design but worth noting (F2).

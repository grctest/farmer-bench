# Stage 2 — Seeded generation

`seededBriefingRumours` produces deterministic, non-empty rumours under a fixed seed. **Works.** [runtime-probed] [source-verified]

- Implementation draws each tag on the `advice` RNG stream keyed by `yearIndex:tag` — `src/farmbench/engine/info-network.ts:249-268`; `BRIEFING_RUMOUR_TAGS` has 7 tags (`:239-247`).
- Live caller: `src/farmbench/tools/registry/observe.ts:318-322`.
- Probe (seed `'1'`, year 0, day 10, claim 8): 7 items in stable tag order `price,local_yield,elevator_queue,contractor_availability,land_equipment_sale,programme_deadline,weather_claim`; two invocations byte-identical. [runtime-probed]

Verdict: deterministic and non-empty; delivery is live.

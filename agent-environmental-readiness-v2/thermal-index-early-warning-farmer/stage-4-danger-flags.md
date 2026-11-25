# Stage 4 — Danger flags

**Design intent.** `stressIsDangerous` should fire warnings at threshold crossings in time to act.

**Exposed / reachable / functional.** `stressIsDangerous` (`livestock-depth.ts:277-283`) is called at `livestock-tick.ts:181` (cold, driving the added penalty), `observe-views.ts:1361-1362` (both flags in observation) and `foundation.ts:387-388` (both flags in `get_herd_status`). Probe: 37 heat-danger days and 57 cold-danger days on seed 1 — both flags fire with real weather. The cold flag is aligned with a real consequence; the heat flag is not (stage 2).

**Broken / missing.** Only the cold branch emits a notice (`COLD_STRESS_DANGER`, `livestock-tick.ts:215-224`) and it is emitted at Night when the penalty is applied — it is confirmation, not early warning. There is **no heat-danger notice or alert anywhere**, and neither `COLD_STRESS_DANGER` nor `THERMAL_SHELTERED` nor `HUSBANDRY_DISCIPLINE` is in `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1407-1432`), so surfaced notices carry no enabling tool. `COLD_STRESS_DANGER` understates the risk: it fires on `coldDanger` even when `windChillC >= tMinC` (no added penalty), so some cold flags are also non-consequential.

**Fix.** Emit both flags as pre-loss alerts with enabling tools; add all thermal notice codes to `NOTICE_TOOL_BY_CODE`; gate the cold notice on `coldDanger && windChillC < tMinC` so warnings match consequences.

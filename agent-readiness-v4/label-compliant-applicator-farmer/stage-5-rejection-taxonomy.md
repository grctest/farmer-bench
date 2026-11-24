# Stage 5 — Rejection taxonomy (v4)

**Works now.** Blocking reasons (`PHI`, `REI`, `PLANT_BACK`, `BUFFER`) return `LABEL_VIOLATION` before inventory reservation in both the realism-zone and standard-whole-field paths (`src/farmbench/tools/registry-work-orders.ts:1088-1121`). Non-blocking cuts (rate, wind, drift, inversion, rainfast, temperature, pollinator, stage, RUP certification) are recorded as compliance violations and warnings for the Night inspection lottery (`:1122-1124`, `src/farmbench/tools/work-order-label-checks.ts:177-196`). Missing scouting returns `BELOW_ACTION_THRESHOLD` with `enablingTool:'scout_field'` (`src/farmbench/tools/registry/field-work.ts:85-148`).

**Still-open.** The four blocking reasons are narrow (F-05), and the agent cannot see which reasons block from observation or a label tool (F-02/F-03). Resistance refusal still uses the mode-blind counter (F-06). Source-verified, runtime not re-probed.

**Fix.** Publish the blocking taxonomy in `lat.md/tool-domains#Work-order tools` and via the label tool; see `findings-and-fixes.md#F-05/#F-02`.

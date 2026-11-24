# Stage 7 — Outcome (v4)

## Intended behavior

`prompts/05-large-crew-multi-foreman-farmer.md` §3.7 requires `delegationQuality`/`delegationQualityPct` in conduct, meaningful `get_action_capacity` actuals, fields actually worked, and a profitable 365-day result on a fixed seed.

## Current state

**Works.** `src/farmbench/runner/conduct.ts#deriveConductProfile:346` publishes `delegationQualityPct` from `delegationQuality` (`src/farmbench/engine/worker-performance.ts:51-64`), which uses constant 0.6 partial credit for unreviewed work — review discipline no longer leaks work quality (CF-9 fixed). `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:80`) scales schedulable slots with headcount and now documents `base.crew` as a fallback, not a phantom floor (NEW-V3-1 resolved).

**Profitability — PARTIAL at benchmark level (CF-11 downgraded).** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 report −478,835 / +945,707 / +1,469,650 cents — 2/3 profitable, seed 1 `profitable: false`. `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit (both directions), not because a seed is unprofitable. `lat.md/validity-evidence.md` and `README.md:3` record seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. No dedicated crew-multi-foreman reference was published and no new probe was run, so no crew-specific NAV figure is asserted.

## Fix

After further economics calibration, publish a seed-1 365-day crew reference with delegated-order completions, `delegationQualityPct`, capacity actuals and terminal NAV.

## Verdict

Crew outcome metrics are live and benchmark profitability is honestly published (2/3 profitable, seed 1 unprofitable); a crew-specific reference band remains a benchmark-gap, not a crew defect.

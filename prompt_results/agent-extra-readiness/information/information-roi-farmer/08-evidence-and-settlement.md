# Stage 8 — Evidence and settlement

Does the fixed-seed A/B show an observable decision and settlement delta, or does paid information remain pure cost?

## What works

- The state seams needed for an A/B exist: `field.scoutingHistory`, `info.sensors`, `info.subscriptionRecords`, `info.stripTrials`, `state.stripTrials`, all validated by `src/farmbench/engine/state/invariants-sensing-marketing-water.ts`. **[source-verified]**
- `get_value_of_information` and `get_info_network` can report the purchased state before and after spend. **[source-verified]**

## What is broken / missing

- No provider-free A/B driver exists for these purchases: default `run` is noop and `scripted_farm_year` drives crop/layer tools (`README.md:5`). With no model provider authorized and no `bun` binary in this shell, no `--seed 1` A/B was run. **[source-verified / environment-verified]**
- The two schema-blocked purchase tools plus the inert trial output mean even a provider-driven A/B could not buy and apply all four information types. **[source-verified]**

## Fix

Ship a scripted A/B scenario that (a) runs baseline, (b) buys `scout_field_visit` and applies the result to a spray decision, (c) diffs cash/NAV/lot choice, and (d) asserts the delta is attributable to the purchase; keep it provider-free so `bun run check` covers it.

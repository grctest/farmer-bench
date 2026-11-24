# Stage 7 — Profit (v4)

## Intended behavior

`prompts/27-irrigation-water-rights-farmer.md` §3.7 asks whether a fixed-seed 365-day irrigated year pays for water and energy, or whether irrigation costs exceed the yield it saves.

## Current state

**PARTIAL at benchmark level (source/artifact-verified, runtime not re-probed).** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit; `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Seed 1 improved from v3's −$56,346 to −478,835¢ but remains unprofitable; seeds 2–3 are profitable.

**Still open (IW-09 residual).** No committed seed-1 irrigated-vs-dryland validity scenario exists, so the specific question "does water timing pay for itself, and does an un-winterised field still get billed?" is not enforced by a regression. With IW-01/IW-03 now fixed, such a scenario would be meaningful.

## Fix

Add a paired with/without-irrigation seed-1 validity regression that fails when the irrigated run is not better off or still pays a burst bill. Do not add arbitrary constants.

## Verdict

The benchmark is profitable only on seeds 2–3 (seed 1 unprofitable); irrigation-specific comparative evidence is the remaining gap.

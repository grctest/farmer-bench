# Consequence audit — cherry orchard block

Audit of what follows neglected, delayed, mistimed or unfinished care of one `cherry` perennial block, derived from current source truth. Report directory: `prompt_results/consequences/crops/21-cherry-orchard/`. Overwrites the prior stub; `prior/` and `probes/` untouched (neither exists in this folder).

## Scope

- Entity under audit: `PERENNIAL_PROFILES.cherry` (label `Cherry orchard`), one block `PERENNIAL-<fieldId>`, its paid care (`prune_perennial_block`, `thin_perennial_fruit`), harvest (`harvest_perennial_block`), fruit lot `FRUIT-<fieldId>-<year>`, sale (`sell_perennial_fruit`), paid disposal, and `remove_perennial_block`.
- Coupling paths only: owner-hours, structure wear/NAV/liens, field history and `orchard_replant` succession, frost hardiness, weather/RNG, other blocks sharing owner-hours.
- Explicitly **not** in scope: annual `plant_field` crop paths (except the bypass attempt), parcels, labour crews, bins and buyer catalogues beyond the fruit outlet.

## Run identity

| Field | Value |
|---|---|
| Repository commit | `412ab859d65ce51726a7d079937577f6f7ede4d6` (2026-12-28, "changes") |
| Seed | `1` (default); seeds `2` and `3` not exercised |
| Ruleset | `standard` |
| Opening scenario | default 365-day opening (`buildStartingState`) |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days primary; 730-day and multi-year/bearing/removal claims derived statically from year-index arithmetic and `PERENNIAL_RUN_HORIZON_YEARS` |
| Realism seam | `realism_v1` not probed; weather seams (`weather.ts#frostHardinessForRunDay`, `weather.ts#dailyWeather`) read statically |

All dynamic ids (`<fieldId>`, `PERENNIAL-<fieldId>`, `FRUIT-<fieldId>-<year>`) are state-derived; no id is invented. Worked arithmetic uses a one-acre block as a labelled illustration (`A = 1`).

## Evidence classes

- **source-verified** — read directly in current `src/` and `lat.md/`; every material claim in this report carries this label unless noted.
- **committed-artifact** — checked-in test/catalog/doc evidence of intended behaviour (not runtime proof).
- **runtime-probed** — **none**. No fixed-seed public-dispatcher probe was authorized, so no runtime state, hash or call log is recorded. Tests, lint, typecheck, `lat check`, full checks and providers were not run.
- **historical** — prior `prompt_results/` content; used only to check what changed, never to establish status.

## Overall verdict

**Partially functional** (source-verified; runtime behaviour **Not verifiable** — not re-probed).

- **Technical support — Partially functional.** The block is establishable, priceable, persistable, observable, harvestable once it reaches bearing age, sellable, disposable and removable; duplicates and cash mints are guarded. Four substantive gaps and several observation/valuation gaps remain, documented in `findings-and-fixes.md`:
  - the `recordBlockSkippedYear` marker has no live production caller (skipped bearing years are only back-filled by a later harvest);
  - `recordBlockDiseasePressure` has no live caller (no in-season disease accrual; replant succession reads a stamp nothing writes);
  - a `sample`-grade fruit lot is refused at sale but keeps 65% book value inside NAV (no refusal stamp / NAV haircut);
  - `get_perennial_status` does not publish `noMonetizationPath` per block (only `paybackBeyondHorizon`);
  - plus low-severity observation/guard gaps (`nextTool` naming a closed-window tool, `disposePerennialFruitLot` without a lien guard, return-type drift).
- **Economic result — Not monetisable in horizon (correctly disclosed).** Cherry is a five-year-bearing, 1,000-chill-hour asset: establishment is 2,000,000¢/acre, bearing gross is 900,000¢/acre/year and the scored run horizon is 1 year (`PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1`). No cherry sale can exist in a 365-day or 730-day run; `harvestBlock` returns `NOT_BEARING` until the 5th crop year and `get_perennial_profiles` publishes `noMonetizationPath: true`. Any claim of in-horizon cherry monetisation would be a defect; none is present in source.

## Files written

- `README.md`
- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

## Coverage caveats

- Runtime was not re-probed (no authorization); every "does" claim is a static reading of the live call graph, with helper-only symbols called out explicitly.
- Seeds 2/3, `realism_v1` and multi-year live replays were not run; year-boundary claims are derived from `rngPhaseCoordinate`, `structuresWearNight`, `careSeasonStartYear` and `harvestBlock` age arithmetic.
- `perennialBlockFactor` noise is a seeded draw (`uniform(seed, 'agronomy.yield_noise', day, phase, 0)`), so exact lot quantity/value is seed/day dependent; the report gives the exact formula plus the resulting range before the clamp, and does not fabricate a point value.

# Findings and fixes — Tile drainage system (`DEFAULT_TILE_SYSTEM`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 3 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

## TD-03 — Medium: a missing or expired right at irrigation completion silently no-ops

- **Status:** OPEN — reproducible in current source.
- **Evidence (`source-verified`):** `engine/water-rights.ts#applyIrrigateCompletion:1110-1117` calls `ensureFieldWater(...)`; when it resolves `undefined` (expired/absent right) line 1117 returns state unchanged — no notice, ledger posting or work-order flag. The adjacent burst branch (`:1094-1109`) instead writes a durable notice with an enabling tool. A queued order completing after expiry consumes its slot with zero effect and no recovery hint.
- **Exact fix:** In `applyIrrigateCompletion`, when `resolved === undefined`, emit a typed `WATER_RIGHT_EXPIRED` / `NO_WATER_RIGHT` notice with `enablingTool:'buy_water_right'` and mark the work order failed, mirroring the burst branch.
- **Positive regression:** A right expiring in year 3 completing an order in year 4 produces a durable expiry notice and posts no cash.
- **Negative regression:** A live right completes normally with the usual energy debit and no spurious notice.

## TD-05 — Low: the projected advisory alias `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` remain uncallable by settlement

- **Status:** OPEN — confirmed limitation matching the prompt's advisory label, not a defect.
- **Evidence (`source-verified`):** `engine/yield.ts:89` defines `waterStressFactor`, exported at `:175` and only re-exported through `public/engine.ts:905` / `public/engine-production.ts:117`. Live water stress is `engine/soil.ts#waterStress` reached from agronomy. `engine/timing-curves.ts#lodgingLossFactor` has no production caller; live lodging loss is `yield.ts#lodgingStressFactor`. `source-verified`.
- **Exact fix:** Rename or tag the aliases as `Advisory` and document the single settlement authority; no wiring is implied.
- **Positive regression:** A grep for production `waterStress` resolves uniquely to `soil.ts#waterStress`.
- **Negative regression:** No settlement code imports either advisory alias.

## TD-06 — Verdict-level: economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run. Root `README.md`/`CHANGELOG.md` publish a whole-farm scripted-year baseline that is a `committed-artifact`, not a per-entity margin. Source arithmetic proves prices, capacities, decay floors, guard behavior and single-posting structure but not that a 365-day path reaches terminal state.
- **Exact fix:** With authorization, run a fixed-seed (seed 3) 365-day public-dispatcher season with and without the proposed fixes, recording NAV/cash/energy/tile deltas; repeat a second season for grid state, blowout history and decay persistence.
- **Positive regression:** A reproducible per-entity season shows balanced postings and a measurable drainage-attributable cash/NAV delta.
- **Negative regression:** An identical seed diverges, or a defect-driven margin appears (inert setback, divergent blowout notice, silent no-op).

## Resolved since the prior audit

- **TD-01.** Closed by `agronomy-field-weather.ts#blowoutProbabilityForField using soil.ts#slopePctForField and coverFractionForField`; blowout risk derives from field-slope/cover settlement inputs, not a hardcoded status slope.
- **TD-02.** Closed by `water-rights.ts#fieldSetbackDistancesFromFeatures / #withFieldSetbacks`; setback distances now have a producer.
- **TD-04.** Closed by `water-rights.ts drainage decay / maintenance / blowout writers`; the nightly decay, maintenance and blowout writers are live; "dead helper" prose is stale.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.

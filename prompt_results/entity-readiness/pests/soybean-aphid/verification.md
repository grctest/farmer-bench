# Verification — `soybean_aphid`

## Read (design intent)

- Root `README.md` and `CHANGELOG.md` in full.
- All non-test Markdown directly under `lat.md/`, with emphasis on
  `precision-agronomy.md`, `crops.md`, `weather.md`, `compliance-trade.md`,
  `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`,
  `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `simulation.md`,
  `season-workflows.md`, `invariants.md`, `state-model.md`, `crop-operations.md`,
  `scheduler.md`, `validity.md`, `environmental-systems.md`, `glossary.md` and
  the other domain docs; `lat.md/tests/**` and `lat.md/.cache/**` excluded.
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` used as
  the current implementation map. `plans/` and `deferred/` not used for status.
- The audit prompt `prompts/plan-prompt/pest-02-soybean-aphid.md` in full.
- Prior files in `prompt_results/entity-readiness/pests/soybean-aphid/` treated as
  historical leads only.

## Source inspected (current reality)

- `src/farmbench/engine/pests.ts` — profiles, pressure math, advisory helpers,
  settlement economics, scouting alerts (all key symbols, 1–1457).
- `src/farmbench/engine/agronomy.ts` — `pestPressureComponents`,
  `fieldPestQuality`, `fieldPestSuppression`, `weedCompletionCharges`,
  `fieldMoaResistance`, nightly tick and `settledPestProfileId` stamp.
- `src/farmbench/engine/crop-completion-harvest.ts` — disease-pressure branch,
  `settlementProfile`, `pestSettledValueFactor`/`pestSettlementEconomics`, lot
  `valueCentsPerUnit` and `pestEconomics`.
- `src/farmbench/engine/crop-zones.ts` — `diseaseInfectionPressure` live caller.
- `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/wildlife.ts`,
  `src/farmbench/engine/application-constraints.ts`,
  `src/farmbench/engine/spatial-nutrients-spray-health.ts` — resistance,
  beneficial and wildlife seams.
- `src/farmbench/tools/registry/field-work.ts`, `field-work-advisory.ts`,
  `field-work-resistance.ts`, `observability.ts`, `info-economy.ts` — public
  tool surface and gates.
- `src/farmbench/engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts`,
  `tick.ts`, `scoring.ts`, `market-sale-paths.ts`,
  `src/farmbench/engine/state/invariants.ts`, `src/farmbench/runner/dispatcher.ts`,
  `src/farmbench/catalog/data/crops/soybean.json` — observation, settlement,
  invariants, catalog value.
- Caller census by grep for every named helper in the prompt across `src/`.

## Configuration declared

seed `1` (declared persona, not executed), ruleset `realism_v1`, canonical
`standard` opening, horizon 365 days (4 phases/day).

## Not done

- No `bun test`, check chain, CI, or test harness of any kind (operator forbade).
- No fixed-seed public-dispatcher probe (no explicit operator authorization);
  runtime behavior **not re-probed**.
- No live model provider / LLM API.
- No source, test, catalog, config or `lat.md/` modifications.

## Evidence classes used

- **source-verified** — all stage gates and all five findings (SA-01…SA-05).
- **committed-artifact** — referenced only as historical lead (prior report,
  CHANGELOG entries); not used to establish current status.
- **runtime-probed** — none.
- **historical** — prior audit contents and plan/digest notes about advisory
  helpers; current status re-derived from source.

## Result

Overall **Partially functional**. Technical support is partially functional
(two High caller/input gaps, one Medium single-guild masking gap, two Low
documented/unmeasured gaps); economic viability **not verifiable** from a
source-only audit. A source-only audit can establish the SA-01/SA-02/SA-03
defects; it cannot claim the dispatcher path or a profitable 365-day aphid season.

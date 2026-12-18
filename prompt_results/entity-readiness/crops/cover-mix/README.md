# `cover_mix` — FarmBench individual-entity readiness audit (re-run)

Entity: `cover_mix` — "Cover crop mixes (crimson clover / rye / radish)".
Prompt: `prompts/plan-prompt/crops-15-cover-mix.md`.
Report folder: `prompt_results/entity-readiness/crops/cover-mix/`.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** partial. The catalog identity, three-species seed rows,
  null price/yield, 38 lb/ac N credit, 5,000¢/ac service credit, rotation carryover,
  GDD/phenology, weather and no-grain-lot guard all have live source producers. But
  the advertised **interseed seam** (`plant_intercrop` → `terminate_intercrop`) does
  **not** post the service credit or the weed-pressure effect and banks a
  biomass-independent N credit, and a separate **forage bale/sale path mints cash
  from cover-mix biomass** despite `cover_crop` being unsellable-by-design.
- **Economic viability: not established.** The service credit is a book credit
  (cash + `other_income` + scoring steward signal), not a buyer sale; no fixed-seed
  season was replayed, and a real cash bypass exists.

## Persona / configuration record

| Field | Value |
|---|---|
| Seed | `1` (fixed; **declared only**, runtime not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `standard` |
| Horizon | 365 days (one crop year) |
| Provider / LLM | none invoked |
| Dispatcher probe | skipped (no operator authorization); runtime behavior not re-probed |
| Tests / check chain | not run (operator prohibition) |

## Evidence classes

- **source-verified** — derived from current source files read for this audit.
- **committed-artifact** — CHANGELOG / committed docs; dated evidence, not proof of today's behavior.
- **historical** — the prior report in this folder, used only as a lead.
- **runtime-probed** — none in this audit (no fixed-seed dispatcher probe).

No claim in this report relies on a runtime success. Source-derived impossibility
and source-derived economic bypasses are stated as such.

## Stage index (section 3)

Each stage has its own document with an evidence matrix, the full trace, and gate
assessment (E = Exposed, R = Reachable, X = Executed, F = Effective,
O = Observable/recoverable, S = Settled/durable, P = Repeatable/economical).

| # | Stage document | Result |
|---|---|---|
| 1 | [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md) | fully functional |
| 2 | [stage-02-site-soil.md](stage-02-site-soil.md) | partially functional |
| 3 | [stage-03-nutrition.md](stage-03-nutrition.md) | partially functional |
| 4 | [stage-04-weather-climate.md](stage-04-weather-climate.md) | fully functional |
| 5 | [stage-05-management-practices.md](stage-05-management-practices.md) | partially functional |
| 6 | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | partially functional |
| 7 | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | partially functional |
| 8 | [stage-08-termination-timing.md](stage-08-termination-timing.md) | partially functional |
| 9 | [stage-09-termination-execution-grading.md](stage-09-termination-execution-grading.md) | partially functional |
| 10 | [stage-10-service-economics.md](stage-10-service-economics.md) | partially functional |
| 11 | [stage-11-storage-residue.md](stage-11-storage-residue.md) | partially functional |
| 12 | [stage-12-unsellable-by-design.md](stage-12-unsellable-by-design.md) | not functional |
| 13 | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | not verifiable |

[stages.md](stages.md) is an index only; [findings-and-fixes.md](findings-and-fixes.md)
carries every finding with exact fixes and regression scenarios;
[verification.md](verification.md) records what was read, configuration,
"Resolved since prior audit", and what was not re-probed.

## Top findings (detail in findings-and-fixes.md)

1. **CM-01 (Critical)** — cover-mix biomass can be mowed/baled into a `hay` lot and
   sold for cash via `sell_forage`; the `cover_crop` no-sale rule is bypassed at that
   outlet.
2. **CM-02 (High)** — the advertised interseed termination path posts neither the
   5,000¢/ac service credit nor the weed-pressure reduction; its N credit is a flat
   43 kg/ha, not biomass-driven.
3. **CM-03 (Medium)** — `get_field_status` publishes the cover-mix bulletin (biomass,
   N-credit potential, termination window, next tool) only for a whole-field stand;
   an interseeded cover_mix gets none of it.

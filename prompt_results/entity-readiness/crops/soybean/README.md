# The soybean-field farmer (FarmBench individual-entity audit)

Source-first audit of `prompts/plan-prompt/crops-03-soybean.md` for the single
entity `soybean` ("Soybeans"). Re-derived from the current tree on 2026-12-29.

## Verdict

**Functional — all ten audit findings are implemented and verified (2027-01-02).**

Every finding SB-01..SB-10 from the 2026-12-29 audit is closed: the zoned
planting path now shares the calibrated soybean date curve and the RMA
day-166 coverage void (SB-01), the Sep 25–Nov 15 harvest window is enforced on
whole-field, zoned and contractor paths (SB-02), standing shatter accrued after
maturity is consumed at harvest (SB-03), soybean wet-harvest sprout damage is
modelled (SB-04), the dead helper/export items are resolved (SB-05/SB-06), the
ET rainfed-vs-irrigated counterfactual is published on `get_field_status`
(SB-07), the cold-seedbed wording matches the documented advisory gate (SB-08),
the replant target matches the catalog final stand (SB-09), and one canonical
variety authority drives both the guide and planting (SB-10). See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) for the
per-finding file, test and probe evidence.

The economic result below remains uncomputed — no fixed-seed 365-day
dispatcher run was executed. The source-derived catalog terms and the audit
evidence that preceded implementation are retained verbatim in the sections
that follow.

### Original audit verdict (2026-12-29)

**Partially functional.**

- **Technical support**: the soybean life cycle is broadly implemented and
  reachable in source — catalog identity and 140,000 seeds/ac population,
  soil/site pricing, GDD/phenology, ET water stress with the published Ky
  curve, planting calendar and final-planting coverage, work-order planting,
  scouting/PHI/REI spray gates, combine-settings harvest, 60 lb/bu grading and
  the 18% severe-moisture gate, settled sale pricing across outlets, the
  IP/high-oleic specialty programmes with identity gates, the legume N credit
  and +2% rotation quality, storage spoilage/EMC/shrink, contract fallback,
  ledger/NAV and invariants. The gaps are consequential: the default (zoned)
  planting path bypasses the calibrated soybean planting curve and the RMA
  day-166 coverage void (SB-01), the Sep 25–Nov 15 harvest window is not
  enforced (SB-02), and the standing-shatter loss accrued after maturity is
  published but never consumed at harvest (SB-03). Six Low findings cover dead
  helpers, advisory-only cold-seedbed gating, drifted replant target/variety
  authorities and a mis-stated observability claim.
- **Economic result**: not computed. No fixed-seed 365-day dispatcher run was
  executed (runtime probing was not authorised). Source-derived catalog terms
  exist (70 bu/ac ceiling at 1,150 ¢/bu = 80,500 ¢/ac gross; seed ≈ 6,200–8,050
  ¢/ac; reference N 30 lb/ac ≈ 1,650 ¢/ac at 55 ¢/lb; P/K, lime, protection,
  fuel, drying, 3 ¢/pt shrink, freight, insurance and custom work are further
  deductions). Neither that arithmetic nor a single seed establishes soybean
  profitability, and the SB-01/SB-02/SB-03 settlement gaps change realised
  economics.

## Provenance and evidence classes

- `source-verified` — all statements in the evidence matrices were checked
  against the current `src/` tree and `lat.md/` documentation on 2026-12-29.
- `committed-artifact` / `historical` — not relied on for current status.
- `runtime-probed` — none. No fixed-seed dispatcher probe, `bun test`, check
  chain or live model provider call was run. Runtime behaviour is marked
  "not re-probed".
- Fixed context for any future probe: seed to be fixed by the operator;
  ruleset `standard`; opening scenario `single` (1 m cells, zones and grid
  enabled, two opening zones per field); horizon 365 days, one crop year.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-site-and-soil.md](stage-02-site-and-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-climate.md](stage-04-weather-climate.md)
- [stage-05-management-practices.md](stage-05-management-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution-grading.md](stage-09-harvest-execution-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage-spoilage.md](stage-11-storage-spoilage.md)
- [stage-12-unsellable-output.md](stage-12-unsellable-output.md)
- [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md)

## Method

- Read: all non-test Markdown directly under `lat.md/` (excluding
  `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
  `CHANGELOG.md`; primary focus on `crops.md`, `crop-operations.md`,
  `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`,
  `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`.
- Traced from `TOOL_REGISTRY` through `providerVisibleTools`,
  `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`,
  `normalizeToolArgKeys` and `invokeTool` to handlers, engine mutations,
  scheduler/Night callers, persisted state, observation, ledger/NAV and
  invariants.
- No source, tests, catalogs, config or `lat.md/` files were modified.


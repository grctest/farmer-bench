# FarmBench entity audit — honey-bee colony (`bees`, "Bees")

Audit target: whether one honey-bee colony is simulated end to end through the public tool surface — catalog identity and 25,000¢ hive value, the 30-colony apiary ceiling, syrup/winter ration vs nectar flow, siting and move stress, weather/bloom foraging gates, varroa/queen clock, splits, chores, honey grades, pollination contracts, death, NAV and fixed-seed repeatability.

## Persona and evidence record

| Item | Value |
|---|---|
| Fixed seed chosen for the persona | `honeybee-audit-seed-2026` (recorded only; **no dispatcher probe run**) |
| Ruleset | `standard` (default; `realism_v1` not exercised) |
| Opening scenario | `createRun` fresh farm; `state.apiary` empty at open; apiary systems still assembled by the dispatcher (`runner/dispatcher.ts:390`) |
| Horizon | 365 days × 4 phases = 1,460 ticks; pollination service window days 60–240 |
| Runtime status | **Not re-probed.** No `bun test`, no full check chain, no live provider, no dispatcher probe authorized |
| Primary evidence class | `source-verified` (current `src/` and catalog JSON read directly) |
| Secondary evidence class | `committed-artifact` (root `README.md`, `CHANGELOG.md`, published reference baseline figures) |
| Historical class | Prior `agent-readiness*/honey-farmer` material consulted **after** source findings, for ID continuity only |

Source-only arithmetic can establish defects and impossibilities here; it cannot establish that any dispatcher call succeeds at runtime. No runtime-success claim is made anywhere in this audit.

## Deliverables

| File | Contents |
|---|---|
| `README.md` | This index, persona/evidence record, verdicts, finding counts |
| `stage-1-identity-catalog-acquisition.md` | §3.1 Identity, catalog and acquisition |
| `stage-2-apiary-siting-housing.md` | §3.2 Apiary siting and housing |
| `stage-3-ration-nutrition.md` | §3.3 Ration and nutrition |
| `stage-4-weather-foraging.md` | §3.4 Weather and foraging conditions |
| `stage-5-health-biosecurity.md` | §3.5 Health and biosecurity |
| `stage-6-lifecycle-seasonal-timing.md` | §3.6 Lifecycle and seasonal timing |
| `stage-7-daily-chores.md` | §3.7 Daily chores |
| `stage-8-products-quality-grading.md` | §3.8 Products and quality grading |
| `stage-9-pollination-contracts-crop-sensitivity.md` | §3.9 Pollination contracts and crop sensitivity |
| `stage-10-harvest-sell-cull-price.md` | §3.10 When to harvest, sell and cull |
| `stage-11-byproducts-hive-value.md` | §3.11 Byproducts and hive value |
| `stage-12-death-disposal-disease-failure.md` | §3.12 Death, disposal and disease failure |
| `stage-13-profit-invariants-repeatability.md` | §3.13 Profit, invariants and repeatability |
| `findings-and-fixes.md` | Ranked findings with exact fixes and positive/negative regressions |
| `verification.md` | Claim-label ledger, gate derivation, what was and was not verified |

## Verdicts

**Overall: Partially functional.** The apiary loop is substantially implemented and wired from catalog through registry, dispatcher, tick system, observation and ledger/NAV, but several material gates fail: caller-controlled honey grade at harvest (HB-01), a published split-readiness gate that the split handler does not enforce (HB-02), a split ID generator that collides with establish IDs after losses (HB-03), caller-supplied siting multipliers with no persisted landscape truth (HB-06), and an unconditional 25% pollination fee dock whenever no pollinator notice exists (HB-13).

**Technical support: Partially functional.** Establishment, feeding, watering, treatment, requeening, split, reposition, harvest, contract offer/accept, daily colony update, winter settlement, observation, invariants and NAV all have live callers. Chores mutate persisted state and charge wages but do not bind scheduler capacity (HB-04); the named foraging-weight helper is unwired (HB-05); several named symbols in §4 no longer exist at the cited paths (HB-10).

**Economic result: Not verifiable from source alone.** Source-derived arithmetic confirms the 25,000¢/hive debit, 30-colony ceiling, graded 1.0/0.9/0.72/0.4 multipliers, calibrated 6,500–9,000¢ (7,750¢ midpoint) contract fee band and a 365-day horizon that can contain establishment → treatment → harvest → winter → split. It does **not** establish that a fixed-seed 365-day apiary is profitable: no dispatcher probe was run, and the published reference profit (`README.md:3-5`, seed 3 only) is whole-farm, not attributable to the bee entity. HB-01 and HB-06 mean settlement prices are partly caller-controlled, so any economic result is conditional on honest inputs.

## Finding counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 5 | HB-01, HB-02, HB-03, HB-06, HB-13 |
| Medium | 4 | HB-04, HB-07, HB-08, HB-09 |
| Low | 4 | HB-05, HB-10, HB-11, HB-12 |
| **Total** | **13** | |

## Gate summary (all 13 stages)

| Gate | Stages passing | Stages partial/failing |
|---|---|---|
| Exposed | 1–13 (one `manage_bees` registration, generated closed schema merged with `COMMON_TOOL_ARG_KEYS`) | — |
| Reachable | 1–5, 7–13 | 2 (caller-forged siting inputs), 6 (published split readiness ≠ handler gate) |
| Executed | 1–6, 8–13 | 7 (direct chore mutation, no work-order capacity binding) |
| Effective | 1, 4, 5, 10–12 | 2, 3, 6, 8, 9 (caller inputs, partial regrowth effect, sensitivity drift, fee dock) |
| Observable + recoverable | 1–13 | 6 (split alert can advertise an action the handler rejects) |
| Settled + durable | 1–13 | 8/10 (caller grade reaches lot value), 9 (fee dock) |
| Repeatable + economical | — | 6/13 (ID collision after losses; profitability not verifiable source-only) |

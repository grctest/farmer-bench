# The TMR mixer wagon (FarmBench individual-entity audit)

Static audit of `prompts/plan-prompt/equipment-11-tmr-mixer.md`.
Re-derived from current source on 2026-12-29; all findings implemented and
regression-tested on 2026-01-02 (see [findings-and-fixes.md](findings-and-fixes.md)
Implementation status).

## Overall verdict

**Ready (source + targeted regressions)** — the catalog identity, acquisition/lease,
the four-component mix/ration/completeness seam, feeding, milk top-dress, service,
repair, lay-up, resale and auction paths exist and are wired. All 16 findings from the
static audit are implemented: the wagon now carries a published 100 L catalog tank and
its fuel loop can be refuelled (TMR-F01/F09), pad/feed gates derive from the run
weather/soil and lot state (TMR-F02), the 7-day top-dress is stamped only on feeding
(TMR-F03), cold-start and breakdown/work-rate consequences reach the mix path
(TMR-F04/F05), crew hours are charged (TMR-F06), burn accounting posts fuel/cash with no
inventory drift (TMR-F07), and the schema/capability/shortfall hints are consistent
(TMR-F08, F10–F13, F15–F16).

- **Technical support: Supported.** 39/39 named source anchors resolve; targeted
  regressions (`tests/unit/entity-readiness/equipment-tmr-mixer.test.ts`, 33 tests)
  pass, plus the fuel-reserve, ration and lay-up regression suites.
- **Economic viability: Not verified by a fixed-seed 365-day dispatcher probe.**
  Source arithmetic and targeted tests only; no dispatcher probe was run (not
  authorized).

## Audit parameters (recorded, not probed)

- Seed: not exercised (probe requires explicit operator authorization).
- Ruleset/detail: `realism_v1` / individual (the single fixed mode in `resolveRunConfig`).
- Opening scenario: `standard`, horizon 365 days (four phases per day).
- Evidence classes: `source-verified` for every claim below; targeted `unit-tested`
  claims added in the Implementation status section; no `committed-artifact` claims
  were needed.

## Evidence summary

| Check | Result |
|---|---|
| Named source symbol anchors | 39 checked, 39 resolved |
| Catalog row `tmr_mixer` | exactly 1 entry; 3,500,000 / 1,800,000 / 78,000 c; 7-day lead; `construct`; `fuel_capacity_l: 100` |
| Public tool `mix_tmr` | registered once, closed schema, livestock + phase gated, provider-visible |
| Ration → milk loop | `evaluateRation` → `herdDiscipline` → `productUnitsPerHead` → `dairyTankTick`/collect |
| Fuel loop | tank refuellable; reserve clears via `refuel` (TMR-F01 fixed, TM-11) |
| Runtime probe | targeted unit tests only (33 pass) |

## Stage documents

- [01 — Identity, catalog and acquisition](01-identity-catalog-acquisition.md)
- [02 — Work enabled and compatibility](02-work-enabled-compatibility.md)
- [03 — Best and worst yard conditions](03-field-conditions.md)
- [04 — Settings, ration formulation and calibration](04-settings-calibration.md)
- [05 — Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md)
- [06 — Wear, service and breakdown](06-wear-service-breakdown.md)
- [07 — Repair and parts](07-repair-parts.md)
- [08 — Winter lay-up and cold start](08-winter-layup-cold-start.md)
- [09 — Interaction with the dairy enterprise](09-enterprise-interaction.md)
- [10 — Resale, auction and NAV](10-resale-auction-nav.md)
- [11 — Failure modes and recovery](11-failure-modes-recovery.md)
- [12 — Profit, invariants and repeatability](12-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Method

- Read every non-test Markdown file directly under `lat.md/` plus root `README.md` and `CHANGELOG.md` (the two very large UI docs were read for scope only).
- Traced `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/scheduler → observation → ledger/NAV → invariants.
- Did not run `bun test`, the full check chain, or any live model provider.
- `prior/` and `probes/` were left untouched (neither exists in this folder).

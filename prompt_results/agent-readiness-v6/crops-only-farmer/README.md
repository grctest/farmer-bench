# The strictly crops-only farmer - agent-readiness v6 audit

Audit of FarmBench for one narrow strategy: a strictly crops-only farmer who
plants, tends, harvests, stores and sells crops for a full 365-day season through
the public tool surface, never buying livestock and never using bee, orchard or
animal tools.

## Verdict

**Overall: Partially functional.**

| Result | Verdict | Basis |
| --- | --- | --- |
| Technical support | **Partially functional** - the crops loop is registered, reachable and dispatches through real handlers, and the ledger/invariants settle; but the default zoned settlement path under-prices plant/spray/harvest, three state-sequence defects can surface as harness errors, and the canonical crops-only driver's split fields violate the realism-zone invariant. | Source-verified in `src/farmbench/**`; see the stage documents and [findings-and-fixes.md](findings-and-fixes.md). |
| Economic viability | **Not demonstrated; leans not viable.** No fixed-seed crops-only run reaches a proven positive margin. The committed reference year is unprofitable on seeds 1-3 (`-$230,459.70 / -$275,082.02 / -$165,979.81`) with zero harvested crop lots, and the crops-only driver band is documented at ~0.35x opening NAV (floor rebased to 0.3). | Committed artifact `docs/reference/scripted-year-baseline.json`; source-verified `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS`. |

Neither generic reference profitability nor one seed establishes persona
profitability; here no seed establishes it at all, and the only committed numbers
are losses.

## Persona and run record

| Knob | Recorded value | Evidence class |
| --- | --- | --- |
| Seed | `1` (fixed; cross-checked against published seeds 2 and 3 in the baseline) | committed-artifact |
| Ruleset / difficulty | `standard` difficulty; `resolveRunConfig` resolves `rulesetId: 'realism_v1'` | source-verified (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | Canonical `createRun` opening: one 40-acre leased field with two opening zones, 10-machine starting fleet, 1,000-bu hopper bin, $100,000 cash, $50,000 operating line; the base opening also carries a 60-head layer flock the crops-only agent must not use | source-verified (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Horizon | 365 days = 1,460 ticks, 4 phases/day | source-verified (`src/farmbench/core/calendar.ts`) |
| Probe authorization | None. No `runtime-probed` claim appears in this report. | operator constraint |

## Stage verdicts

| # | Stage | Verdict | Document |
| --- | --- | --- | --- |
| 1 | Orientation | **Fully functional** | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Acquisition | **Fully functional** | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3 | Work orders | **Partially functional** | [stage-3-work-orders.md](stage-3-work-orders.md) |
| 4 | Tending | **Partially functional** | [stage-4-tending.md](stage-4-tending.md) |
| 5 | Harvest and storage | **Partially functional** | [stage-5-harvest-and-storage.md](stage-5-harvest-and-storage.md) |
| 6 | Marketing | **Partially functional** | [stage-6-marketing.md](stage-6-marketing.md) |
| 7 | Profit | **Not functional as an economic demonstration** (mechanics settle; economics unproven and negative) | [stage-7-profit.md](stage-7-profit.md) |

## Findings at a glance

Full detail, exact fixes and regression scenarios:
[findings-and-fixes.md](findings-and-fixes.md).

| Id | Severity | One line |
| --- | --- | --- |
| COF-01 | High | No fixed-seed crops-only margin; committed reference year loses money on seeds 1-3 with zero harvested crop lots, and the crops-only band admits a ~65% loss. |
| COF-02 | High | `sell_spot` lien guard and preflight resolve a different lot than settlement when no `lotId` is passed. |
| COF-03 | High | Zoned D/E settlement (the default on every opening field) is a reduced re-implementation of whole-field plant, spray and harvest pricing. |
| COF-04 | High | Zoned harvest lot id is not order-unique; a second harvest of one crop in one zone/year trips the inventory-lot invariant. |
| COF-05 | High | `place_limit_order` allocates `SCHED-<length+1>`, which collides after a resting order is consumed. |
| COF-06 | High | The crops-only lifecycle driver splits the field without rebuilding zones/gridRef, so its plant is refused `CAPACITY_EXCEEDED`. |
| COF-07 | Medium | Inter-zone pest/disease spillover compounds once per zone commit instead of once per tick. |
| COF-08 | Medium | `settle_elevator` with a non-positive `quantityBu` throws an engine `RangeError` classified as `HARNESS_ERROR`. |
| COF-09 | Medium | `BIN_FULL` notice points at the unregistered tool `sell_grain`. |
| COF-10 | Low | `cropSaleRedirectFor` reports `lots[0].unit` for mixed-unit stock when no lot is named. |
| COF-11 | Low | `harvestToInventory` rounds every unit to whole numbers; sub-unit weight harvests can mint zero-quantity lots. |
| COF-12 | Low | The spray max-rate precheck reads only `rateLPerAcre` while the schema requires `rate_l_ac`/`rateLPerAc`. |

No Critical finding was proven from source.

## Method and limits

- Source-only audit. No tests, no full check chain, no live provider, no
  dispatcher probe (no operator authorisation).
- Every material claim is labelled `source-verified`, `committed-artifact`,
  `runtime-probed` (none) or `historical`.
- Design docs were read before source (`lat.md/` non-test Markdown, `README.md`);
  `plans/` and `deferred/` were not read.
- No source, test, catalog, configuration or `lat.md/` file was modified by this
  audit.
- The instruction file `/tmp/opencode/audit-run-instructions.md` named by the
  task was not present on disk; the scenario prompt supplied the full
  instruction set and was followed directly (see
  [verification.md](verification.md)).
- An earlier partial report was consulted only as a lead; every finding was
  re-derived from current source and renumbered `COF-*` to avoid colliding with
  the historical `CRO-*` ids.

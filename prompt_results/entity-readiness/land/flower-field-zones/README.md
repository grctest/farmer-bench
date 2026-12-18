# Flower field zones — individual-entity audit index

Audit target: `flower_field_zones` ("Zoned fields for repeat-cut flowers") in the current FarmBench source at commit `4c62961e3` (prior report used `04d291f4c`). This is a **source-verified** audit of the current codebase; prior findings in this folder are treated as historical leads only.

## Overall verdict

**Partially functional.**

- **Technical support:** Partial. Zoned flower identity, catalog planting, per-zone cut counters, unique per-zone/per-cut bunch lots, no-bushel units, grade derivation, fan-out, rotation memory, NAV settlement and rollover pinning are all present and wired. Three material gaps remain: (1) the zone GDD/base-temperature tables have no flower entries and the agent-facing crop guide publishes a null flower GDD target; (2) the zoned flower cut does not apply the serviceable-cooler gate that the whole-field cut and every sale outlet enforce; (3) per-zone weather does not exist — all zones of a field share one tMin/tMax/hail/wetness reading.
- **Economic viability:** **Not verifiable** from a source-only audit. No dispatcher/365-day run was executed (no operator authorization for a fixed-seed probe). Committed reference/profit artifacts are dated evidence, not proof of today's source. No profitability claim is made for any seed.

## Audit persona (recorded, not executed)

| Item | Value |
|---|---|
| Seed | `'1'` (static-analysis coordinate only; no runtime probe) |
| Ruleset | `realism_v1` — single realism mode, `SPATIAL_DEFAULTS` zones + grid on, `cellM: 1` |
| Opening scenario | `standard` (canonical opening, `CANONICAL_OPENING_ID`) |
| Horizon | 365 days/year; two crop years (day 365 → 730) for the year-boundary check |
| Scope | Zoned `cut_flowers` and `sunflower_flowers` only; adjacent systems only where a zone action depends on them |
| Evidence classes | source-verified (all current claims), historical (prompt/prior-artifact leads), committed-artifact (dated docs only), runtime-probed (**none**) |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — (no core-loop blocker, state-corruption path, harness crash or money mint found) |
| High | 3 | FFZ-01 (cooler gate; prompt FFZ-01), FFZ-02 (flower GDD tables; prompt F-11 / prior F-11a), FFZ-03 (per-zone weather; prompt FFZ-03) |
| Medium | 1 | FFZ-04 |
| Low | 2 | FFZ-05, FFZ-06 |

## Documents

| File | Stage / purpose |
|---|---|
| [stage-1-identity-and-zone-creation.md](stage-1-identity-and-zone-creation.md) | Identity, catalog, zone creation |
| [stage-2-per-zone-planting.md](stage-2-per-zone-planting.md) | Per-zone planting and crop identity |
| [stage-3-gdd-maturity-cut-parity.md](stage-3-gdd-maturity-cut-parity.md) | Per-zone GDD, maturity, repeat-cut parity |
| [stage-4-zone-weather-soil.md](stage-4-zone-weather-soil.md) | Zone weather, soil and trafficability |
| [stage-5-zone-cut-work-orders.md](stage-5-zone-cut-work-orders.md) | Zone-scoped cut work orders |
| [stage-6-bunch-units-no-bushel.md](stage-6-bunch-units-no-bushel.md) | Bunch/stem units and no-bushel-fallback rule |
| [stage-7-quality-unique-lot-ids.md](stage-7-quality-unique-lot-ids.md) | Per-zone quality and unique lot IDs |
| [stage-8-heterogeneous-rollup.md](stage-8-heterogeneous-rollup.md) | Heterogeneous rollup and observation |
| [stage-9-rotation-memory.md](stage-9-rotation-memory.md) | Rotation memory and repeat seasons |
| [stage-10-failure-modes.md](stage-10-failure-modes.md) | Failure modes and recovery |
| [stage-11-profit-invariants.md](stage-11-profit-invariants.md) | Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact file/symbol fixes and regressions |
| [verification.md](verification.md) | Evidence classes, what was checked, limits |

## Evidence legend

- **source-verified** — derived by reading current `src/` and `lat.md/` at the stated commit.
- **committed-artifact** — dated doc/artifact statement; not proof of current runtime behavior.
- **runtime-probed** — none in this audit.
- **historical** — carried from the prompt notes or prior report; cross-checked against current source before reuse.

Runtime behavior was **not re-probed** (no fixed-seed dispatcher probe; operator authorization absent). A source-only audit can establish a defect or an impossibility but cannot claim a dispatcher path succeeds.

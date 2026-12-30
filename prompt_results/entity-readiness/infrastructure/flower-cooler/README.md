# Flower cooler — FarmBench individual-entity audit

Prompt: `prompts/plan-prompt/infrastructure-09-flower-cooler.md`. Re-derived source-first on 2026-12-29 from the current tree (`src/` and `lat.md/`). No runtime probe was executed.

## Verdict

**Partially functional** (source-verified, not runtime-probed).

- **Technical support:** the cooler asset kind, build path, bunch capacity gate, `hold_flowers` entry gate, nightly vase-life decay, grade→price settlement, weather/flood damage, repair, NAV/resale and observation are all live and reachable in source. Two defects break the loop in normal play: a whole-field bunch lot exceeds the 2,400-bunch capacity and `hold_flowers` has no partial-accept or lot-split path (FC-H1), and an *unheld* lot still decays on the cooler setpoint stamped at harvest (FC-H2).
- **Economic result:** not evidenced. No fixed-seed 365-day dispatcher run was executed, so cooler profitability is not established (see `13-profit-repeatability.md`).

Persona assumptions for the (unexecuted) probe: seed `3`, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days (2 seasons).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-construction.md](02-construction.md)
- [03-capacity-entry-gate.md](03-capacity-entry-gate.md)
- [04-holding-setpoints.md](04-holding-setpoints.md)
- [05-nightly-decay.md](05-nightly-decay.md)
- [06-decay-to-price.md](06-decay-to-price.md)
- [07-inspection-failure-repair.md](07-inspection-failure-repair.md)
- [08-enabling-tool.md](08-enabling-tool.md)
- [09-operating-cost-labour.md](09-operating-cost-labour.md)
- [10-observation-recovery.md](10-observation-recovery.md)
- [11-resale-nav.md](11-resale-nav.md)
- [12-failure-modes.md](12-failure-modes.md)
- [13-profit-repeatability.md](13-profit-repeatability.md)

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | every anchor, predicate, handler, caller, ledger entry and invariant below |
| `committed-artifact` | the existing unit suite (`tests/flower-cooler.test.ts`, `tests/unit/engine/cooler-build-placement.test.ts`) |
| `runtime-probed` | none (no dispatcher run in this pass) |
| `historical` | prior audit IDs F-C1…F-C6 / FC-L2 / FC-L1 as cross-checked against today's source |

## Summary of open findings

| ID | Severity | Title |
|---|---|---|
| FC-H1 | High | Whole-harvest bunch lot exceeds cooler capacity; no partial accept / lot split |
| FC-H2 | High | Unheld bunches decay on the cooler setpoint stamped at harvest |
| FC-M1 | Medium | No action can change or correct holding setpoints |
| FC-M2 | Medium | `COOLER_FULL` enabling tool points at `sell_product`, not the florist outlet |
| FC-M3 | Medium | Only one cooler id exists; `flowerCoolingGate` always picks `coolers[0]` |
| FC-L1 | Low | Operating cost posts for an empty or failed cooler |
| FC-L2 | Low | Observation `failed` ignores linked-asset failure used by the gate |
| FC-L3 | Low | Observation omits nights-held and spills spoilage/`storageStructureId` |

Resolved and not re-reported: F-C1/F-C2 build + `COOLER_FULL`, F-C3/F-C4 gating + operating cost, F-C5 nightly decay, F-C6 economics (still unevidenced, see 13).

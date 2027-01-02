# Flower cooler — FarmBench individual-entity audit

Prompt: `prompts/plan-prompt/infrastructure-09-flower-cooler.md`. Re-derived source-first on 2026-12-29 from the current tree (`src/` and `lat.md/`). No runtime probe was executed.

## Verdict

**Technical support: fully functional** (re-verified 2027-01-02, source + targeted regression tests).

- **Technical support:** every capability flagged in the original audit is now live, reachable and enforced: the whole-field bunch lot is cooled in slices (optional `hold_flowers quantity`) and harvest caps the cut at cooler room; unheld bunches decay on the 24 °C no-cooler curve; `manage_storage action=set_cooler_setpoint` writes/corrects the 1–8 °C / 85–98 % RH setpoint; `COOLER_FULL` names `sell_direct`; a second cooler builds (`flower_cooler_2`) and the gate prefers the cooler with the most room; idle or failed coolers post no operating cost; the observation follows the cooling gate and publishes `nightsHeld`; `get_storage_status.flowerLots` publishes `storageStructureId` and `nightsHeld`.
- **Economic result:** still not evidenced. No fixed-seed 365-day dispatcher run was executed (computing limits), so cooler profitability is not established (see `13-profit-repeatability.md`).
- **Original audit snapshot (preserved):** Partially functional (source-verified, not runtime-probed). FC-H1 and FC-H2 broke the loop in normal play; now resolved — see the "Implementation status" section appended to `findings-and-fixes.md`.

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

**Implementation status (2027-01-02):** all eight findings FC-H1, FC-H2, FC-M1, FC-M2, FC-M3, FC-L1, FC-L2, FC-L3 are implemented and verified by targeted regression tests — see the "Implementation status" section appended to [findings-and-fixes.md](findings-and-fixes.md) and the command log in [verification.md](verification.md). The only remaining open item is the unexecuted 365-day economics probe (environment/compute-limited, not a code defect).

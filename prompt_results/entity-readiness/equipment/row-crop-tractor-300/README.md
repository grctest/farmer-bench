# The row-crop tractor (300 hp) (`row_crop_tractor_300`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Finding |
|---|---|
| Technical support | End-to-end source wiring is present for all 12 stages: catalog load, acquisition, T3 power gate, wear/fuel/grounding, calibration, service/breakdown, repair, lay-up/cold start, enterprise binding, auction/NAV, failure recovery and invariant/dispatcher settlement. |
| Economic viability | **Not established.** No fixed-seed 365-day run was executed. A used unit bought at 8,400,000¢ mints NAV of about 3,480,000¢ (≈59% below price); the 21-day lead and 26 L/h burn materially constrain the year. |

One machine entity: `row_crop_tractor_300`, tier T3, 300 hp, 30 kph `working_speed_kph`, 26 L/h, 500 L tank, `transport_machine`, absent from `starting_fleet` so the agent must acquire it. New 16,000,000¢ / used 8,400,000¢ / lease 360,000¢/month, 21-day lead. It powers T3/tractor-mounted implements (including the 200 hp beet lifter and 150 hp 16-row planter).

**Evidence discipline.** This is a source-first audit. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No `bun test`, no check chain, no live model provider, and **no fixed-seed dispatcher probe** was run (not authorized), so runtime behavior was not re-probed and no path is claimed to succeed at runtime.

Findings: **Medium 1, Low 2** (0 Critical, 0 High). Three prior-era findings are **resolved since prior audit** (cold-exposure cap, calibration coverage, and the shared COMMON/F-EQ remediations); see `findings-and-fixes.md#Resolved-since-prior-audit`.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Partially functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Fully functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and resolved-since-prior-audit items.
- [verification.md](verification.md) — evidence classes, sources inspected, probes and limits.

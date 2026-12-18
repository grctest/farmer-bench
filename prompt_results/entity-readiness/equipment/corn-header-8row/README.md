# The corn-header operator (`corn_header_8row`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Partial. Catalog identity, distinct new/used/lease prices, 7-day queued delivery, combine-mount gate, crop scope (`corn_early` stays a corn alias, never soybean), header-switch hours, wear/breakdown/grounding, repair-and-parts, storm/flood/cold lay-up, storage gates, the priced 18% soybean mismatch, auction/resale and ledger/NAV settlement are all source-wired with live callers. One High binding hole remains at work-order activation (`resolveMachineBinding` accepts a catalog `headerId` without an owned, delivered fleet record), and settings/loss provenance remain partial. |
| Economic viability | **Not established.** No fixed-seed dispatcher run was executed (operator forbids tests/probes). Source arithmetic shows a used purchase mints machinery NAV at 478,500c against 1,155,000c paid — a ~59% instantaneous drop — and a header at its rated 8 kph still takes a 0.9% rotor loss in the live crop-completion path. Neither generic reference profitability nor one seed proves header profitability. |

## Persona, seed and evidence basis

- **Fixed seed recorded (not executed):** `ch8-audit-seed-2026`. **Ruleset:** `standard`. **Opening scenario:** the shipped opening fleet with `corn_header_8row` at condition 60 and the published 700,000c catalog resale anchor; the scenario stamps the persisted resale through `withRecomputedResale` to the engine's same-day cash quote (525,000c after the 0.75 retained haircut at engineHours 0). **Horizon:** 365 days / 1,460 ticks / four phases per day.
- **No runtime probe.** No `bun test`, no full check chain, no live model/provider, and no fixed-seed dispatcher probe were run. The prompt's optional dispatcher probe was skipped by operator instruction. **Runtime behavior was not re-probed.** All claims are **source-verified** (current files/symbols) or **historical** (prior report, used only as a lead). **Committed-artifact** claims are not treated as proof of today's behavior. **runtime-probed** claims: none.
- Prior report in this folder was read as a historical lead only. A "Resolved since prior audit" subsection appears in the findings file and in the stages it affects.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | CH8-FLEET-RECORD |
| Medium | 3 | CH8-USED-NAV, CH8-SETTINGS, CH8-LOSS-INPUT |
| Low | 2 | CH8-FUEL-LOAD, CH8-INVARIANT-GROUNDED |

Top findings: (1) a header can be bound at activation with a catalog id and no owned, delivered fleet record (High); (2) a used header purchase mints NAV ~59% below its price (Medium); (3) combine setting windows and loss formulas are shared/duplicated and disagree at the header's own 8 kph rating (Medium).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Capability and compatibility](02-work-enabled-compatibility.md) | Partially functional |
| 3 | [Best and worst conditions](03-field-conditions.md) | Partially functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation and capacity](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter, cold and storm exposure](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with crops and storage](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes and paired positive/negative regressions.
- [verification.md](verification.md) — evidence classes, inspected sources, probes and limits.

# The self-propelled sprayer (`sprayer_self_propelled`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Catalog identity, T3 tier, 35-day lead, `spray`+`transport_machine` capabilities, certification gates for hired hands, trafficability/wind/drift/grounding gates, 180-day calibration consequences, 12 L/h fuel with 5 L reserve and 2,000 L yard tank, wear/service/breakdown, repair/parts, Night lay-up with sprayer drain, auction/lien settlement and observable recovery codes are all source-wired. Gaps: the default owner operator bypasses the advertised applicator/WPS certification gate, overlap waste is a one-time RTK install rather than a lapsing state, used-unit NAV is ~59% below its purchase price, and over-application cash waste is not reconciled to a matching inventory debit. |
| Economic viability | Not established. No fixed-seed 365-day dispatcher run was executed (explicitly forbidden), so no claim of sprayer-year profitability is made. Source-derived used-unit NAV arithmetic is verified; technical support and economic viability are reported separately. |

One machine entity only: `sprayer_self_propelled` ("Self-propelled sprayer"), tier T3, 36.6 m boom, 14 ac/h, 12 L/h, 400 L onboard tank, `spray` + `transport_machine`, 35-day new lead, 14,000,000¢ new / 7,350,000¢ used / 315,000¢ per-month lease. Sprayer-applicator and WPS-handler certifications are audited only as capacity gates for a spray pass; crops, operators and contractors are in scope only where a sprayer action depends on them.

**Evidence posture (source-first).** Fixed analysis frame recorded for all source-derived arithmetic: seed `'7'`, `standard` ruleset, `standard` opening, horizon 365 days / 1,460 ticks (4 phases/day). No fixed-seed dispatcher probe was run; runtime success is not claimed. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical` in the stage documents and `verification.md`.

**Findings: High 1, Medium 2, Low 2, Critical 0.** See [findings-and-fixes.md](findings-and-fixes.md). A "Resolved since prior audit" subsection records items the current source now fixes (including the cold-exposure annual cap, which the prompt note still lists as open but the code enforces).

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Partially functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, resolved-since-prior-audit subsection.
- [verification.md](verification.md) — evidence classes, inspected sources, probe limits, seed/ruleset/horizon frame.

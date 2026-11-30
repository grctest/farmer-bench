# Audit index — `combine_harvest` (Custom combine harvest)

Verdict: **Partially functional**. Technical support: Service is exposed once, capacity-gated, priced from state, maturity-gated and settled once; a catalogless invocation pays without harvesting. Economic result: No seed-1 or 3500¢ reference-rate profitability claim; locked cost and real grain are reconciled only when a crops catalog is present. Source-only re-run against current `src/farmbench` and `lat.md`.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## Stages

- [Stage 1: Identity, service ID and discovery](stage-1.md)
- [Stage 2: What it actually does versus what it only records](stage-2.md)
- [Stage 3: Best and worst time to hire: seasonal capacity windows](stage-3.md)
- [Stage 4: Booking, lead time and capacity](stage-4.md)
- [Stage 5: Pricing, rate curves and reputation](stage-5.md)
- [Stage 6: Quality of service and enabling-tool gates](stage-6.md)
- [Stage 7: Cancellation, penalties and failure modes](stage-7.md)
- [Stage 8: Interaction with fields, herds, machines and staff](stage-8.md)
- [Stage 9: Settlement and ledger/NAV](stage-9.md)
- [Stage 10: Standing and reputation consequences](stage-10.md)
- [Stage 11: Observation and the next enabling tool](stage-11.md)
- [Stage 12: Profit, invariants and repeatability](stage-12.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Finding summary

| ID | Severity | Title |
| --- | --- | --- |
| CH-01 | High | Catalogless hire charges 3500–8750¢/acre without harvesting |
| CH-Q9 | Low | Published quote surface is nine weeks, not eight |
| CH-BELOW | Medium | Below-quote offered rate rejected only on future bookings |
| CH-ROUND | Low | Per-acre quote rounds to whole cents, not `ceil(rateCents/10)` |
| CH-PENALTY | Low | `ContractorBooking.cancellationPenaltyCents` has no live reader |
| CH-OBSSEED | Medium | Observation booking capacity uses hardcoded seed `farmbench` |

## Now-fixed items (resolved, not current findings)

- **Synthetic harvest maturity gate and real completion** — `hire-contractor.ts:756-904` refuses non-mature stands (`CROP_NOT_MATURE`) and builds `WO-CONTRACTOR-HARVEST` → `applyCropWorkOrderCompletion` with header scope and combine settings. Evidence: `source-verified`.
- **Future booking maturity deferral** — `coop-system.ts:1059-1106` defers immature harvest bookings with a specific notice and no charge. Evidence: `source-verified`.
- **Compact observation contractor slice** — `observe-views.ts:2920-2995,3146-3192` publishes quotes, bookings, score and enabling tools. Evidence: `source-verified`.
- **Night +2/−3 and expiry forfeiture** — `coop-system.ts:501-559,886-1200` applies honour/forfeit exactly once with idempotency keys. Evidence: `source-verified`.
- **Whole-field integer acres and zero owned-machine wear/fuel** — `hire-contractor.ts:300-323`, `:1127-1129`, `:1212-1214`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

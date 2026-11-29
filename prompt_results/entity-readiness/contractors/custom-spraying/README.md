# Audit index — `spraying` (Custom spray)

Verdict: **Partially functional**. Technical support: Service is exposed, capacity-gated and booked sprays are bound to gated `spray_field`; immediate hires apply a chemical through an ungated engine path. Economic result: No profitability claim; the defining enabling-tool gate is only partially live. Source-only re-run against current `src/farmbench` and `lat.md`.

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
| SP-01 | High | Immediate hire applies an ungated chemical application |
| SP-Q9 | Low | Published quote surface is nine weeks, not eight |
| SP-BELOW | Medium | Below-quote offered rate rejected only on future bookings |
| SP-ROUND | Low | Quote rounds to whole cents, not `ceil(rateCents/10)` |
| SP-PENALTY | Low | `ContractorBooking.cancellationPenaltyCents` has no live reader |
| SP-OBSSEED | Medium | Observation booking capacity uses hardcoded seed `farmbench` |

## Now-fixed items (resolved, not current findings)

- **Booked spray bound to gated application** — `coop-system.ts#boundSprayApplication:690-701` requires a completed `spray_field` order with matching field and `bookingId`; Night charges only after binding (`:1109-1120`) and never re-applies the chemical (`:770-775`). Evidence: `source-verified`.
- **Immediate productless hire refuses with enabling tool** — `hire-contractor.ts:990-1005` returns `ENABLING_TOOL_REQUIRED` naming `spray_field` when product/rate are missing. Evidence: `source-verified`.
- **Availability gate** — `hireContractorToolEntry.available = externalLaborAllowed` (`hire-contractor.ts:158`, `labour-management.ts:154-156`) plus `availableToolsForState:727-729`. Evidence: `source-verified`.
- **Night +2/−3 and forfeiture** — `coop-system.ts:501-559,1171-1198`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

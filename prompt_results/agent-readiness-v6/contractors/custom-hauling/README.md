# Audit index — `hauling` (Custom grain haul)

Verdict: **Partially functional**. Technical support: Booked hires are honestly recorded-only; immediate hires with a lot and bushels move grain without the real delivery gates. Economic result: No profitability claim; a paid hire can move inventory on a path distinct from the slot-checked elevator delivery. Source-only re-run against current `src/farmbench` and `lat.md`.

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
| HL-01 | High | Immediate hire is not recorded-only and bypasses delivery gates |
| HL-Q9 | Low | Published quote surface is nine weeks, not eight |
| HL-BELOW | Medium | Below-quote offered rate rejected only on future bookings |
| HL-ROUND | Low | Quote rounds to whole cents, not `ceil(rateCents/10)` |
| HL-PENALTY | Low | `ContractorBooking.cancellationPenaltyCents` has no live reader |
| HL-OBSSEED | Medium | Observation booking capacity uses hardcoded seed `farmbench` |

## Now-fixed items (resolved, not current findings)

- **Recorded-only future booking persisted** — `hire-contractor.ts:570,593` writes `effectKind:"recorded_only"`, and `coop-system.ts:1141-1146,1190` settles cost without grain movement and says so in the notice. Evidence: `source-verified`.
- **Productless immediate haul refused with enabling tool** — `hire-contractor.ts:728-739` returns `ENABLING_TOOL_REQUIRED` naming `schedule_delivery`. Evidence: `source-verified`.
- **Idempotent haul writer** — `applyHaulWorkOrder` keys the received lot id `L-<order.id>-ELEV` and returns unchanged state when it already exists (`crop-haul.ts:144-146`). Evidence: `source-verified`.
- **Night +2/−3 and forfeiture** — `coop-system.ts:501-559,1171-1198`. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.

# Processor counterparty entity audit — `COUNTERPARTY.processor`

**Persona / evidence parameters (recorded, not executed):** seed `farmbench-audit-processor-01` · ruleset `standard` · opening scenario `default home-place farm` (`buildStartingState`, opening herd `H-001` layer ×60, reputation seeded from `Object.values(COUNTERPARTY)`, `NAMED_LANDLORD_ID` and `neighbour:<id>` keys) · horizon 365 crop-year days / 4 phases / 1,460 ticks.

**Evidence class of this audit:** source-verified only. No fixed-seed dispatcher probe was authorized; runtime behavior was **not re-probed**. Committed artifacts (generated schema JSON, prior report) are treated as dated evidence, and prior claims are labeled `historical`. No `bun test`, check chain, or live model provider was invoked. No source, test, catalog, config or `lat.md/` file was modified.

The stakeholder is reputation/relationship state, not a persona with a home life: `COUNTERPARTY.processor = 'processor'` with the catalog's per-processor `reputation_key` variants. Workers appear only as working capacity; neighbour home life is out of scope.

## Overall verdict

- **Technical support: Partially functional.** The base `processor` key is real, seeded, persisted and consequential: the same resolver prices `send_to_processing` payouts and settlement terms, welfare and clawback writers move the persisted score, the Night pass collects the dated receivable, and invariants/NAV survive the tick. The loop is incomplete in two places: the catalog's per-processor reputation keys are read but never written (all processors share one standing), and a band-caused `BUYER_SUSPENDED` rejection points at a status tool that cannot disclose the band that caused it. A further schema alias and an observation-field under-declaration are localized drift.
- **Economic result: Not established.** Payout and terms are state-derived and standing-sensitive (source-verified arithmetic), but no fixed-seed 365-day run was executed, so neither entity profitability nor absence of harness faults is claimed.

## Stage documents (section-3 gates)

| # | Gate / document | Result |
|---|---|---|
| 1 | [01-exposed.md](01-exposed.md) | Pass — with Low finding PROC-L1 (advertised `pickup_day` alias not mirrored) |
| 2 | [02-reachable.md](02-reachable.md) | Pass — with Medium finding PROC-M1 (per-processor keys never seeded) |
| 3 | [03-executed.md](03-executed.md) | Pass |
| 4 | [04-effective.md](04-effective.md) | Pass — with PROC-M1 consequence noted |
| 5 | [05-observable-recoverable.md](05-observable-recoverable.md) | **Partially functional** — PROC-M2 (misleading enabling tool), PROC-L2 (band absent from observation) |
| 6 | [06-settled-durable.md](06-settled-durable.md) | Pass |
| 7 | [07-repeatable-economical.md](07-repeatable-economical.md) | Technical Pass / Economic Not established (runtime not re-probed) |

## Stakeholder-specific walk (section-3 eight stages) → documents

| Stakeholder stage | Covered in | Outcome |
|---|---|---|
| 1 Identity and catalog | 01-exposed, 02-reachable | Key exists and is persisted; per-id catalog keys unseeded (PROC-M1) |
| 2 Discovery and interaction | 02-reachable | `get_reputation`, `get_market_standing`, `get_processor_queue`, `send_to_processing` |
| 3 Standing and effect | 04-effective | `DEFAULT=50`, bands, price/terms multipliers all live and state-derived |
| 4 Spatial and setback interaction | 04-effective | Welfare reputation moves processor standing; neighbour flags live on the drift path; no distance/bearing seam applies to processor |
| 5 Reputation consequences | 03-executed, 04-effective | Correct keys written and read back for neighbour / processor / regulator / landlord |
| 6 Observation and alerts | 05-observable-recoverable | Score and multipliers visible; band needs a status tool (PROC-L2) |
| 7 Failure modes and recovery | 05-observable-recoverable | Specific, non-destructive rejections; band-block recovery hint misleading (PROC-M2) |
| 8 Profit, invariants, repeatability | 06-settled-durable, 07-repeatable-economical | Invariants/NAV source-verified; economics not re-probed |

## Findings summary

- [findings-and-fixes.md](findings-and-fixes.md) — 2 Medium, 2 Low, 0 Critical, 0 High; includes "Resolved since prior audit" and exact file/symbol fixes with positive/negative regressions.
- [verification.md](verification.md) — symbol resolution, evidence-label ledger, what was and was not run.

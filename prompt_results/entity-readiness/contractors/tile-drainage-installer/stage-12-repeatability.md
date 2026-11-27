# Stage 12 — Profit, invariants, and repeatability

Verdict: **Not verifiable economically; technically partially repeatable.** Evidence class: **source-verified** structure and arithmetic; **runtime not re-probed**; no profitability claim.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| Pool reseeds per week/seed | `contractor-capacity.ts#contractorPoolCrewDays` 90–107 (seed-addressed `uniform`), `#contractorBookedShare` 115–136 | source-verified | pass |
| Standing and quote history persist | reputation seam (`reputation.ts:119`); quotes are stateless derivations from seed + scheduled bookings (`machinery.ts:206–233`) | source-verified | pass |
| Drainage effect endures | Only `install_tile` writes it (`field-work.ts:948`, `tile-drainage.ts:95–102`); hire `tiling` never does (`TDI-C1`) | source-verified | **fail for this entity** |
| Guard paths fail safely | week-38 `CONTRACTOR_UNAVAILABLE` (non-destructive, registered code `tool-codes.ts:184`), unknown field, wrong phase, below-quote, external-labour off, cancellation penalty; **fractional acres → HARNESS_ERROR** | source-verified | partial (`TDI-H1`) |
| Fixed-seed 365-day run reaches terminal state without harness faults | not probed; source shows no tiling-specific crash except `TDI-H1`; `README.md:3–5` publishes scripted-driver NAVs, not a tile-hire persona | runtime not re-probed / committed-artifact | not verifiable |
| Technical support vs economic viability reported separately | this document + README | source-verified | pass |
| Profitability not established by 12000¢ reference or one seed | `README.md:3–5`, `agent-readiness.md:83` (seed 3 profitable, seed 1/2 unprofitable in the scripted reference) are committed-artifacts; no tile-hire persona was run | committed-artifact | pass (no claim made) |

## Full trace

- **Public tool/action + exact schema:** full cycle = `get_machinery_status`/`get_contractor_market`/`get_competitors` → `hire_contractor` (book or immediate) → `end_phase`/Night → `cancel_contractor_booking` or honour → `get_observation`.
- **Registration / availability predicate:** stages 1/4/7.
- **Handler:** `machinery.ts:190–303, 851–882, 894–1425, 1437–1503`; `coop-system.ts:402–515`; `labor-system.ts:606–611`.
- **Engine mutation:** per stages 2/4/7/9/10. The only field mutation is tillage, never drainage (`TDI-C1`).
- **Scheduler/Night caller:** `tick.ts#CANONICAL_SYSTEM_ORDER` → scheduler → labor night pass (`labor-system.ts:606`) → `settleDueContractorBookings`; year rollover handled by `dueYearIndex` in bookings (`machinery.ts:1131–1134`) and `clock.ts#clockAtTick`.
- **Persisted state + invariants:** `assertStateInvariants` every tick (`tick.ts#runTick`), ledger balance (`ledger.ts#assertLedgerBalanced`), snapshot dedup (`remediation-state.md` committed-artifact), booking id uniqueness (`machinery.ts:1135–1143`).
- **Observation / alert:** opportunities `profit-opportunities.ts:298–300`; notices listed in stage 11.
- **Ledger / NAV settlement:** expense posts once; no drainage asset (`TDI-C1`); NAV pricers `scoring.ts:148–156, 163, 813`.
- **Exact source symbols:** `contractor-capacity.ts:90–136`; `machinery.ts:1131–1143`; `coop-system.ts:402–515`; `labor-system.ts:606–611`; `tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`; `scoring.ts:813`; `ledger.ts#assertLedgerBalanced`; `tool-codes.ts:184, 667–680`.
- **Evidence class:** source-verified structure; runtime not re-probed; committed-artifact only for published NAV/seed figures.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · **Effective fail for drainage (`TDI-C1`)** · Observable+recoverable **partial** · Settled+durable **pass for cash** · **Repeatable+economical partial (`TDI-H1`, `TDI-H3`; economic verdict not verifiable)**.

Findings: `TDI-C1`, `TDI-H1`, `TDI-H2`, `TDI-H3`.

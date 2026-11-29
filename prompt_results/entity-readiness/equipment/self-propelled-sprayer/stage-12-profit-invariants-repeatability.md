# Stage 12 — Profit, invariants and repeatability — Self-propelled sprayer

Gate classification: **Technical PASS in source / economics Not established**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: purchase/lease, fuel, chemical waste, maintenance/repair/lay-up/sale settle | `equipment-acquisition.ts:53,107`; `machinery.ts:1152`; `machinery-system.ts:972`; `machinery.ts:223,855,1496`; `machinery-auction.ts:24` |
| source-verified: receivables and NAV include asset/costs | `scoring.ts#scoreFarmRun:968`, `#computeNav:757`; `ledger.ts:141` |
| source-verified: hours/condition/180-day calibration clock persist into year 2 | persisted machine state; `calibration.ts:82`; `tick.ts:80` |
| source-verified: guard paths fail safely | `machinery.ts:152,232,509,266,1307`; `machinery-system.ts:972` |
| runtime-probed: none | source-only; no fixed-seed 365-day run |

## Full implementation trace

**Public tool/action.** Full sprayer tool set across two seasons; early order for the 35-day lead.

**Registration/availability.** All exposed once with complete schemas; T3 certification and applicator gates persist.

**Handler → engine mutation.** Acquisition, fuel, wear, calibration consequences, service, repair, lay-up and sale mutate persisted state with single-writer guards.

**Scheduler/Night.** `runTick` (`tick.ts:80`) and Night fleet/calibration passes (`machinery-system.ts:218,972`) carry state across tick/year.

**Persisted state/invariants.** `assertStateInvariants` (`invariants.ts:115`) and `scoreFarmRun` (`scoring.ts:968`) include the asset and costs.

**Observation/alert.** Status discloses condition, hours, calibration due and drift notice.

**Ledger/NAV/settlement.** Balanced postings; stable NAV basis.

## Conclusion

Technical support passes across all gates; chemical-waste economics are source-derived only and not claimed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.

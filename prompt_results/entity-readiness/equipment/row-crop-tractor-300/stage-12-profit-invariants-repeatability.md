# Stage 12 — Profit, invariants and repeatability — Row-crop tractor (300 hp)

Gate classification: **Technical PASS in source / economics Not established**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: purchase/lease, fuel, maintenance/repair/lay-up/sale settle | `equipment-acquisition.ts:53,107`; `machinery.ts:1152,223,855,1496`; `machinery-auction.ts:24` |
| source-verified: receivables and NAV include asset/costs | `scoring.ts#scoreFarmRun:968`, `#computeNav:757`; `ledger.ts:141` |
| source-verified: hours/condition/service clock persist into year 2 | persisted machine state; `tick.ts:80` |
| source-verified: guard paths fail safely | `machinery.ts:152,232,509,266,1307` |
| source-verified: 21-day lead and 26 L/h burn affect viability | `equipment.json:67,82` |
| runtime-probed: none | source-only; no fixed-seed 365-day run |

## Full implementation trace

**Public tool/action.** Full tractor tool set across two seasons; early order for the 21-day lead.

**Registration/availability.** All exposed once with complete schemas; T3 certification persists.

**Handler → engine mutation.** Acquisition, fuel, wear, service, repair, lay-up and sale mutate persisted state with single-writer guards.

**Scheduler/Night.** `runTick` (`tick.ts:80`) and Night fleet pass (`machinery-system.ts:218`) carry state across tick/year.

**Persisted state/invariants.** `assertStateInvariants` (`invariants.ts:115`) and `scoreFarmRun` (`scoring.ts:968`) include the asset and costs.

**Observation/alert.** Status discloses condition, hours, service/calibration due and costs.

**Ledger/NAV/settlement.** Balanced postings; stable NAV basis.

## Conclusion

Technical support passes across all gates; the 21-day lead and 26 L/h burn are source-derived viability factors, not proven economics. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.

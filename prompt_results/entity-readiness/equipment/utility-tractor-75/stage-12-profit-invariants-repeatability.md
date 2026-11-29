# Stage 12 — Profit, invariants and repeatability — Utility tractor (75 hp)

Gate classification: **Technical PASS in source / economics Not established**.

## Evidence matrix

| Claim (label) | Source |
| --- | --- |
| source-verified: purchase/lease, fuel quote rates, maintenance/repair/lay-up/sale settle | `equipment-acquisition.ts:53,107`; `machinery.ts:1152,223,855,1496`; `machinery-auction.ts:24` |
| source-verified: receivables and NAV include the asset/costs | `scoring.ts#scoreFarmRun:968`, `#computeNav:757`; `ledger.ts:141` |
| source-verified: hours/condition/service clock persist into year 2 | persisted machine state; `tick.ts:80` |
| source-verified: guard paths fail safely (mud/frost/tank/breakdown/cold) | `machinery.ts:152,232,509,266,1307`; `entity-readiness-implementation.md:49-51` |
| runtime-probed: none | source-only; no fixed-seed 365-day run |

## Full implementation trace

**Public tool/action.** Full tractor tool set across two seasons.

**Registration/availability.** All exposed once with complete schemas.

**Handler → engine mutation.** Acquisition, fuel, wear, service, repair, lay-up and sale mutate persisted state with single-writer guards.

**Scheduler/Night.** `runTick` (`tick.ts:80`) and Night fleet pass (`machinery-system.ts:218`) carry state across tick/year.

**Persisted state/invariants.** `assertStateInvariants` (`invariants.ts:115`) and `scoreFarmRun` (`scoring.ts:968`) include the asset and costs.

**Observation/alert.** Status/observation disclose condition, hours, service/calibration due and costs.

**Ledger/NAV/settlement.** Balanced postings; stable NAV basis.

## Conclusion

Technical support passes across all gates; economic viability is source-derived only and not claimed. Evidence class: **source-verified** (arithmetic), **runtime-probed: none**.

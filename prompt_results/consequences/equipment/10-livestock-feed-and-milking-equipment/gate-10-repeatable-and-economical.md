# Gate 10 - Repeatable and economical

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Second lactation: `manage_livestock breed/parturition`, `collect`, `manage_dairy`; second season: the same tools after the day-365 rollover. |
| Registration and availability predicate | As Gate 1; the assets persist across the rollover and can be leased/drawn from lay-up. |
| Handler | `livestock-tick.ts#advanceHerdForTick` (lactation +1, calving resets to day 0, SCC 80, mastitis 0, missed 0); `dairy-operations.ts#shouldDryOff`; `machinery-system.ts#createMachinerySystem`. |
| Engine mutation | Dry-off at the calibrated dry day zeroes milk; a calving resets the lactation seam; machines keep condition/hours/calibration; leases repossess at expiry. |
| Scheduler/Night caller | Livestock and machinery systems every season. |
| Persisted state | All of Gate 5 persists; lay-up is year-scoped. |
| Observation/alert | Dry-off alert, calving-due alert, tank and health alerts recur. |
| Recovery action | Paid paths remain: calibrate, service, repair, treat, replace. |
| Buyer/disposal outlet | Asset sale prices lower with age/hours; milk gate recurs. |
| Ledger/NAV settlement | `scoreFarmRun` dual basis; terminal payout on forced basis only. |
| Exact source symbol | `src/farmbench/engine/dairy-operations.ts#shouldDryOff`; `src/farmbench/engine/machinery.ts#machineAgeYearsAt`. |
| Evidence class | source-verified; economics source-derived, not probed |

**Verdict: PASS technically; PARTIAL economically (capital-gated, unproven).**

Technical: a second lactation reaches a terminal state through the ordinary dry-off -> calving -> reset path with no phantom slot (lay-up is year-scoped, leases repossess, delivered gates persist). Guard paths fail safely: unknown ids, insufficient cash, frozen ground, laid-up machines and missing tanks return a named refusal instead of corrupting state.

Economic (source-derived, not a runtime measurement):

- Entry cost for the full chain: 6-head minimum dairy herd 1,200,000c, parlor 9,000,000c new, tank 2,200,000c, mixer 3,500,000c = 15,900,000c before feed, calibration and labor. Used equipment lowers the outlay (4,500,000 + 1,100,000 + 1,800,000) but not the resale haircut.
- Operating margin exists: 6 cows at a 85-100 lb/day peak sell roughly 500+ lb/day at 42c/lb, against 22 kg/head/day feed at the 30c/kg nominal value.
- Year 1 is dominated by the 28-day parlor lead and the 25% used-equipment haircut plus hours/age depreciation in `realisticResaleValueCents`, so the enterprise is a multi-year proposition. Difficulty and observability do not change the rules.
- The cheapest technically valid route skips the tank entirely (FB-10-03), which is economically rational only if the 2,000 L cap and tank cooler are not needed - another reason that gate should be explicit rather than accidental.

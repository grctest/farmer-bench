# Stages 10-13: resale/NAV, failure recovery, profit

Entity `row_hoe`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 10 - Resale, auction and NAV

`sell_machine` quotes `realisticResaleValueCents`, nets 3% commission + 15,000c transport
and posts cash/equipment/gain/loss once (`src/farmbench/tools/registry/machinery.ts:1445-1577`;
`src/farmbench/engine/machinery.ts:565-580,1973-1992`). Auction settlement applies
4%/yr depreciation to a 0.4 floor, +/-10% noise and a 7,500c relist
(`machinery-auction.ts:25-498`; `machinery.ts:1689-1705,1822-1895`). Machinery resale is a
scored NAV bucket (`src/farmbench/engine/scoring.ts:574-575,681,703`).

| Claim | Evidence | Class |
|---|---|---|
| Private sale settlement | registry/machinery.ts:1495-1555 | source-verified |
| Auction depreciation/noise/relist | machinery.ts:1689-1705,1822-1895 | source-verified |
| No caller price | machinery-auction.ts:113-114,254-255 | source-verified |

Stage result: **fully functional**.

## Stage 11 - Failure modes and recovery

| Failure | Code / behaviour | Evidence | Class |
|---|---|---|---|
| Missing implement | `IMPLEMENT_INCOMPATIBLE` + configure path | machine-capability.ts:558-586 | source-verified |
| Mud/frost/forced | wear multiplier, not refusal | machinery.ts:173-216 | source-verified |
| Grounded | rate 0, `MACHINE_GROUNDED` + repair path | machinery.ts:374-381; machinery-system.ts:647-651 | source-verified |
| Dry tank | order pause + `refuel` | machinery-system.ts:420-430,514-519 | source-verified |
| Overdue service | `SERVICE_DUE` + `schedule_maintenance` | machinery-system.ts:2631-2645 | source-verified |
| Cold start | 0.25 risk persisted | machinery.ts:1491-1500 | source-verified |
| Rejected quote/sale | specific cash/lien codes | machinery-repair.ts:283-285; machinery-auction.ts:177-192 | source-verified |

Stage result: **fully functional**.

## Stage 12 - Profit, invariants and repeatability

Machine ids are unique and values bounded (`src/farmbench/engine/state/invariants.ts:1259,1449-1455`);
machinery is scored (`scoring.ts:574-575,681,703,800`). Second-season persistence follows
from additive writes but was not re-probed.

**Economic result: not established.** A 400,000c hoe plus 75 hp tractor diesel and service
must be repaid by weed-seedbank reduction (max 50% per pass, `application-constraints.ts:1089`)
and avoided yield loss. Source cannot prove a season's profitability. Stage result:
**partially verifiable**.

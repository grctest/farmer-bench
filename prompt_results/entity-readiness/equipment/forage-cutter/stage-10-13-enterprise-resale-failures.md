# Stages 10-13: resale/NAV, failure recovery, profit

Entity `forage_cutter`. Seed 42, current ruleset, "standard diversified farm", 365 days.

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
| Out-of-scope crop | `CROP_SCOPE_MISMATCH` + configure path | machine-capability.ts:539-556 | source-verified |
| 7-day lead not cleared | `LEAD_TIME_EXCEEDS_HORIZON` / delivery gate | registry/machinery.ts:961-974; machinery.ts:693-702 | source-verified |
| Full storage | bale blocked notice with next storage/action | forage.ts:1291-1323 | source-verified |
| Mud/frost | wear multiplier | machinery.ts:173-216 | source-verified |
| Grounded | rate 0 + repair path | machinery.ts:374-381; machinery-system.ts:647-651 | source-verified |
| Dry tank | order pause + `refuel` | machinery-system.ts:420-430,514-519 | source-verified |
| Cold start | 0.25 risk persisted | machinery.ts:1491-1500 | source-verified |
| Rejected quote/sale | specific cash/lien codes | machinery-repair.ts:283-285; machinery-auction.ts:177-192 | source-verified |

Stage result: **fully functional**.

## Stage 12 - Profit, invariants and repeatability

Machine ids are unique and values bounded (`src/farmbench/engine/state/invariants.ts:1259,1449-1455`);
machinery is scored (`scoring.ts:574-575,681,703,800`). Second-season persistence follows
from additive writes but was not re-probed.

**Economic result: not established.** The 1,200,000c cutter plus tractor diesel and service
must be repaid by the 1.08 early-cut premium, avoided rain haircuts and cover-N value. The
rain haircut alone is 0.85, larger than the early premium, so timing dominates; source
cannot prove a season's profitability. Stage result: **partially verifiable**.

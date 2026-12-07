# Gate 10 - Repeatable and economical

A second pond cycle must reach terminal state without harness faults; guards fail safely; support
cost is separate from economic viability.

| Trace item | Evidence |
|---|---|
| Second cycle | Harvest clears cycle fields and leaves `fingerlings` undefined so `stockFishPond` can restock (1232-1234, 1406-1452). Survival floor 40 means `fingerlings` never reaches 0 through mortality, so `NO_SURVIVORS` is not reachable and no pond is stranded (925-928, 1349-1355). |
| Fail-safe | Overstock refused (1245-1251); out-of-season refused (1235-1240, 1319-1324); harvest without active order refused (1326-1344); dead/invalid quantity refused (1579-1602). |
| Economics | Capital 400,000c/acre (52); fingerling+feed 300c each (53-54); 1.5 lb/fingerling (56); 500c/lb (64); A premium 1.1 (108-112). Structure wear 2-10 condition points per stocked Night (1013-1017) with repair 400c/point (125). |
| Margin caveat | Over a 120-day grow-out, base wear alone is ~240 condition points, so a pond reaches condition 0 within ~50 nights and needs paid repair to protect resale/NAV (F4). |

## Verdict: Partially functional
The cycle is repeatable and guards fail safely, but structure wear can make a normal grow-out economically marginal and the grade-C outlet gap strands value.

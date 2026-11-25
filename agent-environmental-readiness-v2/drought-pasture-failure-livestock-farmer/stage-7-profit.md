# Stage 7 — Profit

**Design intent.** `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth; `README.md:3-5` publishes the 365-day reference result and its profitability flags.

**What reaches cash/NAV.** Drought preparation has real cash effects: withered pasture (`grazing.ts:110`) and 1.5× water demand (`livestock-tick-helpers.ts:319`) reduce production and can kill head; mortality and reduced `productUnits` lower milk/egg/wool sales; `claim_disaster_aid` settles a real `receivables`/`gov_payments` entry and a scheduled `grant_payment` (`registry/disaster-aid.ts:202-245`), later collected to cash. So survival mechanics are not cosmetic at the cash-flow level.

**What breaks the profit proof.** (1) Free water top-ups (`registry-livestock.ts:1154-1156`) let an agent neutralise the water penalty without paying, so preparation has little marginal benefit. (2) Herd NAV stays at fixed `herd.valueCents` (`scoring.ts:392-395`), so drought mortality never writes down terminal herd value. (3) No drought/pasture driver exists in `lifecycle-drivers.ts`, and `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no drought or reserve-cover lens. (4) Reference profitCents are −470,673 / +883,993 / +1,511,275 for seeds 1/2/3; seed 1 is unprofitable, and the scripted driver is crop-and-layer only, never exercising drought survival or aid.

**Fix.** Price water deliveries, scale herd NAV with surviving head/condition, add a `drought_survival` careful/control driver with a published NAV counterfactual and profitability floor, and have the scenario driver actually file and claim aid.

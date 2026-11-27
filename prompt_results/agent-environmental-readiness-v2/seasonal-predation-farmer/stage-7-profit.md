# Stage 7 — Profit

**Design intent.** `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth; `README.md:3-5` publishes the reference year and profitability flags.

**What reaches cash.** Predation guarding has real cash effects: `installPredatorControl`, `checkBarnHygiene` and disposal post ledger costs; realised kills reduce head (`predation.ts:497-553`) and therefore future milk/egg/wool output and sale revenue; disease introduction from poor hygiene reduces health and product yield. So the loop is not purely advisory.

**What breaks the profit proof.** (1) No `predation` driver exists in `lifecycle-drivers.ts`; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no predation lens, so no published counterfactual shows guarding pays. (2) NAV uses fixed `herd.valueCents` (`scoring.ts:392-395`), so head loss never writes down terminal herd value. (3) The range/fox-raid exposure lever is not expressible through the public schema (stage 3), so the highest-loss branch cannot be played by an agent. (4) Reference profitCents seed 1 = −470,673; seeds 2/3 positive, but the scripted driver is crop-and-layer only and never calls `manage_predation`.

**Fix.** Add a `predation_guard` careful/control driver with a published NAV delta and profit floor; scale herd NAV with surviving head; expose the housing lever; make the scenario driver register, control and sanitise a herd.

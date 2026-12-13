# Gate 10 — Repeatable and economical

**Verdict: pass with caveats (source-verified).**

## Repeatability

- The apiary cycle repeats: establish → feed/treat → split/requeen → harvest → contracts → winter loss → spring survivors → next season. Colony ids are monotonic (`apiaryColonyHighWater`), so a lost id is never reused.
- Terminal state is reachable: `disposeColony`/`sellHiveColony` remove a colony; winter loss can zero the apiary; honey lots can be sold out.
- Guard paths fail closed: cap 30, `CONTRACT_REVIEW_REQUIRED` while reserved, `COLONY_DISTRESSED`, `NO_LIVE_COLONY`, harvest withdrawal refusal, split gate refusals, buyer `BUYER_SUSPENDED`.
- Records are bounded: colony ids by high-water, contracts by the invariant, chain-audit rows bounded, honey lots by inventory.

## Economics (source-derived, not measured)

- Establish capital `hive_value_cents` 25000 per colony; pollination fee `5000c/colony`; honey price is the catalog base × grade multiplier (A 1, B 0.9, C 0.72, processing 0.4) with a 25% oversupply discount and 3c/lb/week carry-over.
- Costs: sugar syrup, mite treatment (42-day course), requeening, moves, water haul (2c/L), chore labor. Support cost is separate from viability; no profitability claim is made and no seeded run was executed.
- The hive-resale seam (HB-01) pays full book value for a low-grade colony, so the economic result is slightly optimistic at that exit.

## Multi-year memory

- Mite load, taint, grade, winter loss marker, high-water ids, contract history and buyer standing persist across rollover; the winter settlement is once per colony-year. No silent reset was found.
- A replaced colony starts from catalog starting values and cannot inherit the lost colony's premium.

Evidence class: source-verified; no runtime probe.

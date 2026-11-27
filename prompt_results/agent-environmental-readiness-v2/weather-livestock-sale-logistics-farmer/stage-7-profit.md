# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward timing sales around weather and punish missed pickups?

**Status:** source-derived prediction; **no runtime probe was executed**, no provider invoked.

**Source-verified profit levers:**
- Punish: forced misses at ≥28 mm or ≥35 °C (`livestock-health.ts:319`) cut the receivable 10–20% (`:353-355`), push payment +3 days (`livestock.ts:651-668`), and dock buyer standing up to 6 points (`:699-704`). Standing feeds `buyerStanding`-priced paths (`apiary-quality.ts#buyerStanding`, `community-welfare.md#Counterparty reputation`).
- Reward: selling through `spot`/`auction` on a flyable/dry day avoids the processing pickup entirely (`registry-livestock-sales.ts:423-480`); catalog price authority and quality gates settle the cash (`registry-livestock-sales.ts:975-990`).
- `README.md` warns the scripted driver is not an AI evaluation; no published sale-logistics counterfactual appears in `lat.md/`.

**Verdict:** The year is consequential — a missed pickup is a real cash and standing loss — but the agent cannot see the risk in advance (F1/F2), so "timing around weather" is not actionable through the advertised observation surface. The mechanic is live; the *early warning* is not.

**Fix:** implement the stage-6 observation fix, then add a paired `weather_timed_sales` vs `naive_sales` fixed-seed lens.

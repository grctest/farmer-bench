# Stage 7 — Profit

This stage asks the bottom-line question: does a fixed-seed 365-day custom-hire year pay back machinery, fuel and upkeep within the ancillary caps? Intent is in `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/scoring.md#NAV and outcomes`, and `lat.md/validity-evidence.md#Baselines`.

## Intended behavior

- A service enterprise should book enough capped custom-work income over the season to cover machine capital, fuel, wear and standing losses, and a fixed-seed run should demonstrate that payback (`lat.md/enterprise-economics.md#Ancillary income`; `lat.md/validity-evidence.md#Baselines`).

## What works now

- **The cash path can pay.** Per-phase caps are 6,000¢ morning + 9,000¢ afternoon + 4,500¢ evening = 19,500¢/day of payable ancillary income if an agent posts and settles one capped job per interactive phase (caps in `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents`:21-36). Over 365 days that is up to ~7.1M¢ gross. Every posting is balanced and reduces/increases cash honestly (stage 5), and `customWorkMarginCents`/late liability make net math explicit.
- **No false failures on normal capped work.** `record_ancillary_income` always returns `OK` and never trips the dispatcher 3-strike lock for cap truncation (F1/F16 FIXED). A seed-1 sequence of offer + record calls posted cash each time with no `error`/`rejected` envelopes.
- **The per-season machinery/fuel costs are observable.** `buy_machine` posts 2.8M¢ for a tractor (stage 2), `hire_contractor` posts ~10,360¢ contractor expense plus 4,800¢ fuel for 40 acres (stage 4), and `get_financial_report`/`get_nav_breakdown` expose the resulting accounts, so an agent can in principle compute margin and payback.

## What is broken or missing now

- **No custom-hire driver performs the business.** `custom_hire_year` exists in `src/farmbench/runner/lifecycle-drivers.ts#custom_hire_year`:150 and a scenario `custom-hire-operator-year` exists (`src/farmbench/runner/scenario-library.ts`:88), but the driver's implementation is a no-op coverage probe that only calls `get_financial_report` each day (lifecycle-drivers.ts:671-679). It never posts an offer, records income, hires work, fuels or maintains a machine. It therefore produces no custom-work revenue and cannot demonstrate payback (F18 still-open).
- **No custom-hire baseline artifact.** `docs/reference/` contains only `scripted-year-baseline.json` (crop/livestock). There is no `custom-hire-year-baseline.json`, and `scripts/check-reference-year.ts` verifies only the scripted crop reference. Seed-1 profit cannot be asserted from the shipped evidence.
- **The only published 365-day reference is unprofitable.** `docs/reference/scripted-year-baseline.json`: opening NAV 26,586,000¢ → terminal 20,951,406¢ on seed 1, `profitCents: -5,634,594`, `profitable:false`; all three seeds lose money (−5,634,594 / −5,100,325 / −4,928,778¢). `lat.md/validity-evidence.md#Baselines` attributes the shortfall to fixed-cost/yield calibration needing external data — a known, open product decision, not something this audit can close with an arbitrary constant.
- **No operator opening to pay back against.** The canonical start gifts ten machines and $100k cash (stage 2, F13), so the "buy machinery, then pay it back" story cannot be measured even if a driver were added.
- **Income is partly self-reported and hours are opt-in.** With no neighbour demand (F2/F9) and a skippable owner-hour guard (NEW-1), any profitability figure from the current surface would be bounded only by the phase caps and caller-supplied cost inputs, not by physical capacity — so it would not be defensible evidence.

## Exact fixes

1. Implement a real `custom_hire_year` driver: each day, post/accept neighbour offers, record ancillary income within caps, perform at least one `hire_contractor` job (or own-field work order), refuel and maintain, and call `scoreFarmRun` at the end (lifecycle-drivers.ts:671-679).
2. Add `docs/reference/custom-hire-year-baseline.json` with opening/terminal NAV, custom-work gross, fuel/wear/repair totals and profit for seeds 1–3, and extend `scripts/check-reference-year.ts` to verify it (F18).
3. Add a lean service-operator opening (1–2 machines, reduced cash) and run the baseline against it so machinery payback is measurable (F13).
4. Resolve owner-hour enforcement (NEW-1) and neighbour demand (F2/F9) before treating any profit number as evidence; fixed-cost/yield calibration remains an external-data/item requiring a product decision.

## Bottom line for this stage

The transaction primitives needed to earn custom-work cash are present and honest, but **no fixed-seed 365-day custom-hire season exists that performs the work**, no service-operator opening exists to pay back, and the only published year loses ~$56k on seed 1. A profitability claim for this persona is therefore not supported by the shipped surface.

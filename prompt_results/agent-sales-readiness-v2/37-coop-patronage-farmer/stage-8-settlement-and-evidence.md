# Stage 8 — Settlement and evidence

**What the committed artifacts show (committed-artifact).** `docs/reference/scripted-year-baseline.json` lists 12 seed-1 mechanic scenarios: `pulse_grain_sale`, `limit_order_fill`, `futures_options_settlement`, `grade_moisture_settlement`, `specialty_ip_malting_sale`, `certification_welfare_sale`, `livestock_cull_auction`, `machinery_resale_auction`, `structure_land_sale`, `energy_biogas_ecosystem_credits`, `custom_hire`, `forage_byproduct_sale`. None calls `join_coop`, `deliver_to_coop`, `get_coop_status`, a call tool or `record_coop_failure`; `src/farmbench/runner/scripted.ts` has no co-op step. So no committed seed-1 artifact proves the cash/equity/NAV deltas end to end (finding F-02).

**What this run actually observed (runtime-probed).** A fresh seed-1 play session proved the *tools* are live and state-backed (`get_coop_status` haircut 0.15, forged `get_coop_equity` args rejected, `join_coop` books 100,000c equity). Patronage posting and failure write-down remain **source-verified** caller chains (stages 4 and 6) rather than observed deltas, because no seed-1 artifact drives them through a 365-day year.

**Verdict on cosmetic vs real.** The mechanic is real: both legs are balanced ledger entries, state equity and `cashPatronageCents` move, and NAV reads the haircut-valued asset. The evidence gap is the absence of a committed scenario, not a dead seam.

**Fix (F-02).** Add `coop_patronage_season` to `SALES_MECHANIC_SPECS` in `scripted.ts`: join, book/deliver grain, advance to day 365, assert the cash leg in `cash` and `coop_patronage`, equity in `coop_equity`, haircut NAV delta, then issue/pay a call and record a failure and assert the write-down; register the scenario in the baseline generator and `scripted-year-baseline.json`.

Grounding: `lat.md/reference-year` workflow in `lat.md/cli-and-operations.md`, `lat.md/scoring.md`.

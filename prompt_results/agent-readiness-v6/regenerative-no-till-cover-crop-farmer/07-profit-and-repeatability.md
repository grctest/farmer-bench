# Stage 7 — Profit and repeatability

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Item | Registration / caller | Mutation | Persisted state | Ledger / NAV | Evidence | Gate |
|---|---|---|---|---|---|---|
| Cover seed cost | `plantIntercrop` cash `pay` (seed acct) / `plant_field` seed consumption | Cash debit `acres × seedCostCentsPerAcre` (clover 3200, vetch 2600, rye 1900, oats 2200, cover_mix 4600 ¢/ac — `INTERCROP_PROFILES`) | Ledger posting (**untagged fieldId** — F22-01) | Cash down; NAV down until harvest | source-verified | Pass (priced) |
| Amendment cost | `applySoilAmendment` | Cash or inventory consumption at catalog ¢/ac (compost 4200, biochar 9800, mycorrhizal 2600, seed_treatment 1500 — `soil_amendment.json` = engine profiles) + over-application penalty | Amendment record; ledger `fertilizer` debit | Cash/inventory down | source-verified | Pass |
| Field-work cost | Scheduler `postWorkOrderCosts` | Fuel × `tillagePolicyFor.fuelMultiplier` (no-till 0.05 on till — but till is refused; other ops unscaled), wear, machine condition | Ledger `storage`/fuel accounts | Cash down | source-verified | Pass |
| Cover N credit value | Termination (Stage 5) | Soil N pool up (profile 20–70 kg/ha or biomass-scaled cover_mix) → uptake sufficiency → quality/yield | Soil pool (single ledger) | No direct cash; value realized only via harvest lot value | source-verified | Pass (mechanism) |
| Soil-service credit | `applyCoverTermination` | +5,000 ¢/ac once per field-year (catalog `soil_service_credit_cents_ac`) | `serviceCreditPostedYearIndex` watermark; scoring reads memo prefix (`SOIL_SERVICE_CREDIT_MEMO`) | Cash + `other_income` | source-verified | Pass with note in Stage 5 |
| Sale proceeds | `sell_spot` (Stage 6) | Inventory → cash at engine quote/book min | Lot consumed | Cash up once | source-verified | Pass |
| Year-boundary persistence | Amendment ordinal math; field seams | Biochar 730 d, compost 365 d records remain active across `yearIndex` rollover (`isActiveAmendment`); `tillageSystem`, terminated intercrop marks, field history persist on the field record | Invariants re-check bounds each Night | NAV: structures/inventory/cash buckets (`scoring.ts#collectRawSums`) | source-verified | Pass |
| Second cycle | Same tools, next year | Rotation penalty/acceptance reads appended history; plan must be re-recorded per year (`recordCropPlan` yearIndex stamp) — but `get_field_budget` returns the latest plan **regardless of year** (F22-06) | Plans retained ≤50 | — | source-verified | Partial |

## Economic reconciliation (source arithmetic only — no run executed)

A regenerative acre under this persona pays, at published provisional prices: companion cover seed 1,900–4,600 ¢/ac (or whole-field cover_mix seed via `seed-cover_mix`), one amendment 1,500–9,800 ¢/ac, plus ordinary seed/field-work/fuel. It receives: termination N (profile-fixed 20–70 kg/ha for companions; biomass-scaled catalog credit for cover_mix stands), uptake/water quality multipliers (≤1.2 / ≤1.3 caps), possible 5,000 ¢/ac soil-service credit once per field-year for a terminated cover_mix stand, and reduced till fuel **only where a till pass would otherwise occur** (refused under no-till, so the saving is opportunity-cost, not a posting). Whether the N/quality uplift exceeds ~3,400–14,400 ¢/ac of cover+amendment spend depends on realized yield price — which requires a run. **No persona run was executed under this audit's constraints; economic viability is therefore Not established (Not verifiable), separately from the technical verdict.** The README's published reference-driver losses (seeds 1–3, committed-artifact) concern the generic scripted driver, not this persona.

Repeatability source-checks that *can* be made without a run: (1) no every-tick inflation — amendment N is amortized over `durationDays×4` ticks and capped by the lifetime credit; (2) no double service credit — watermark + once-per-year history guard; (3) no double lot minting — order-derived lot ids; (4) guard paths fail closed — tillage booking refusal, amendment window/cap/insufficient-funds, intercrop cash/active checks, sale lien/standing blocks all return the input state. What cannot be source-proven: that a correct agent reaches terminal day-365 state without a harness fault on seed 1 (the F22-02 invariant path is the one identified source-level hazard to exactly that).

## Gate verdict: Partial (technical) / Not established (economic)

Repeatable-and-economical gate: technical repeatability source-traced ✓ except F22-02/F22-06; economical ✗ not established — no fixed-seed persona evidence exists in this audit, and generic reference profitability (either sign) is not persona evidence.

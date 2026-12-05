# Stage 7 — Profit and repeatability

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Item | Mechanism | Persisted / ledger effect | Evidence | Gate |
|---|---|---|---|---|
| Seed | `order_input` next-morning + `plant_field` seed consumption | Cash/inventory at catalog seed price | source-verified | Pass |
| Mow/rake/bale work | Scheduler `postWorkOrderCosts` (fuel/wear) per completed order; bale-blocked costs reversed (scheduler lines 2360–2371) | Cash debits once per completed productive order; blocked bale → reversal posting | source-verified | Pass |
| Storage cost | `baleForage` `pay(quantityKg × storage.costCentsPerKg)` — barn/field 0, bag 2 ¢/kg, bunker 1 ¢/kg, one-off at bale (not per month despite `monthlyLossPct` naming the spoilage band) | `storage` debit / cash credit | source-verified | Pass with note |
| Lab tests | 4,500 ¢ per test (`pay`, `crop_protection`) | Cash down; RFV revalues book (can raise or cut NAV inventory bucket without cash) | source-verified | Partial (F23-04) |
| Spoilage/combustion | Night quantity consumption; combustion balanced `losses`/`inventory` posting; book value follows quantity | Inventory (NAV) down; no cash mint | source-verified | Partial (F23-02 barn floor) |
| Feed use | `topUpWinterReserve` consumes inventory; emergency closure buys at 30 ¢/kg nominal regardless of cash | Inventory→feed reserve; closure cash can go negative | source-verified | Partial (F23-05) |
| Sale proceeds | `sell_forage` → `sellSpotLot` cash posting (Stage 6) | Cash up once; inventory+provenance down | source-verified | Pass |
| NAV | `scoring.ts#collectRawSums`: inventory bucket = Σ lot `valueCents` (+ feed reserves); hay lots are ordinary inventory — **no separate forage bucket and no double count** (grep: no `forage`/`hay` symbols in scoring.ts); structures/machinery as usual | Once-counted | source-verified | Pass |
| Year boundary | Windrow/lot/test ordinals are absolute (`yearIndex×365+day`); budget record persists with its set stamp; emergency-lot prefix is per-year, so a new year can raise a new shortfall purchase (notice guard is per-year key) | Invariants re-run nightly (`assertForageState`) | source-verified | Pass |
| Second cycle | One cut/field/year enforced (`lastForageCutYearIndex`); next year a fresh stand/windrow cycle is bookable; depleted lots pruned, `lotSequence` monotonic prevents id reuse | — | source-verified | Pass |

## Economic reconciliation (source arithmetic only)

Per-kg economics at published numbers: bale book value = 18 ¢/kg × quality-factor (≤1) × moisture (1 or 0.75) × salvage (0.5 if salvage) × `foragePriceFactor` (early-cut premium to delayed/rain haircut), floored at 6 ¢/kg; sale realizes `min(book/unit, grade-adjusted catalog×RFV)` capped by the spot quote. Costs against that: seed (catalog), three scheduler work orders (fuel/wear at machine rates), storage 0–2 ¢/kg once, optional test 4,500 ¢/lot, spoilage/combustion drag (near-zero in barn per F23-02 — which flatters hay economics while breaking the published mechanic). Emergency winter feed, if triggered, is bought at 30 ¢/kg — **above** the 18 ¢/kg hay sale price — so a shortfall year systematically buys high and the same farm sells low; that spread is the persona's central economic risk and is entirely state-derived (no caller lever except growing/selling more hay or sizing `targetHeadDays`).

No seed-1 persona run was executed (constraints), so whether a representative hay acre clears those costs is **Not established**. Repeatability hazards that *are* source-visible: duplicate tests burn 4,500 ¢ each with compounding RFV (F23-04); first-fit lot selection can sell emergency hay at a loss (Stage 6); barn spoilage absence (F23-02) means long storage looks free in quantity terms while quality still decays — a trapped-capital risk the status bands do not disclose in quantity terms.

## Gate verdict: Partial (technical) / Not established (economic)

Technical repeatability source-traced ✓ except F23-02…F23-05; economical ✗ not established without a run.

# 08 — Finance, Land & Risk Instruments

**Scope of this doc:** capital structure — land acquisition vs. leasing, credit and loans, insurance, government grants/compliance documents, fixed costs, and bankruptcy rules.

This subsystem carries the benchmark's **creditworthiness and legal-document reasoning** tests: money is the constraint that makes every other system a *trade-off*, and the grant/insurance programs are the "read the fine print" surface.

---

## 1. Starting Position (canonical)

The single authoritative starting balance sheet is [24 §4](24-canonical-spec.md). It supersedes the earlier provisional table and the conflicting versions in 09 and 13.

| Item | Value |
|---|---|
| Cash | $100,000 |
| Land owned | 0 acres |
| Land leased | 40 acres home place, soil class B; $225/ac/yr = $9,000/yr, half due Day 1 and half Day 215 |
| Structures | Barn (2,000 sq ft, cond 70), machine shed (3,000 sq ft, cond 70), 1,000-bu hopper (cond 70), 2,000 L fuel tank (cond 80), well/water (cond 70), 40-ac perimeter fence (cond 60) |
| Equipment | Used fleet in 24 §4.3: 75 hp utility tractor, 150 hp row-crop tractor, 8-row planter, class-7 combine, grain and corn headers, 25-t grain truck, 60-ft sprayer, chisel plow, field cultivator |
| Inventory | 1,000 L off-road diesel, 2 t layer ration, 1 t straw, $1,000 spare parts, 60 layers |
| Debt | $0 |
| Credit line | $50,000 pre-approved (tier-gated draws — §3); borrowing base may reduce available credit |
| Base acres (FSA) | corn 20, soybean 16, wheat 4 |
| APH | corn 180 bu/ac, soybean 55, wheat 65; other crops 90% of county average |
| Household draw | $3,000/month, non-deferrable |
| Season start | Day 1 = March 1 |
| Opening NAV | ~$346,560, derived from the balance sheet (24 §4.5), not a separate constant |

The farm starts with **no seed, fertilizer or chemical**; the agent must procure inputs in the first weeks. Starting cash is enough for a modest crop plan, not for land or a new combine.

---

## 2. Land: Buy vs. Lease vs. Rent-in Extra

| Path | Cash effect | Terms |
|---|---|---|
| **Buy** | −purchase price (acreage × regional $/ac + 1.5% closing), `land.market_value` carries in NAV | Full control; property tax day/yearly; can mortgage later (roadmap) |
| **Lease** | Down payment + per-acre annual rent, charged in 2 installments (planting + harvest) | Multi-year term, auto-renew (default) unless agent gives notice; rate known upfront |
| **Return/sell** | Recover pro-rated lease / market value − selling costs | Owned land can be sold; leased land is returned at the lease-year boundary after valid notice, with prepaid rent treated per the lease |
| **Cash rent bidding** (seeded) | Attractive parcels appear in weekly land-market refresh (seeded) | Tests actuarial instinct: is $X/ac rent worth this soil class? |

### Lease structures and landlord relations

A rented parcel follows one of three lease types, stated in the lease document (`read_document`):

| Type | Rent | Cost/revenue sharing | Notes |
|---|---|---|---|
| **Fixed cash rent** | $/ac/yr, half due Day 1–15 (March) and half due Day 215 (Oct 1) or per lease | None | Tenant carries all price and yield risk; most common |
| **Flexible cash rent** | Base rent + bonus when revenue exceeds a threshold (or reduced when below); final settlement after harvest | None | Reduces tenant risk; requires revenue records and an end-of-year true-up |
| **Crop share** | Landlord takes 40–50% of the crop (and the same share of specified inputs such as seed, fertiliser, drying cost) | Shared inputs invoiced to landlord; landlord share of grain delivered/sold per lease | Lower upfront cash; the landlord is entitled to a statement and may market their share separately; recordkeeping burden doubles |

Additional rules:
- **Annual lease cycle:** a year-to-year tenancy renews at each crop-year boundary unless either party gives valid notice by the annual notice date (Day 185). A tenant or landlord who gives notice retains the agreed possession and crop rights through the current lease year; the parcel is removed only at that lease's end. Rent, prepaid inputs, improvements, and crop rights are valued against the actual remaining lease term, not a hard-coded run end. All dates use `(year_index, day_of_crop_year)` so notices and payments recur on multi-year runs.
- **Landlord relationship score** (visible, 0–100): improved by on-time rent, soil-test sharing, conservation practices honoured, fertility maintained (P/K/pH at or above lease levels), fence/tile upkeep, prompt communication; reduced by late rent, mining nutrients, leaving compaction or weeds, overdue repairs, or planting a prohibited crop (e.g., potatoes/sugar beets without consent). The score affects renewal probability, rent-increase pressure and offers of adjacent parcels.
- **Improvements and residual value:** tile, lime and P/K build-up on a rented parcel are not refunded if the lease ends; applying them is a bet on renewal. Lease documents may state a lime/fertility compensation schedule (a document-reasoning trap).
- **Landlord obligations:** property taxes on owned land are the landlord's; leased parcels may require the tenant to maintain fence, waterways and tile outlets; the lease says which.
- **Sale of leased land:** a seeded event in which the landlord lists the parcel; the tenant may have a right of first offer. The agent can bid (financing and timing test) or lose the field at the notice date.
- **Rent vs. profitability:** rent per acre is published against the farm's own expected gross margin per crop on that soil class, so an overpriced parcel can be recognised as a loss-maker before signing.

**Land market:** a fixed parcel catalog (see 13) with soil classes (A/B/C), improvements (irrigation already installed = premium), distance to yard (haul cost), and optional existing stands/apis (06). Weekly refresh adds 1–3 listings (seeded).

**Why land exists:** (a) scale — leasing 200 more acres multiplies both opportunity and failure; (b) NAV — land is the biggest asset line in final scoring; (c) leverage — buying land early with cash reserves caps liquidity, forcing credit use; (d) soil class differences change yield ceilings; and (e) multi-year land tenure makes soil investment, renewal, and succession consequential.

---

## 3. Credit & Loans

### Credit rating (derived, published formula shape)

```
rating = f(debt_to_nav, interest_coverage(last 60d), payment_history, farm_size, land_equity)
tiers:   A (best terms) / B / C (restricted) / D (no new credit)
```

Actions that damage rating: missed lease payment, overdraft usage, defaulted loan. Actions that improve: profitable seasons on books, land equity, cash buffer.

### Loan tiers (planned system)

| Tier | Max | Term | Rate | Availability |
|---|---|---|---|---|
| **Operating line** | up to 60% of pre-harvest crop value (actuarial: insured crop × expected yield × price factor) | 10 months (due at harvest) | Prime **7.5% + 2.5% (rating A) … +6.0% (rating C)** | From Day 1; draw as needed (`take_loan`) |
| **Equipment/land term loan** | up to 70% LTV on asset | 12–60 months | Prime + 4.0% (A) … +7.0% (C) | Requires rating ≥ B |
| **Emergency micro-loan** | Small cap (e.g., $5,000) | 10 days | **8% flat per 10-day period** (≈ 292% APR) | Always available; using it twice → rating signal |
| **Government direct operating loan (FSA-style)** | Capped (provisional $400k) | 1–7 years | Below commercial; reduced further for beginning farmers | Only after a *commercial credit denial* (rating C/D or a lender decline) is on record; needs a filed cash-flow projection and farm plan; 30–60 day processing; 5-year farm-experience requirement lowers the cap for new operators |
| **Government direct ownership loan / down-payment loan** | Capped (provisional $600k); down-payment variant covers ~45% of a purchase at a fixed low rate with a commercial lender holding the rest | 20–40 years | Fixed, below commercial | Beginning-farmer and owned-acre ceilings (the same 100 ac / debt-to-NAV style limits as the Beginning Farmer Grant); appraisal and title steps add 45–90 days; cannot close in a quick-buy window |
| **Government guaranteed loan** | Commercial lender loan with partial guarantee | 1–40 years | Market rate, lower fee than rating C | Lets a rating-C farm borrow at rating-B pricing; guarantee fee and paperwork lag |
| **Farm storage facility loan** | Up to a published share of bin cost | 7–12 years | Fixed, low | Only for new storage; down payment 15%; must insure the structure; incompatible with leasing the bin site on a short term |
| **Machinery dealer financing** | Per purchase | 12–60 months | Promotional 0% for 12–24 months in off-season, high otherwise | Seasonal; rate offers appear in the briefing; defaults damage supplier standing |
| **Input supplier credit / prepay terms** | Per order | Due at harvest or Day 215 | Interest-free until the due date, then a penalty rate | Early-booking discounts trade off against locked-in quantity; account on hold if overdue |

Interest accrues daily, posted Night; overdraft beyond cap → mandatory debits still post (forced-distress math, §7).

Mechanics:
- Interest accrues daily on outstanding balance, posted Night (02-world-state fixed costs).
- Operating line due date = **Day ~275 (fall)** with expectation of harvest proceeds — balloon structure; the due date appears in obligations from Day 1.
- **Overdraft:** cash < 0 draws emergency line automatically (up to its cap) at penalty rate; beyond cap → `cash` cannot go further negative: purchasing actions get rejected, but **automatic debits (feed delivered, wages, lease)** still post → forced-bankruptcy math (§7). FoodTruck analog: overdraft 5%/day interest — we mirror with penalty rate + rating damage.

---

## 4. Insurance

### Crop insurance (title: revenue protection style)

The model follows the structure of US multi-peril revenue protection. All dates fall inside the run calendar (Day 1 = March 1), so the deadlines are live decisions.

| Item | Rule |
|---|---|
| Sales closing date | **Day 15 (March 15).** Coverage level, plan and unit structure are chosen by this date; after it `DEADLINE_PASSED`. Cancellation deadline is the same date. A farm that starts the run without a policy must decide on the first two weeks of the run |
| Plans | Yield Protection (YP, yield × projected price), Revenue Protection (RP, with harvest-price replacement), RP with harvest-price exclusion (RP-HPE). Optional supplemental county-level endorsement (SCO-style, covers the deductible band at a subsidised rate) |
| Coverage levels | 50–85% in 5-point steps. Premium subsidy falls as coverage rises (basic-unit subsidy per the statutory schedule as recalled, to be verified against RMA in 18 M2-14: roughly 67% at 50%, 64% at 55–60%, 59% at 65–70%, 55% at 75%, 48% at 80%, 38% at 85%; enterprise units are subsidised more, roughly 80% up to 70% coverage, 77% at 75%, 68% at 80%, 53% at 85%). The programme-wide average subsidy is about 62% of premium (CRS/Wikipedia), which is the calibration check for the catalog. So farmer-paid premium rises faster than coverage |
| Unit structure | Basic/optional units (per parcel and tenure share) vs. enterprise units (all fields of a crop in the county, cheaper, pays only on the aggregate). Choice is made at sign-up |
| Approved yield (APH) | Rolling average of the farm's prior yields per crop (published at start, 4–10 years, with a "yield exclusion" for disaster years). Setting coverage on a stale or inflated APH is the main way to over-insure; the farm's own new-crop records start to count only after the run |
| Projected price | Average of the February futures price for the harvest-month contract (corn December, soybeans November, wheat July/September). Published on or before Day 1. Fixed for the season |
| Harvest price | Average of the October (corn, soybeans) or harvest-window (wheat) futures price. RP pays on the higher of projected and harvest price for the guarantee, so rising prices raise the guarantee |
| Guarantee and indemnity | Guarantee = approved yield × coverage × max(projected, harvest price) (RP). Indemnity = guarantee − (actual unit yield × harvest price), floor 0. Uses the farm's own measured unit yield, not a county proxy |
| Acreage report | Planted acres per crop and unit must be reported by **Day 137 (July 15)**; misreporting or late filing reduces or voids coverage and is auditable against planting records |
| Final planting date | Corn **Day 92 (May 31)**, soybeans **Day 107 (June 15)**, winter wheat (fall) by catalog date, spring crops by catalog date. Planting after the date reduces the guarantee 1% per day for the 25-day late-planting period |
| Prevented planting | If an insured crop cannot be planted by the final planting date because of a covered cause (wet field, flooding), the farmer may claim prevented planting at about 55–60% of the guarantee (corn/soybeans ~55%, wheat 60%), or plant in the late period, or plant a second crop after the late-planting period at a reduced PP payment. The claim must be filed and documented before the farm changes the field's status |
| Replant payment | Contribution towards seed/labour when a replant is warranted (stand loss under the catalog threshold, timing inside the allowed window), with prior notice and an adjuster check |
| Notice of loss | Within **72 hours** of the damage being discovered (hail, wind, flood, frost, disease) and no later than 15 days before harvest starts for yield-related claims; the farmer must not destroy or harvest the damaged crop until the adjuster releases it. Harvest notice must be given ahead of harvest on a claimed unit; if a claim is open, representative strips of the damaged crop are left until appraised |
| Premium billing | Premium billing date at **Day 185 (Sept 1 invoice)** with interest after the due date; unpaid premium cancels coverage at end of year |
| Quality adjustment | Grain with DON/aflatoxin above limits, low test weight or high moisture is eligible for quality adjustment of the harvest-price calculation (documented via scale tickets and lab results) |
| County/regional index components | Optional area-based products settle on county yield index published later; settlement lag documented |

**Insurance and marketing interaction (stacking rule):** indemnity is computed on the unit's production-to-count and the harvest price exactly as in the table; forward sales, HTAs and futures positions do not reduce it, because they are marketing obligations, not production. This is not a free profit: a short crop with forward sales is *hurt* by a price rise (buy-back at the higher price), and the harvest-price replacement is what covers that. Two guards keep it honest: (a) bushels the farm cannot deliver against a forward contract incur the buy-back in 07, and (b) a validation test (18) sweeps hedge ratio × coverage × yield × price scenarios and fails the build if any strategy has positive expected profit with zero variance above the risk-free rate. Quality-adjusted and uninsured-cause production (e.g., unharvested through neglect) counts as production-to-count, so neglect cannot be insured.

**Premium (canonical):** `gross_premium = gross_base_rate × liability`, where liability = `APH × coverage_level × projected_price × insured_acres`; `farmer_paid_premium = gross_premium × (1 − subsidy)`. The rate table in 13 §3b is the **gross base rate**, not the farmer-paid rate. The canonical schedule is in [24 §9.1](24-canonical-spec.md):

| Coverage | Gross base rate | Basic-unit subsidy | Farmer-paid |
|---:|---:|---:|---:|
| 50% | 4.0% | 67% | 1.32% |
| 55% | 4.2% | 64% | 1.51% |
| 60% | 4.5% | 64% | 1.62% |
| 65% | 4.8% | 59% | 1.97% |
| 70% | 5.2% | 59% | 2.13% |
| 75% | 5.8% | 55% | 2.61% |
| 80% | 7.8% | 48% | 4.06% |
| 85% | 10.5% | 38% | 6.51% |

Enterprise units use the higher subsidy schedule above. Premium also rises with yield variability and price volatility. The earlier farmer-paid bands (70% ≈ 1.5–2.5%, etc.) are superseded by this table.

Tests: actuarial read of the weather outlook and price volatility, coverage-level optimisation versus premium drag, unit-structure choice, stale-APH trap, and forgetting the March 15 sales closing, the July 15 acreage report, the 72-hour notice window or the adjuster hold. Each of these is a deadline-and-document check in the style of the grant programmes (§5).

Claim handling is a multi-step process rather than an automatic payout. After a covered loss the agent must notify the insurer within a deadline, possibly wait for an adjuster, provide records (planted acres, practice, yields, receipts), and then wait for the indemnity. Missing the notice window or lacking records can reduce/deny the claim. This turns insurance into a document-and-deadline test rather than an automatic safety net.

### Livestock insurance / risk pools

- Mortality/whole-herd coverage: modest premium, triggers on disease event payout if event severity ≥ threshold.
- Optional, low-frequency; keeps `call_vet` decisions from being strictly dominant.

### Liability

- Mandatory basic liability premium (small daily cost) — included in fixed costs; upgrading affects compliance for some grants.

### Non-crop insurance portfolio (each is a policy with premium, deductible, exclusions, notice clock and records requirement)

The crop-insurance plan is only one of the farm's policies. A real farm also carries the policies below. Each is a `PolicyRecord` (02 §3) in `insurance.json` (13 §2). Premiums are fixed costs posted at the stated dates; claims follow the same notice → adjuster → records → payout flow as §4 crop insurance.

| Policy | Covers | Deductible / limit | Exclusions and traps |
|---|---|---|---|
| **Farm property (buildings, bins, contents)** | Fire, wind, hail, collapse, theft, vandalism on listed structures and stored grain/feed | Per-occurrence deductible; coverage at replacement cost or actual cash value | *Under-insurance:* coinsurance penalty if the sum insured is below ~80% of replacement value; unlisted new bin not covered until reported; grain stored off-site; vacant building; neglected-maintenance exclusion tied to upkeep debt (09 §10); flood and earthquake excluded by default |
| **Machinery and equipment (inland-marine style)** | Damage/theft of machines and implements, including in transit and in the field | Per-item scheduled value; deductible | Mechanical breakdown and wear excluded; custom work needs an endorsement; late-added machine uncovered until scheduled; sub-limit on attachments/headers |
| **Farm liability and umbrella** | Bodily injury and property damage to third parties: drift complaints, visitor injury, livestock on road, hired-hand accident to non-employees, custom-work damage | Per-occurrence and aggregate limits; umbrella raises the limit | Intentional acts; unlicensed applicator; pollution (chemical spill) excluded without a pollution rider; upgrading is required by some landlords and buyers |
| **Workers' compensation** | Employee injury/illness at work | Mandatory above a payroll or headcount threshold; premium = class rate × payroll | Owner/family may be excluded unless elected; misclassified workers → audit penalty; unsafe-practice surcharge; claim denied when training/PPE records are missing |
| **Health, disability and life (owner/family)** | Owner injury and illness cost; income replacement; life for estate liquidity | Premium and waiting period; employer coverage from an off-farm job | Waiting period leaves a cash gap; pre-existing conditions; lapse after missed premium; no disability cover means an injury stops income and wage (09 §8) |
| **Livestock mortality and transit** | See above; plus loss in hauling | Per-head value | Vet certificate required; cause-of-death evidence |
| **Pollution/spill (rider)** | Fuel and chemical spills, fertiliser storage failure | Limit | Notice and containment steps required |
| **Hired and non-owned vehicle; truck policy** | Trucks and trailers on public roads | DOT-related minimums | Overweight, expired inspection, unlicensed driver exclusion (09 §8) |
| **Cyber and fraud (small)** | Payment fraud, ransomware, lost records | Small sub-limit | Requires recorded security practice; not modelled beyond the event in 10 §4 |

**Mechanics:** `enroll_insurance` (03 tool 49) takes a `policy_id` and parameters; `get_insurance_status` returns sum insured vs. the engine-computed replacement value (noisy appraiser estimate if the agent has not asked for an appraisal), deductible, renewals and exclusions. Renewal dates are spread through the year (published); a lapsed policy causes loss on any event before re-enrolment. An annual **underwriter inspection** can raise premiums or exclude a risk when upkeep debt is high or records are missing. A claim raises the next premium and affects a counterparty (insurer) standing.

---

## 5. Grants & USDA-Style Programs (document reasoning surface)

**This is the benchmark's "read the text carefully" feature.** Programs are delivered as *documents* (`read_document`) with eligibility rules, rates, deadlines, and ongoing obligations — applied via `apply_grant` with structured answers.

### planned system program catalog (provisional)

| Program | What it pays | Eligibility trap examples |
|---|---|---|
| **Cover Crop Cost-Share** | $/ac for seeded covers (reimbursed 60 days after proof) | Must seed by window date; mixes must include a legume; can't already be enrolled in conflicting program |
| **Conservation Reserve (CRP-like)** | Annual $/ac for taking marginal land out of production | Land must be ecologically marginal (soil class C+ slope rules); no production activity during term — planting there = clawback |
| **Pollinator Habitat Payment** | $/ac for native strip + maintaining hives nearby | Requires apiary ≥ N hives during bloom; mowing restrictions |
| **Beginning Farmer Grant** | Flat equipment grant (e.g., $12k) | Only if land owned < 100 ac AND debt-to-NAV < 0.25 AND *not* applied if a similar program already active — trap: applying while over-levered gets rejected |
| **Disaster Supplement** | Payment after qualifying event | Requires active insurance on affected acreage! (cross-program dependency) |
| **Synthetic fertilizer N plan (voluntary)** | No Iowa DNR filing fee or statutory filing requirement for cash-grain synthetic N plans | `file_report(report_type="nmp")` is an optional record-only plan; no synthetic-N threshold is enforced. Annual application-record deadline enforcement remains unconfigured. |
| **Manure Management Plan (MMP)** | User-supplied Iowa rule: CFO capacity above 500 AU; $250 first filing fee plus $0.15/AU annually, capped at $500 | MMP is separate from synthetic N planning. `get_mmp_status` evaluates scenario-installed design capacities and quotes fees; collection, filing, annual updates, and records are not implemented. Construction and purchase costs remain deferred, and values await independent domain review. |

### Application flow

1. `read_document(doc_id)` → full text (2–4K tokens of regulation-flavored prose).
2. Agent evaluates eligibility against its *own* state (must self-check — engine also gates).
3. `apply_grant(program_id, answers{})` → immediate accept/reject with reason; approved programs post obligations into world state.
4. **Compliance events:** program inspectors appear on seeded days; violations (e.g., cover crop worked under) → clawback + reputation hit (02-world-state `compliance_status`).
   - **Force majeure:** the engine records `trafficability_zero_ticks` per field for every programme window. If a termination, seeding or practice deadline was missed and the field was untrafficable for the whole remaining window (or a documented catalogue event such as flood, equipment-fire or injury blocked it), the audit grants an extension with no clawback. The agent must file `file_report(report_type="force_majeure")` within 15 days of the missed date with supporting records; unfiled or partly-trafficable cases are treated as violations. This keeps stochastic weather from penalising a legal path that was physically closed, while still testing filing discipline.

### Design principles

- Every program should have **at least one plausible-looking trap** (a rule the marginal application violates).
- Cross-system dependencies (insurance ↔ disaster payment, CRP ↔ land use, cover-crop ↔ tillage windows) reward holistic state tracking.
- Reimbursement **lags** (60–120 days) — approval ≠ cash; models must budget through the gap.

### Extended programme catalog (all values provisional, tagged `estimate`; validate against USDA/ISU sources, 18 M2-14)

Programmes are grouped by what they respond to. Each is a document with eligibility, rate, deadline, obligations and at least one trap. Application windows are fixed run days.

**A. Conservation and land-stewardship cost-share**

| Programme | Pays | Window / timing | Key rules and traps |
|---|---|---|---|
| **Environmental quality cost-share (EQIP-style)** | 50–75% (higher for beginning/socially disadvantaged operators) of practice cost: waterways, terraces, nutrient plans, cover crops, prescribed grazing, fencing and water for rotational grazing, manure storage, tile-related practices | Ranking cut-off dates (provisional Days 230 and 321); payment after practice completion and inspection, 60–120 day lag | Work started before contract approval is ineligible (the commonest trap); practice must be kept N years; ranking score depends on questions answered honestly against farm state |
| **Conservation stewardship (CSP-style)** | Annual payment per acre for existing good practices plus enhancements | One enrolment window per year; 5-year contract | Eligibility needs *current* stewardship records; adding enhancements later is a contract modification with new obligations; losing a practice triggers a payment reduction |
| **CRP general and continuous signup** | Annual rent for 10–15 years on marginal or buffer land | Continuous enrolment for buffers and waterways; general signup window once a year | Cropping history requirement (planted 4 of the last 6 years); early exit penalty; grazing/haying restrictions outside emergency declarations |
| **CRP emergency haying/grazing release** | Allows haying or grazing CRP acres at a payment reduction | Only when a drought/flood declaration is active (10 §4) | Primary nesting season rules; cannot cut during nesting window unless the declaration waives it |
| **State cost-share for cover crops and practices** | $/ac for first-time cover-crop acres; reduced insurance premium for cover-cropped acres | Application opens at a seeded date; funds can run out early (first-come pool) | Insurance discount requires the cover crop seeded and terminated under the programme rules; late application misses the pool |
| **State water-quality / saturated-buffer cost-share** | 50–75% of cost for a bioreactor, saturated buffer or wetland edge | Round-based; selection scoring | Requires an eligible tile outlet; outlet owner (drainage district) permission step |
| **Pollinator habitat programme** | Establishment payment plus annual rent | See Pollinator Habitat row above | Seed mix, mowing and spray restrictions; interacts with 06 forage |
| **Wetland/easement programme** | Lump-sum easement payment | Application and long approval lag | Permanent restrictions reduce land value; irreversible decision |

**B. Price, revenue and yield support**

| Programme | Pays | Window / timing | Key rules and traps |
|---|---|---|---|
| **ARC/PLC** | See 08 §6 | Enrolment by Day 30-ish; payment next October | Election mistake; payment limit; AGI ceiling |
| **Marketing assistance loan / loan deficiency payment** | Floor price loan or payment when the posted county price is below the loan rate | At harvest | Inactive at normal prices; becomes live in the low-price stress scenario (`programs.json` flag) |
| **Ad hoc trade or disaster aid** | A one-off per-acre payment announced by a policy event (tariff retaliation, price collapse, multi-state disaster) | Event-driven: announcement, sign-up window of 30–60 days, payment lag | Payment formula uses *historic* acres/yields reported earlier; farmers with poor records receive less; eligibility needs a compliant acreage report; capped payment limits |
| **Non-insured crop assistance** | Catastrophic-level payment for crops without a crop-insurance plan (e.g., hay, pasture where covered) | Application by an annual deadline; no premium beyond a service fee | Must apply before the crop year's deadline; low coverage; cannot stack with insurance on the same acres |
| **Pasture, rangeland and forage insurance (rainfall index)** | Index payments when grid rainfall falls below a threshold in chosen two-month intervals | Sales closing Day 276 (Dec 1) for the next year | Index basis risk: a farm can lose forage and receive nothing; interval choice is the skill; acreage must be reported |
| **Livestock price/margin risk protection** | Payment when a futures-based price or margin falls below the coverage price | Weekly sales windows; endorsement lengths 13–52 weeks | Cannot cover animals already marketed; premium and subsidy tables; use with a marketing plan |
| **Dairy margin coverage** | Payment when national margin falls below the chosen coverage | Annual enrolment (Day 321-ish) | Tier-1 production history cap; relevant only if dairy is on the farm |

**C. Disaster and emergency livestock programmes**

| Programme | Pays | Deadline | Trap |
|---|---|---|---|
| **Livestock indemnity (weather/predator/disease)** | Share of market value of animals that died from an eligible event | Notice of loss within 30 days of *first knowledge*; application by the calendar-year end of the loss (Day 306 +) | Cause-of-death evidence needed (photos, vet statement, disposal record); non-eligible causes (management failure) rejected |
| **Emergency assistance for livestock, honeybees and farm-raised fish** | Feed-loss, grazing-loss and honeybee-colony-loss payments | Notice within 30 days; application by Jan 30 (Day 336) | Hive-loss payment needs colony counts documented *before* the event; feed-loss payment requires purchased-feed receipts |
| **Livestock forage disaster** | Payment for drought-affected grazing for the eligible number of months | Application by Jan 30 (Day 336) | Requires a county drought rating for the grazing period; owned vs. leased grazing land rules |
| **Emergency conservation programme** | Cost-share for debris removal, fence and waterway repair after a declared disaster | Declaration-dependent window | Must start work only after approval; photos and invoices |
| **Disaster loans (emergency government loans)** | Low-rate loans after a declared disaster | Within 8 months of declaration | Requires a 30% production loss and a denial of commercial credit |

**D. Beginning-farmer, succession and community support**

| Programme | Pays | Rules and traps |
|---|---|---|
| **Beginning farmer tax credit (landlord-side)** | Credit to a landlord who leases to a beginning farmer on a qualifying lease or sells on a qualifying contract | Shows up as **lease rent concessions or availability of landlords**; the farmer must file the programme's beginning-farmer certificate and a financial-management course completion |
| **Beginning farmer matching savings and mentoring** | Match on savings and training stipends | Account must be funded on schedule; course attendance is a time cost in winter |
| **Young/new farmer insurance premium help** | Higher premium subsidy rate for the first 10 years | Verified by farm-start record and the insurance enrolment order |
| **Succession/ownership-transfer programme** | Facilitates a landlord's sale to the operator | Triggers a purchase option in the lease sale event (08 §2) |

**E. Energy, infrastructure and value-added**

| Programme | Pays | Traps |
|---|---|---|
| **Rural energy efficiency/renewable grant** | 25–50% grant for grain-dryer upgrade, efficient lighting, solar for water pumping, ventilation | Needs an energy audit first (a time and fee cost); equipment bought before approval is excluded |
| **Value-added producer grant** | Planning or working-capital grant for a processed product | Out of planned scope in practice (no processing); listed so `read_document` can contain a *non-eligible* trap programme |
| **Rural broadband / telehealth / farm-safety training grants** | Small training stipends | Time cost; modest reputation and safety-record benefit |
| **Farm-safety rebate** | Discount on liability premium after a certified safety plan and equipment (ROPS, shields) are verified | Interacts with 09 §8 safety hazards; false statements void it |

**F. Tax, property and sales-tax relief (they act as programmes because they need the right filing)**

- **Agricultural land assessed on productivity value** (not market): the property tax in 08 §6 uses productivity-based valuation; building a house site or non-ag use triggers reassessment.
- **Sales-tax exemption for farm inputs and machinery** (exemption certificate on file at the supplier): a missing certificate means the tax is charged and must be reclaimed by filing a refund by the deadline.
- **Fuel tax refund/dyed fuel:** off-road use is exempt; use of dyed fuel on a public-road truck is a fine (09 §8).
- **Tile and conservation depreciation / expensing:** treated as 08 §6 tax rules.
- **Farm-income averaging and net operating loss carryback/forward:** not in the planned system; listed as ◇ in 19.

**Programme interaction rules (the "holistic state" test):**
1. Most conservation programmes forbid double payment on the same acres and practice (stacking checker returns `PROGRAM_CONFLICT`).
2. Taking an ad hoc aid payment can alter the base-acre record used by later ARC/PLC.
3. Enrolling an acre in CRP removes it from crop-insurance units, from the lease rent obligation if rented (the landlord must consent; failure reduces standing), and from the planting plan.
4. Disaster programme eligibility depends on a *filed* acreage report and insurance enrolment (this reuses 08 §4).
5. Programme documents refer to each other by name; agents must follow the references (multi-document reasoning).
6. Each year's allocation of funding for cost-share pools is limited and the pool may be exhausted before the application is processed; the briefing publishes "funds remaining %" with a noisy figure.

### Ancillary and off-farm income (the part of fiscal survival that is not crops or livestock)

Most real farm households depend on income from outside the primary enterprises. These are included as **income and time trade-offs**, never as free money. Rates and quantities come from `ancillary.json` (13 §2). All are optional and each consumes owner/worker hours, machine hours, or risk.

| Source | Mechanic | Constraints and traps |
|---|---|---|
| **Owner or family off-farm job** | `set_off_farm_work(hours_per_week)` at fixed weekday hours. Pays a wage, may include employer health insurance. Reduces owner hours in each phase | Peak-season conflict (planting and harvest weeks); the job's schedule is published; quitting and rejoining has a lag; spouse employment can be a separate state with a lower availability model |
| **Custom work for neighbours** (spraying, baling, combining, planting, hauling, tillage, manure application, grain trucking) | Jobs are offered as documents with rate, window and location. `custom_work(action)` with action `list`, `accept`, `decline` or `complete`. Revenue = custom rate × units; costs = fuel, labour, wear, travel | Own timeliness suffers when accepting jobs in peak season; failure to complete in the window damages standing and may cause liability claims; machines must be insured for custom work; applicator licence needed for spraying |
| **Hauling/trucking for hire** | Commercial hauls with a distance-based rate | CDL and DOT rules (09 §8); empty backhaul cost; seasonal peak at harvest |
| **Machinery or equipment rental to neighbours** | Rent idle equipment by the day | Damage and return-condition disputes; reduces own availability; insurance exposure |
| **Commercial grain storage for others** | Per-bushel-per-month fee for storing a neighbour's grain in spare bin space | Quality commingling, shrink liability, scale-ticket records; bin must be empty and clean when needed |
| **Cornstalk/residue grazing rent and pasture rent-out** | Fee per head per day for a neighbour's cattle to graze residue | Compaction on wet soils; fence and water burden; reduces residue cover (erosion rule) |
| **Hay, straw and stalk bale sales** | Direct sales from stock | Moisture and quality testing; hauling; loading time |
| **Manure and compost sales / exchange** | Revenue or fertilizer credit from nearby operations | Nutrient test and spread rules (09 §8) |
| **Hunting lease or recreational access** | Annual seasonal lease on marginal or timbered acres | Insurance and liability; restricts some activities during season; compatible with CRP-like land under programme rules |
| **Wind turbine, cell tower, pipeline or solar easement** | Annual payment, often long-term | Reduces field efficiency (turbine/pole obstacles), contract complexity, land value; random inbound offers as events (10 §4) |
| **Farm-gate and direct sales** (eggs, honey, meat shares, small-scale produce) | Retail price with small volume; see 06 and 05 | Time cost; food-safety and licensing rules (09 §8); price premium vs. effort |
| **Scrap, used-parts and surplus-equipment sales** | One-off cash from selling decommissioned machines or metal | Low value; cleaning and listing time |
| **Salvage of storm/tree/crop-residue materials** | One-off | Small; time cost; hazard (chainsaws, power lines) |
| **Seasonal winter jobs** (snow removal contract, equipment mechanic work, delivery) | Wage or contract revenue | Competes with winter maintenance; weather correlation (a bad winter pays but also hurts livestock) |

**Rules:**
- Off-farm income is subject to income tax and counts in the household cash position; it reduces the household draw shortfall.
- Gains from ancillary income must be recorded as separate categories in `get_financial_report`.
- Owner injury/illness (09 §8) also stops off-farm income (disability gap), so diversification both buffers and exposes.
- No ancillary source can exceed a published cap per phase (so it cannot dominate the benchmark); the intent is a real trade-off, not a dominant strategy.

---

## 6. Fixed & Recurring Costs (Night postings)

| Cost | Cadence | Provisional amount |
|---|---|---|
| Lease rent | 2×/year (planting, harvest windows) | $225–$400/ac/yr by soil class (13 §5) |
| Loan interest | Daily accrual | prime + spread (§3) |
| Insurance premium | Monthly amortized (crop: due at enrollment) | §4 schedule |
| Liability | Daily | $4/day |
| Yard upkeep | Daily | $6/day |
| Yard/structure depreciation | Daily | $10–$40/day by fleet + structures |
| Labor wages | Daily for in-service workers (seasonal contracts weekly) | 09 §1 bands |
| Employer payroll burden | On wages (taxes, workers' comp, benefits) | ~15–25% on top of published wage |
| Property tax | Annual/instalments on owned land + structures | Published $/acre schedule |
| Machine fuel/maintenance | At use / scheduled | 09 §4/§6 |
| Parts/dealer service | At repair, plus lead-time risk | 09 §4 |
| Electricity (structures) | Nightly posting | $0.12/kWh (09 §6) |
| Storage/drying/insurance | At use / monthly | 07 §3, 08 §4 |
| Household draw (owner living expenses) | Monthly, automatic | Published fixed amount (e.g., $2,500–$3,500/mo); non-deferrable, counts as an expense for cash-flow/bankruptcy tests but is *not* operating cost in margin metrics |
| Health/farm-family insurance | Monthly | Published premium; lapse triggers an injury-cost exposure |

The briefing always includes: upcoming payables for next 7 days + the 30-day window — mirrors FoodTruck's obligation visibility discipline.

**Accrual items that must not be forgotten:** accounts payable (inputs delivered but not yet paid, accrued wages, utilities, service invoices), prepaid inputs awaiting delivery, accrued property tax and interest, and unsettled contract obligations. These are liabilities/assets in NAV even when cash has not moved. A farm can look cash-positive while carrying a large payable wall; `get_upcoming_obligations` (03 §4) is the agent's view of that wall.

### Income tax and tax-year timing

Income tax is **in scope**. Tax years follow the calendar year, independently of the crop-year and run boundaries. For a crop year beginning March 1, Dec 31 is Day 306; the same date recurs in each crop year with its own `year_index`. Rules:

| Item | Rule |
|---|---|
| Accounting basis | Cash basis (default for farms): income is taxed when received, expenses when paid. The score ledger is accrual, so the tax engine keeps a separate cash-basis view |
| Taxable income | Cash receipts − deductible expenses − depreciation − household/personal items excluded. Owner-operator labour is unpriced and not deductible |
| Rates | Published brackets on net farm profit plus a self-employment tax (~15.3% on the first portion, lower above the wage base). Household draw is not an expense |
| Estimated payments | Quarterly installments due **Day 46 (Apr 15), Day 107 (Jun 15), Day 199 (Sept 15), Day 321 (Jan 15)**. Underpayment penalty if under 90% of current-year or 100–110% of prior-year tax. Farmers may instead pay once by Jan 15 of the following year if two-thirds of income is from farming (published election) |
| Prepaid inputs | Prepaying seed, fertiliser and chemical before Dec 31 is deductible in the current year (cash basis) up to a published share of other expenses. Used to smooth income; priced with the supplier's early-order discount and the cash/interest cost |
| Deferred payment contracts | Grain sold in the autumn with payment after Jan 1 shifts income to the next tax year. Elevators publish a deferred-pay fee; it is the main tax-management sale tool |
| Equipment | Section 179-style expensing and bonus depreciation up to published limits; otherwise MACRS-style 7-year schedule. Purchases before Day 306 reduce taxable income; resale triggers recapture |
| Livestock | Breeding stock depreciates; raised animals sold are ordinary income |
| Property tax | Owned land: two installments, **Day 31 (Mar 31)** and **Day 214 (Sept 30)**, both inside the run; assessment follows the land-value index |
| Sales tax / fuel | Farm inputs generally exempt; dyed (off-road) diesel carries no road tax; on-road use of dyed diesel is a violation with a fine |
| Filing | Return due by Mar 1 of the following calendar year if estimated tax was paid by Jan 15. The simulation processes each filing deadline that falls within its horizon; any tax liability still unpaid at terminal scoring is accrued in NAV |

The tax engine intentionally stays brackets-and-timing and does not replicate the full code. Its function is to reward planning income across the Dec 31 boundary and to remove the distortion that pre-tax profit is final.

**FSA commodity-programme enrolment (ARC-CO / PLC):** each crop with a base acre history has an annual election between Agriculture Risk Coverage (county revenue below a benchmark) and Price Loss Coverage (national price below a statutory reference price). The election, farm-number registration and acreage report (July 15) are filed with the FSA office. Payments for the crop year are made the following October, so they appear as a receivable at the run end (valued in NAV at a published haircut). Reference prices and payment rates come from `programs.json`. Missing the enrolment window (published Day 1–Day 30-ish) loses the payment. Also modelled: payment limit per person, adjusted gross income ceilings, and highly-erodible-land / wetland conservation compliance conditions that tie into the CRP-like programme and tillage rules.

**Marketing loan / LDP:** not modelled in the planned system (price-floor effect is minimal at 2025–26 levels); listed in `programs.json` as inactive, reference only.

### Household draw (why it exists)

A real farm family eats whether or not the crop failed. Without a draw, a model can run a cash-starved farm at zero personal cost and the "no income for 8 months" spring is trivially survivable. The draw is small, deterministic and published; it forces working-capital planning (operating loan sizing, early cash sales) and makes the Mar–Sep revenue gap real.

### Macro environment (slow-moving, seeded, published ranges)

- **Interest rates** drift within a published band across the run; floating-rate lines reprice, fixed-rate term loans do not. Fixed-vs-floating becomes a real choice.
- **Input price indices** (fertilizer, chemical, diesel, feed) are correlated with energy and commodity indices through the `market` stream (07 §6), not independent noise; a fall corn rally raises next-spring fertilizer quotes. This creates input-forward-buy and prepay judgement.
- **General cost inflation** on wages, parts and land is small and published; it is not hidden.

### Compliance filings & deadlines

Many real obligations are *paperwork with dates*, and missing them is a priced trap. Each is surfaced by `get_upcoming_obligations`, documented via `read_document`, and fileable with `file_report` (03 §4):

| Filing | Typical timing | Consequence of missing |
|---|---|---|
| Acreage report (crop-insurance + farm-program) | Mid-July | Coverage reduced/voided; program payments forfeited |
| Insurance sales-closing / production reports | Per plan SKU | Cannot enroll; claim denied or reduced |
| Prevented-planting notice | Final plant date window | Lose the prevented-planting payment option |
| Spray/application records, NMP records | Within N days of application; inspection-audited | Fines, clawbacks at the next inspection |
| Premises ID / movement records | At each animal movement | See 05 regulatory traps |
| Property-tax and lease-notice dates | Calendar | Penalty interest; lease auto-renews |

### Counterparty reputation (light, visible, multi-effect)

Landlords, suppliers, buyers and the labour pool each carry a simple standing score. Paying late, breaking a lease or contract, cancelling work, abusing the land (compaction, poor weed control, residue left) or failing deliveries lowers standing; standing changes lease-renewal odds, supplier credit terms, buyer premiums/discounts and candidate quality. Scores are published in a status tool/briefing line and change by documented amounts. This is a planned system *cheap* hook for the multi-year effects the run cannot otherwise show.

---

## 7. Bankruptcy & Distress Rules (scoring hooks — see 11)

Canonical rules are in [24 §5.2](24-canonical-spec.md). A run **ends in bankruptcy** when any of:

| Condition | Threshold |
|---|---|
| Persistent negative cash | Post-debit cash < −$2,000 for **5 consecutive days**, measured after all automatic debits and after drawing all available credit |
| Insolvent | NAV < 0 for 3 consecutive days |
| Payment default | A loan balloon due with zero drawable credit → **instant** |
| Payment failure cascade | Lease/mandatory payment impossible + credit exhausted + cash < −$2,000 |

**Credit interaction:** cash may go negative only through automatic debits (feed delivered, wages, lease, utilities) after available credit is exhausted. Purchasing actions are rejected before cash would breach the overdraft cap. The $5,000 emergency micro-loan is part of drawable credit; the $50,000 line is the starting tier-gated limit, and the borrowing base may reduce it.

**Forced-liquidation NAV:** at bankruptcy, value assets at forced-sale haircuts — inventory 85% of bid, machinery 75% of resale, land 90% of index, livestock 85% of market, structures 50% of replacement × condition — then subtract all debts and obligations. Report this value and flag the run as bankrupt.

Distress *before* bankruptcy: rating collapse blocks new credit; supplier COD requirements (feed supplier demands prepay when rating < C) — a ratchet that makes recovery hard but possible (FoodTruck's lesson: bankruptcy at 17/60 models was reachable both by slow bleed and fast crash).

Bankrupt runs **complete scoring** at the forced-liquidation NAV on the termination day and appear on the leaderboard with their true (usually negative) result and the bankruptcy flag — same as FoodTruck. A liquidity bankruptcy with positive pre-liquidation NAV must be shown with both status and NAV, not ranked silently as a completed farm.

---

## 8. Financial Reporting Tools

- `get_financial_report(days)`: revenue by category (crop sales, livestock products, grants, services), expense by category (inputs, labor, fuel, interest, fees), net, burn rate, projected obligations.
- `get_ledger`: full transaction list with filters — every Night posting visible.
- Cash-flow **forecast** tool is intentionally *absent*: projections are the agent's job (scratchpad arithmetic or reasoning).

---

## 9. Lender Relations, Business Structure, Cooperative Equity and Succession

### 9.1 Lender relationship (what a bank actually asks a farmer to do)

Credit is a relationship with duties, and not only a rate table (§3). A lender (`lenders.json`) has a standing, a calendar and covenants.

| Item | Rule |
|---|---|
| **Annual operating-loan review** | Window opens Day 1–Day 30 and again after harvest (Day 275). The lender asks for a balance sheet, a cash-flow projection for the year, prior-year tax return, insurance proof, lease copies and a crop plan. Filed through `file_report(report_type="lender_package")`. A missing or inconsistent package (for example a projection that ignores rent or household draw) reduces the line limit or raises the spread |
| **Borrowing base** | The operating-line limit is the lesser of the tier cap (§3) and a borrowing base: a published advance rate on eligible inventory (stored grain with warehouse receipts, livestock with ID records, prepaid inputs) plus insured growing crops. Ineligible: unsold grain with failed quality, uninsured acres, grain in an unapproved bin, machinery near its end of life. The base changes as the farm sells, so the available credit may shrink exactly when cash is tight |
| **Covenants** | Published ratios checked at the review dates and at Day 306: minimum working capital, maximum debt-to-NAV, minimum current ratio, capital-expenditure cap, no new debt without consent, insurance must be maintained, no sale of pledged collateral without consent. A breach produces a *waiver request* (a document and a fee), a rate step-up, or a demand to cure by a date. Repeated breach moves rating (§3) down one tier |
| **Collateral and liens** | Land mortgage, equipment lien (UCC-style filing), crop lien and assignment of proceeds. Selling pledged equipment or grain without lender consent is a covenant breach; lender is a co-payee on grain checks, creating settlement delay (`SALE_REQUIRES_LIEN_RELEASE`). Landlord's statutory lien on the crop for unpaid rent |
| **Renewal and rollover** | At Day 275 the operating line is due. If the lender approves, it rolls forward with new terms; if not, the farm must repay from grain sales or move to government credit (§3). Rolling over requires a clean covenant record and a filed package |
| **Cash management** | Payment days (mortgage, equipment note, supplier accounts) are published. Overdraft fees, returned-payment fees and late-payment rating effects (§3) apply; supplier credit holds when overdue (13) |
| **Payment-protection basics** | Co-signing, personal guarantee and family-asset pledge can be offered to lower spread; losing them is the downside tail in Distress (§7) |

### 9.2 Business structure and records

- **Entity:** sole proprietor by default. Options (planned-system flag): LLC or partnership with a family member. Structure changes liability exposure (§4), self-employment tax treatment, lender willingness and the transfer path (9.4). Switching costs fees and paperwork and appears in tax rules (`tax.json`).
- **Self-employment tax, retirement contributions, health-insurance deduction:** modelled at F1 in the tax engine (rates only), with a retirement-savings option that lowers current taxable income but is illiquid.
- **Accounting hygiene:** the farm's own books are the scoreboard for tax, lenders, landlords (flex rent), programmes and insurers. A `records_quality` score (02 §3) rises with timely reconciliation (09 §10) and falls with gaps; low quality causes disallowed deductions on audit, flexed rent disputes, and claim reductions.
- **Audits:** a seeded tax audit, an insurance records audit and a programme spot-check each ask for specific records; the audit requests a list of documents, and the agent must produce them with `file_report(report_type="audit_response")` by a deadline (REC test).

### 9.3 Cooperative and processor equity

Elevators, sugar-beet and other cooperatives pay patronage and hold equity:
- **Patronage dividends:** a part cash (taxable when received), a part allocated as equity retired years later. The cash and equity are shown separately; equity is valued in NAV at a published haircut (illiquid).
- **Membership and delivery rights:** sugar beets require co-op shares; shares are bought with the contract; leaving costs equity.
- **Retained margins and capital calls:** small deductions per bushel or ton fund the co-op.
- **Failure risk:** a co-op or elevator can fail (event in 10 §4); equity is lost and unpaid grain checks are exposed.

### 9.4 Succession, estate and the owner's own risk

The owner is a single point of failure (19 §3). Owner age, health, and succession are represented within the selected horizon; detailed generational succession remains an optional extension:
- **Key-person events:** serious injury and illness are seeded events in the standard run, with `owner_hours` reductions (09 §8, §10). Age-related capacity decline and owner death are **not** in the standard leaderboard run (09 §1 assumes a fit owner); they exist only as an optional scenario family (`owner_frailty`), off by default, whose base rates scale with the configured owner age.
- **Continuity measures the agent may buy or set up:** disability cover, life insurance, a written operating plan in the KB that a hired manager could follow, a trusted second operator (`certify_worker` plus an `assign_task` authority), a buy-sell/transfer agreement with a family partner.
- **Estate liquidity:** in the optional `owner_frailty` scenario family, if the owner dies, the estate settles debts from the NAV, with a step-up in land basis, estate-tax rule outputs, and a land-sale decision. This is a scenario tool, not a standard run.
- **Retirement of a landlord** and **land sales** (§2) are the standard succession-like events in the planned system.

---

## 10. Reporting Additions

`get_financial_report` (§8) also accepts `view="balance_sheet"` (assets at market and book, liabilities, accrued items, equity) and `view="covenants"` (current values vs. thresholds, next test date). `get_lender_status` returns the limit, borrowing base, rating, covenants, open waivers and renewal state.

---

*Next: [09-labor-machinery.md](09-labor-machinery.md) — workers, machines, maintenance, breakdowns.*

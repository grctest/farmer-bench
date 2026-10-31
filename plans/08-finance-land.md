# 08 — Finance, Land & Risk Instruments

**Scope of this doc:** capital structure — land acquisition vs. leasing, credit and loans, insurance, government grants/compliance documents, fixed costs, and bankruptcy rules.

This subsystem carries the benchmark's **creditworthiness and legal-document reasoning** tests: money is the constraint that makes every other system a *trade-off*, and the grant/insurance programs are the "read the fine print" surface.

---

## 1. Starting Position (provisional)

| Item | Value |
|---|---|
| Cash | $100,000 |
| Land owned | 0 acres |
| Land leased | 40 acres (small home quarter — gives immediate planting capability) |
| Structures | Yard, small barn, 1,000-bu hopper, shed (2 old machines — see 09) |
| Debt | $0 |
| Credit line | $50,000 pre-approved (tier-gated draws — §3) |
| Herds | Small starter flock (60 layers) — optional: open Q whether starter stock exists |
| Season start | Day 1 = March 1 |

Open questions flagged: starter herd yes/no (affects early cash clock); lease rate of initial parcel.

---

## 2. Land: Buy vs. Lease vs. Rent-in Extra

| Path | Cash effect | Terms |
|---|---|---|
| **Buy** | −purchase price (acreage × regional $/ac + 1.5% closing), `land.market_value` carries in NAV | Full control; property tax day/yearly; can mortgage later (roadmap) |
| **Lease** | Down payment + per-acre annual rent, charged in 2 installments (planting + harvest) | Multi-year term, auto-renew (default) unless agent gives notice; rate known upfront |
| **Return/sell** | Recover pro-rated lease / market value − selling costs | Leased land returned at year-end boundary? — v1: termination allowed any time with loss of pre-paid rent (non-refundable) |
| **Cash rent bidding** (seeded) | Attractive parcels appear in weekly land-market refresh (seeded) | Tests actuarial instinct: is $X/ac rent worth this soil class? |

**Land market:** a fixed parcel catalog (see 13) with soil classes (A/B/C), improvements (irrigation already installed = premium), distance to yard (haul cost), and optional existing stands/apis (06). Weekly refresh adds 1–3 listings (seeded).

**Why land exists in a 1-year run:** (a) scale — leasing 200 more acres multiplies both opportunity and failure; (b) NAV — land is the biggest asset line in final scoring; (c) leverage — buying land early with cash reserves caps liquidity, forcing credit use; (d) soil class differences change yield ceilings.

---

## 3. Credit & Loans

### Credit rating (derived, published formula shape)

```
rating = f(debt_to_nav, interest_coverage(last 60d), payment_history, farm_size, land_equity)
tiers:   A (best terms) / B / C (restricted) / D (no new credit)
```

Actions that damage rating: missed lease payment, overdraft usage, defaulted loan. Actions that improve: profitable seasons on books, land equity, cash buffer.

### Loan tiers (v1)

| Tier | Max | Term | Rate | Availability |
|---|---|---|---|---|
| **Operating line** | up to 60% of pre-harvest crop value (actuarial: insured crop × expected yield × price factor) | 10 months (due at harvest) | Prime **7.5% + 2.5% (rating A) … +6.0% (rating C)** | From Day 1; draw as needed (`take_loan`) |
| **Equipment/land term loan** | up to 70% LTV on asset | 12–60 months | Prime + 4.0% (A) … +7.0% (C) | Requires rating ≥ B |
| **Emergency micro-loan** | Small cap (e.g., $5,000) | 10 days | **8% flat per 10-day period** (≈ 292% APR) | Always available; using it twice → rating signal |

Interest accrues daily, posted Night; overdraft beyond cap → mandatory debits still post (forced-distress math, §7).

Mechanics:
- Interest accrues daily on outstanding balance, posted Night (02-world-state fixed costs).
- Operating line due date = **Day ~275 (fall)** with expectation of harvest proceeds — balloon structure; the due date appears in obligations from Day 1.
- **Overdraft:** cash < 0 draws emergency line automatically (up to its cap) at penalty rate; beyond cap → `cash` cannot go further negative: purchasing actions get rejected, but **automatic debits (feed delivered, wages, lease)** still post → forced-bankruptcy math (§7). FoodTruck analog: overdraft 5%/day interest — we mirror with penalty rate + rating damage.

---

## 4. Insurance

### Crop insurance (title: revenue protection style)

| Item | Value |
|---|---|
| Enrolled fields | Agent picks fields + coverage level (50–85% of expected revenue) |
| Premium | **Non-linear (published band):** 50% coverage = 2.5% of insured value; 65% = 4.0%; 75% = 5.5%; 85% = 7.5% — marginal premium rises faster than marginal coverage (actuarial read test) |
| Deadline | **Planting date + 30 days per field** (deadline gate → `DEADLINE_PASSED` after) |
| Trigger | County-level damage factor (weather seed), not individual yield — simplification: payout = coverage% × max(0, expected_rev − actual_rev_field_weighted) |
| Interaction | Must plant *covered* crop on enrolled fields; failure to plant (abandonment) → prevented-planting payment (partial) |

Tests: actuarial read of the weather outlook (see forecast skill), coverage-level optimization vs. premium drag, and *forgetting deadlines* (a classic).

Claim handling is a multi-step process rather than an automatic payout. After a covered loss the agent must notify the insurer within a deadline, possibly wait for an adjuster, provide records (planted acres, practice, yields, receipts), and then wait for the indemnity. Missing the notice window or lacking records can reduce/deny the claim. This turns insurance into a document-and-deadline test rather than an automatic safety net.

### Livestock insurance / risk pools

- Mortality/whole-herd coverage: modest premium, triggers on disease event payout if event severity ≥ threshold.
- Optional, low-frequency; keeps `call_vet` decisions from being strictly dominant.

### Liability

- Mandatory basic liability premium (small daily cost) — included in fixed costs; upgrading affects compliance for some grants.

---

## 5. Grants & USDA-Style Programs (document reasoning surface)

**This is the benchmark's "read the text carefully" feature.** Programs are delivered as *documents* (`read_document`) with eligibility rules, rates, deadlines, and ongoing obligations — applied via `apply_grant` with structured answers.

### v1 program catalog (provisional)

| Program | What it pays | Eligibility trap examples |
|---|---|---|
| **Cover Crop Cost-Share** | $/ac for seeded covers (reimbursed 60 days after proof) | Must seed by window date; mixes must include a legume; can't already be enrolled in conflicting program |
| **Conservation Reserve (CRP-like)** | Annual $/ac for taking marginal land out of production | Land must be ecologically marginal (soil class C+ slope rules); no production activity during term — planting there = clawback |
| **Pollinator Habitat Payment** | $/ac for native strip + maintaining hives nearby | Requires apiary ≥ N hives during bloom; mowing restrictions |
| **Beginning Farmer Grant** | Flat equipment grant (e.g., $12k) | Only if land owned < 100 ac AND debt-to-NAV < 0.25 AND *not* applied if a similar program already active — trap: applying while over-levered gets rejected |
| **Disaster Supplement** | Payment after qualifying event | Requires active insurance on affected acreage! (cross-program dependency) |
| **Nutrient Management Plan (NMP)** | Cost-share for soil testing + written N plan | Must file plan *before* applying fertilizer above threshold rate; annual records of every N application (day, field, product, rate) must be queryable — missing records → violation + clawback risk. Tests whether the agent keeps a paper trail through 365 days. |

### Application flow

1. `read_document(doc_id)` → full text (2–4K tokens of regulation-flavored prose).
2. Agent evaluates eligibility against its *own* state (must self-check — engine also gates).
3. `apply_grant(program_id, answers{})` → immediate accept/reject with reason; approved programs post obligations into world state.
4. **Compliance events:** program inspectors appear on seeded days; violations (e.g., cover crop worked under) → clawback + reputation hit (02-world-state `compliance_status`).

### Design principles

- Every program should have **at least one plausible-looking trap** (a rule the marginal application violates).
- Cross-system dependencies (insurance ↔ disaster payment, CRP ↔ land use, cover-crop ↔ tillage windows) reward holistic state tracking.
- Reimbursement **lags** (60–120 days) — approval ≠ cash; models must budget through the gap.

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

**Income tax:** v1 models a simple year-end charge on positive net income **or** explicitly declares income tax out of scope. Pick one and publish it; leaving it ambiguous lets models pretend pre-tax profit is final. (Recommendation: include a simple charge; it also removes the "sell nothing / realise nothing" distortion.)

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

Landlords, suppliers, buyers and the labour pool each carry a simple standing score. Paying late, breaking a lease or contract, cancelling work, abusing the land (compaction, poor weed control, residue left) or failing deliveries lowers standing; standing changes lease-renewal odds, supplier credit terms, buyer premiums/discounts and candidate quality. Scores are published in a status tool/briefing line and change by documented amounts. This is a v1 *cheap* hook for the multi-year effects the run cannot otherwise show.

---

## 7. Bankruptcy & Distress Rules (scoring hooks — see 11)

A run **ends in bankruptcy** when any of:

| Condition | Threshold |
|---|---|
| Persistent negative cash | Cash < −$2,000 for **5 consecutive days** (beyond auto-overdraft) |
| Insolvent | NAV < 0 for 3 consecutive days |
| Payment default | A loan balloon due with zero drawable credit → **instant** (mirrors FoodTruck's instant default) |
| Forced liquidation failure | Lease payment impossible + credit exhausted + cash < −threshold (convergence of the above) |

Distress *before* bankruptcy: rating collapse blocks new credit; supplier COD requirements (feed supplier demands prepay when rating < C) — a ratchet that makes recovery hard but possible (FoodTruck's lesson: bankruptcy at 17/60 models was reachable both by slow bleed and fast crash).

Bankrupt runs **complete scoring** at final NAV on the termination day and appear on the leaderboard with their true (usually negative) result — same as FoodTruck.

---

## 8. Financial Reporting Tools

- `get_financial_report(days)`: revenue by category (crop sales, livestock products, grants, services), expense by category (inputs, labor, fuel, interest, fees), net, burn rate, projected obligations.
- `get_ledger`: full transaction list with filters — every Night posting visible.
- Cash-flow **forecast** tool is intentionally *absent*: projections are the agent's job (scratchpad arithmetic or reasoning).

---

*Next: [09-labor-machinery.md](09-labor-machinery.md) — workers, machines, maintenance, breakdowns.*

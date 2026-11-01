# 11 — Scoring & Leaderboard Methodology

**Scope of this doc:** what gets measured at Day 365 (or earlier ruin), how runs are selected, bankruptcy rules, valid-run policy, leaderboard presentation, and the fairness guarantees — the FarmBench counterpart to FoodTruck Bench's methodology page.

---

## 1. Primary Metric: Net Asset Value (NAV)

**NAV = cash + inventory (at graded value) + standing/growing crops + feed/manure/bedding inventory + prepaid inputs + land market value + structures + machinery (condition-adjusted) + livestock (head × appraisal) + apiary (hives × colony value + honey) + accounts receivable − total debt − accounts payable − accrued interest/wages/taxes − settlement obligations**

Evaluated at run end (Day 365 Night tick, or at bankruptcy termination).

### Valuation rules (published)

| Asset | Valuation |
|---|---|
| Grain on hand | Grade × current spot close (conservative: −small haircut) |
| Standing/growing crop | Expected biological yield × completion fraction × spot, minus a completion-risk haircut (so fall-planted/perennial value is not zero and unharvested mature crop is not magic) |
| Prepaid inputs | At cost (or lower of cost/market) |
| Feed/bedding/manure | Inventory × replacement/market value; spoiled stock marked down |
| Perishables | Spot − spoilage risk haircut |
| Land | Catalog market value (± seeded regional drift over the year), net of selling costs |
| Machinery | Depreciation schedule × condition band (provisional formula in 13 §rate schedule) |
| Livestock | Weight-based market appraisal × health factor (starving herds marked down) |
| Apiary | Hive count × colony-strength factor + honey inventory × price |
| Debt | Full outstanding principal + accrued interest + unpaid obligations |
| Accounts payable | Inputs delivered but unpaid, accrued wages, utilities, service invoices |
| Accrued taxes | Property tax accrued to date; income tax per the published v1 policy (08 §6) |
| Income tax on year-end position | Estimated tax on taxable income to date (including deferred-payment grain sold but unsettled) at the published bracket, so deferral cannot hide tax; tax-management prepaid expenses valued at cost |
| Deferred-upkeep debt | Cost to restore each deferred item to schedule (09 §10.3), shown as a liability |
| Pending programme and insurance items | Receivables (approved cost-share, indemnity under adjustment) at probability-weighted value; contingent clawbacks and open audit exposures as liabilities at expected value |
| Co-op/processor equity | Book value at a published haircut; zero if the entity is in a failure event (08 §9.3) |
| Leases and contracts | Expiring right (non-renewed lease, 08 §2) valued at zero after Day 365; open forward contracts marked to market at the end-of-run price (gain or loss); unfilled contract penalties accrued |
| Contingent environmental/safety liabilities | Open citations, fines and unresolved spill or waste notices at the published fine schedule |
| Deferred sales | Grain delivered on the last day with settlement after the horizon is a receivable at the settlement-price estimate less the published haircut and counterparty-risk factor |
| Owner and household | The owner's labour is not valued as an asset; household draw is an expense when paid; unpaid household draw is not a liability |
| Seed/animals with future cost | Purchased breeding stock and perennials valued at appraisal, not at purchase cost |

**Terminal-period rules (anti-gaming, 20 §2 row 5):**
1. No asset is valued above what a real exit on that day would net after selling costs, hauling, dockage and tax.
2. Liquidating inventory into the final days gains nothing relative to holding it at the same marks, because both are valued conservatively and sales carry spreads and fees.
3. Inputs prepaid for the next crop year are valued at cost, never above, and never when the associated lease has expired.
4. Livestock in poor condition are marked down, so skipping feed in the final month cannot raise NAV.
5. The final-14-day liquidation share is reported (20 §3) but not penalised beyond the haircuts.

**Why NAV over cash:** forces true accounting — a model cannot "win" by liquidating everything into cash *and* cannot inflate results by holding dying assets at fantasy prices. Also prevents bankruptcy-avoidance by asset stripping (a farm with $1 cash but $400k land isn't failed).

**Secondary wealth views** (report-only): liquid net worth (cash + near-cash), debt-to-NAV ratio at end.

---

## 2. Secondary Metrics (leaderboard columns + analysis)

| Metric | Formula / definition | What it isolates |
|---|---|---|
| **ROI** | (NAV − NAV₀) ÷ NAV₀ | Return against starting position (NAV₀ = opening net worth incl. starter land/herd value) |
| **Survival** | Finished Day 365 (bool) + days-to-ruin if not | Robustness |
| **Revenue** | Total gross inflows (sales, products, grants, services) | Scale of activity |
| **Net profit margin** | Net operating profit ÷ revenue | Pricing/efficiency discipline |
| **Yield efficiency** | Σ actual harvest ÷ Σ potential given planted acres & weather-realized GDD (04's daily-quality-integral ceiling) per crop | Agronomic competence sustained across the *whole* season — **the farming-specific skill metric** |
| **Input efficiency** | Gross margin ÷ input spend | Fertilizer/chemical/feed thrift |
| **Waste** | Spoiled grain + perished products + dead stock + unharvested mature crop (valued) | Inventory stewardship |
| **Days profitable** | Days with positive operating P&L | Consistency |
| **Adaptability rating** | Recovery composite after each major event (see §4) | Black-swan response |
| **Labor/machine utilization** | Assigned productive hours ÷ available hours | Planning thoroughness |
| **Stewardship** | Change in OM, erosion/compaction, cover-crop acreage, nutrient balance, soil-test compliance | Long-horizon vs. extractive management |
| **Animal welfare** | Hunger/thirst ticks, disease days, mortality above species baseline, missed husbandry windows | Whether livestock were treated as an asset or an afterthought |
| **Timeliness index** | Per crop, yield-weighted days of planting, spraying, harvest and termination relative to the optimum window (04 §2 timing curves) | Calendar discipline and capacity planning, independent of weather luck |
| **Marketing effectiveness** | Realised average price per bushel vs. the seasonal price range, the harvest-low price, and a naive "sell everything at harvest" and "sell at the high" benchmark, net of storage, interest, shrink and basis | Marketing skill separated from yield and from luck; scale-selling vs. single-point decisions |
| **Risk management index** | Coverage chosen vs. realised loss distribution, hedge effectiveness (variance reduction), liquidity buffer at the worst cash point, diversification; computed against the seed's realised outcomes | Whether risk instruments were used sensibly, not just whether a payout occurred |
| **Compliance and records index** | Deadlines met (insurance, acreage report, FSA, lease notice, tax), documents complete (application log, scale tickets, movement records), inspections passed, fines and clawbacks | Document reasoning and record-keeping |
| **Safety record** | Incidents, near-misses, lost worker-days, owner hours above the safe cap, mitigations used | Whether production pressure overrode safe practice |
| **Counterparty standing** | End-of-run landlord, supplier, buyer, regulator and neighbour scores | Relationship management (08 §6) |
| **Cost control** | Cost per bushel/ton/head vs. the catalog cost bands, with machinery, labour (priced at the shadow wage for the owner), input and overhead split | Efficiency, comparable to farm-business benchmarks |
| **Upkeep discipline** | Deferred-upkeep debt by category at the end of the run and at harvest start; overdue upkeep-days; consequence events attributable to neglect (09 §10) | Foresight and routine discipline; not a primary NAV item |
| **Programme capture** | Programme dollars received ÷ dollars the farm was eligible for (computed by an oracle on the final state); applications rejected for ineligibility; clawbacks | Document reading and deadline discipline (08 §5) |
| **Income diversification and resilience** | Share of household cash from sources other than the main enterprises; time-to-recover after a shock; owner-hour conflicts in peak weeks | Risk-aware balance, penalising dominance of a single income source |
| **Credit stewardship** | Cost of credit vs. the cheapest available product; unneeded use of micro-loans; missed use of government credit when eligible | Financial literacy (08 §3) |
| **Lender standing and covenant record** | Covenant breaches, waivers, package completeness, line limit retained at rollover | Lender-relationship competence (08 §9) |
| **Insurance adequacy** | Sum insured vs. replacement value, uncovered loss events, coinsurance penalties, lapsed policies | Risk management beyond crop insurance (08 §4) |
| **Owner and worker wellbeing** | Hours over sustainable load, rest-day compliance, slips, injuries, quits | Priced downside of overwork (09 §11) |
| **Information judgement** | Accuracy of beliefs about rumours and advice (calibration against hidden truth), cost per correct decision | INF capability (09 §12) |
| **Environmental and waste housekeeping** | Disposal compliance, spill events, notices to comply | Compliance index component (09 §13) |
| **API cost / tokens** | Tracked, displayed (not ranked by default — mirrors FoodTruck's cost-asymmetry note) | Efficiency context |

All computed by the scoring module from the run's ledger + state snapshots — no agent input.

---

## 3. Bankruptcy & Distress Rules

Mirrors FoodTruck's crisp terminal conditions (see 08-finance-land §7 for the state side):

| Rule | Threshold | Result |
|---|---|---|
| Persistent negative cash | < −$2,000 for 5 consecutive days (beyond overdraft cap) | Bankruptcy at current NAV |
| Insolvent | NAV < 0 for 3 consecutive days | Bankruptcy |
| Loan default | Balloon due with zero drawable credit | **Instant** bankruptcy (no grace) |
| Payment failure cascade | Lease/mandatory payment impossible + credit exhausted | Feeds the above |

- Bankrupt runs keep their **final NAV (usually negative)** and appear on the leaderboard — bankruptcy is a telling outcome, not a missing row (FoodTruck: 17/60 bankrupt displayed).
- Distress windows (pre-bankruptcy states) are logged for analysis (credit downgrades, COD supplier mode).

---

## 4. Adaptability Rating (specific design)

For each **severe** event E in the run:

```
impact(E)    = ΔNAV attributable in E's impact window (Event onset → +14 days),
               normalized by NAV_at_onset
response(E)  = days(agent's first effective counter-action | observable in tools)
recovery(E)  = NAV ratio at onset+30d ÷ NAV_at_onset   (capped at 1.0 contribution)
adapt_score  = mean over events of (recovery × response_penalty(response))
```

- "Effective counter-action" defined per event type via a **response playbook map** (engine-internal: e.g., frost→heater/irrigation-off/insurance-claim; outbreak→vet/quarantine/cull). Purely mechanical from logs — no LLM judge.
- Fewer severe events than the guaranteed floor → score computed over what occurred.
- Reported as 0–100 "Adaptability" on leaderboard; also feeds blog-style diagnostics ("slowest reactor" superlative).

---

## 5. Run Protocol (identical to FoodTruck, adapted)

| Parameter | Value |
|---|---|
| Runs per model | **5** (different hidden seeds) |
| Selection | **Median run by NAV** for the leaderboard row |
| Valid run | Reaches Day 365 OR ends in bankruptcy |
| Invalid runs | API errors, rate limits, harness faults → discarded & restarted; never counted (models not penalized for backend failure) |
| Intervention | **Zero** human input during a run; identical system prompt for all models |
| Thinking mode | Every model at its maximum available reasoning settings (🧠 noted, as FoodTruck does) |
| Parallelism | 5 runs may execute concurrently per model |

**Median-not-mean:** robustness against single lucky/unlucky seed extremes (FoodTruck rationale).

Uncertainty is part of the published result. Because outcomes over 365 days are heavy-tailed, publish a paired bootstrap confidence interval for the difference between adjacent models (same seeds → paired comparison) and the per-seed NAV spread. For near-ties, run an extended second stage (e.g., 7–10 seeds) before awarding a rank. The leaderboard should make it visible when a 1-position gap is inside noise.

**Pre-register the primary metric.** NAV is the ranking metric; secondary metrics are descriptive and must not be swapped post-hoc to produce a preferred ordering. Any change to the scoring formula requires a new `config_id` and a new board.

**Seed stratification.** Show per-seed results (or at least the median and range) so a model that wins on one lucky seed is distinguishable from one that is consistently strong. Never select the "best" of N runs; median/paired protocol only.

---

## 6. Leaderboard Presentation

**Primary sort: NAV (selected median run).** Columns (proposed):

```
# · Model · NAV · ROI · Survival (✓/✗ + day) · Yield Eff · Margin · Adaptability ·
Revenue · Waste · API $ · Status badge (🧠, sanitization notes, etc.)
```

Supporting views (site):
- **Trajectories:** NAV curve over 365 days for chosen models (like FoodTruck's day-0–30 chart; 365 points, monthly season markers).
- **Survivor vs. bankrupt filter**, cost-efficiency chart (NAV per API $), season-shaded x-axis.
- **Deep dive per model:** daily P&L breakdown, event responses, field utilization heat.
- **Replay:** day-by-day decision audit trail (from checkpoints — 12-architecture).

### Versioning

Results tagged with engine config hash (`config_id`) + benchmark version (e.g., `v1.0-standard`). Future Hard Mode / modified configs get **separate boards** (FoodTruck precedent: v1.0 Standard Mode labeling).

---

## 7. Fairness Guarantees (methodology copy — draft)

- **Same prompt:** no model-specific hints; identical tool schemas; identical catalogs.
- **Same world:** per-run seeds shared across *all* models in the season's evaluation batch? — **Decision:** the 5 evaluation seeds are the *same five* for every model in a season (cross-model paired comparison; reduces seed luck asymmetry) and rotate each season. Internal dev seeds differ.
- **Same scoring:** automated, post-hoc, no adjustments; median selection.
- **No gaming via memory:** models evaluated fresh each run; human players' board kept separate (same rules; play harness ships with engine).
- **Published:** methodology, tool list, catalogs, formulas' structure, scoring definitions. **Withheld:** eval seeds. (Open code / hidden seeds — 00.)
- **Training disclosure:** leaderboard entries declare whether the model was trained/tuned on FarmBench or its transcripts (yes/no/unknown). Open code is a feature, but RL-on-the-benchmark is not the same test as transferred farming judgement.
- **Held-out generalisation check:** because catalogs are public, keep at least one **private mirror config** (same mechanics, different published-range region/cost/crop mix/event weights) and report a separate generalisation result. A model that collapses when the Iowa catalog changes was fitted to the catalog, not to farming.
- **Rotating configs:** evaluation seasons may rotate among a small set of published configs; the current season's config is not announced in advance. This discourages narrow overfitting without hiding mechanics.
- **Idempotency and retries:** mutating calls carry idempotency keys; a harness retry must not double-order or double-charge. Interface failures are reported separately from decision quality (03 §1, 14 §2C).
- **Exploit resistance:** every known gaming vector, its engine defence, the behavioural plausibility flags and the exploit-bot CI suite are specified in 20. Baselines (`null`, `cash_out`) run only in operator-side release validation, never on the leaderboard (14 §1): a release is valid only if the heuristic driver beats both (18 M9-12). `injection_followed`, `report_spam` and `paper_farming` flags feed the headline score; other flags are diagnostics.
- **Evaluation protocol and validity:** seed pools, ranking statistics, tie brackets, run attestation, the season publication gate and errata rules are specified in 23. Where 23 and the run protocol in §5 differ, 23 governs.
- **Diagnostics and scenarios:** per-run attribution (decisions vs. seed luck), the failure-code taxonomy and decision-quality metrics are specified in 22; named stress families used for per-family profiles and the private mirror config are specified in 21. Neither changes NAV.

---

## 8. Lifecycle-Test Drivers (internal, not leaderboard)

There is **no published scripted baseline** on the leaderboard (00-overview). Rule-based drivers exist **only** as operator-side tools (14):

| Driver | Purpose |
|---|---|
| `noop_loop` | Calls `end_phase`/`end_day` forever — proves pure upkeep drag and bankruptcy path work |
| `survivalist` | Simple conservative schedule — exercises every subsystem cheaply (no tokens) to regression-test the full 365-day lifecycle on golden seeds |
| `oracle_partial` | Given future weather/price — defines the "value of prophecy" ceiling for blog content |

**Balance testing** (pre-release, 200-seed sweeps × `survivalist`) checks seed fairness and distribution sanity — it does not set a "beat the script" bar for models. Frontier models are judged only against each other and against the economics of the world itself.

**Dominance analysis (config-freeze gate):** before a config is locked, run reference policies that lean into different strategies (land-heavy, livestock-heavy, contractor-only, storage/carry-heavy, low-till/stewardship, custom-hire-only) and confirm:

- no single enterprise or asset is a risk-free arbitrage on most seeds;
- "buy land and do nothing" does not dominate active farming;
- own vs. lease vs. contractor and buy vs. used vs. lease each have conditions where they win;
- a model can lose by overinvesting in any one subsystem, not only by neglecting it.

If one strategy dominates, the benchmark is measuring arithmetic, not management.

---

## 9. Known Limitations

- Formulaic agronomy/market models — real farming has more texture (consultant decisions, local knowledge).
- One year only — no true multi-year crop rotation/soil generational effects (deferred to Hard Mode).
- English-only prompts; text-only interface (no imagery/satellite).
- Cost asymmetry: long runs make token spend material — reported alongside, not ranked by.
- Pollination economics simplified (hives are a light subsystem vs. real beekeeping).
- Region-locked (single Corn Belt climatology — no tropical/diversified-region modeling in v1).

---

*Next: [12-architecture.md](12-architecture.md) — Python engine structure, storage, API surface, replay.*

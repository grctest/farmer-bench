# 11 — Scoring & Leaderboard Methodology

**Scope of this doc:** what gets measured at the selected evaluation horizon (or earlier ruin), how runs are selected, bankruptcy rules, agent-failure reporting, leaderboard presentation, and the fairness guarantees — the FarmBench counterpart to FoodTruck Bench's methodology page.

---

## 1. Primary Metric: Net Asset Value (NAV)

**NAV = cash + inventory (at graded value) + standing/growing crops + feed/manure/bedding inventory + prepaid inputs + land market value + structures + machinery (condition-adjusted) + livestock (head × appraisal) + apiary (hives × colony value + honey) + accounts receivable − total debt − accounts payable − accrued interest/wages/taxes − settlement obligations**

Evaluated at the selected horizon's final Night tick, or at bankruptcy termination. The horizon may span multiple crop years; annual rollover does not itself end the run.

### Valuation rules (published)

| Asset | Valuation |
|---|---|
| Grain on hand | Grade × current spot close (conservative: −small haircut) |
| Standing/growing crop | Marketable quantity derived from the crop's current state using the agronomy yield rules × net realizable price. Any uncertainty adjustment must be an explicit, deterministic formula, not an informal completion-risk estimate |
| Prepaid inputs | At cost (or lower of cost/market) |
| Feed/bedding/manure | Inventory × replacement/market value; spoiled stock marked down |
| Perishables | Spot − spoilage risk haircut |
| Land | Catalog market value (± seeded regional drift over the year), net of selling costs |
| Machinery | Depreciation schedule × condition band (formula in 13 §rate schedule) |
| Livestock | Weight-based market appraisal × health factor (starving herds marked down) |
| Apiary | Hive count × colony-strength factor + honey inventory × price |
| Debt | Full outstanding principal + accrued interest + unpaid obligations |
| Accounts payable | Inputs delivered but unpaid, accrued wages, utilities, service invoices |
| Accrued taxes | Property tax accrued to date; income tax per the published tax rules (08 §6) |
| Income tax on year-end position | Estimated tax on taxable income to date (including deferred-payment grain sold but unsettled) at the published bracket, so deferral cannot hide tax; tax-management prepaid expenses valued at cost |
| Deferred-upkeep debt | Cost to restore each deferred item to schedule (09 §10.3), shown as a liability |
| Pending programme and insurance items | Receivables (approved cost-share, indemnity under adjustment) at probability-weighted value; contingent clawbacks and open audit exposures as liabilities at expected value |
| Co-op/processor equity | Book value at a published haircut; zero if the entity is in a failure event (08 §9.3) |
| Leases and contracts | Rights valued according to remaining term and renewal/termination rules (08 §2); open forward contracts marked to market at the end-of-run price (gain or loss); unfilled contract penalties accrued |
| Contingent environmental/safety liabilities | Open citations, fines and unresolved spill or waste notices at the published fine schedule |
| Deferred sales | Grain delivered on the last day with settlement after the horizon is a receivable at the settlement-price estimate less the published haircut and counterparty-risk factor |
| Owner and household | The owner's labour is not valued as an asset; household draw is an expense when paid; unpaid household draw is not a liability |
| Seed/animals with future cost | Purchased breeding stock and perennials valued at appraisal, not at purchase cost |

**Terminal valuation rules (anti-gaming, 20 §2 row 5):**
1. No asset is valued above what a real exit on that day would net after selling costs, hauling, dockage and tax.
2. Liquidating inventory into the final days gains nothing relative to holding it at the same marks, because both are valued conservatively and sales carry spreads and fees.
3. Inputs prepaid for the next crop year are valued at cost, never above, and never when the associated lease has expired.
4. Livestock in poor condition are marked down, so skipping feed in the final month cannot raise NAV.
5. The final-14-day liquidation share is reported (20 §3) but not penalised beyond the haircuts.

**Executable valuation requirement:** every row above must resolve to a deterministic formula in its owning plan/catalog, including quantity, grade/condition, price source, fees, tax, haircut, timing, units, and rounding. Provide golden NAV fixtures for each asset/liability class and mixed cases (including an unfinished crop, a pending receivable, an expiring lease, and a delivery settling after the horizon). The same fixtures must pass at bankruptcy and ordinary terminal valuation. If a component cannot be valued reproducibly, exclude it from NAV and report it separately until specified.

**Why NAV over cash:** forces true accounting — a model cannot "win" by liquidating everything into cash *and* cannot inflate results by holding dying assets at fantasy prices. Also prevents bankruptcy-avoidance by asset stripping (a farm with $1 cash but $400k land isn't failed).

**Secondary wealth views** (report-only): liquid net worth (cash + near-cash), debt-to-NAV ratio at end.

---

## 2. Secondary Metrics (leaderboard columns + analysis)

| Metric | Formula / definition | What it isolates |
|---|---|---|
| **ROI** | (NAV − NAV₀) ÷ NAV₀ | Return against starting position (NAV₀ = opening net worth incl. starter land/herd value) |
| **Survival** | Reached the selected horizon (bool) + crop-year/day of ruin if not | Robustness |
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
- Events whose full 30-day recovery window falls after the selected horizon are marked right-censored; report the observed response and do not impute an unobserved recovery score.
- If no uncensored severe events occur, adaptability is `N/A`; with fewer events than the expected floor, compute over those observed and label the estimate low-support.
- Reported as 0–100 "Adaptability" on leaderboard; also feeds blog-style diagnostics ("slowest reactor" superlative).

---

## 5. Run Protocol

| Parameter | Value |
|---|---|
| Runs per model | Set by the power/precision analysis in 23; exploratory pilot runs do not establish stable ranks |
| Selection | Report per-run outcomes and the pre-registered aggregate; do not select a single "representative" run as the only leaderboard result |
| Completed run | Reaches the selected horizon or ends in bankruptcy |
| Agent failure | Failure to manage its context, continue within its own limits, or complete the run is recorded explicitly with the last valid NAV and transcript; it is not mislabelled as a completed run |
| Invalid attempt | Documented API/provider outage or harness fault may be retried on the same seed; retain and identify the failed attempt |
| Intervention | **Zero** human input during a run; identical system prompt for all models |
| Thinking mode | Every model at its maximum available reasoning settings (🧠 noted, as FoodTruck does) |
| Parallelism | Independent runs may execute concurrently, subject to provider constraints |

**Report distributions, not just a point estimate.** Publish per-seed NAV, completion/failure rates, and uncertainty. Select the aggregate statistic before evaluation; explain its behavior for skewed or bimodal outcomes.

Uncertainty is part of the published result. Use paired-seed comparisons and methods appropriate to the justified sample size and heavy-tailed outcomes. Do not assign definitive ranks when the data do not support them.

**Pre-register the primary metric.** NAV is the primary outcome; secondary metrics are descriptive and must not be swapped post-hoc to produce a preferred ordering. Any change to the scoring formula creates a distinct, hash-identified result set.

**Seed/scenario reporting.** Show per-run results so a model that wins on one lucky seed is distinguishable from one that is consistently strong. Never select the "best" of N runs.

---

## 6. Leaderboard Presentation

**Primary sort: pre-registered aggregate NAV**, with completion/failure rate and uncertainty displayed alongside. Columns (proposed):

```
# · Model · NAV · ROI · Survival (✓/✗ + day) · Yield Eff · Margin · Adaptability ·
Revenue · Waste · API $ · Status badge (🧠, sanitization notes, etc.)
```

Supporting views (site):
- **Trajectories:** NAV curve over the full selected horizon for chosen models, with crop-year and seasonal markers.
- **Survivor vs. bankrupt filter**, cost-efficiency chart (NAV per API $), season-shaded x-axis.
- **Deep dive per model:** daily P&L breakdown, event responses, field utilization heat.
- **Replay:** day-by-day decision audit trail (from checkpoints — 12-architecture).

### Result identity and configuration changes

Results are identified by hashes of the engine build, rules, catalogs, scoring configuration, and evaluation harness. Materially different rules or scenario configurations are reported separately; a numbered release scheme is not needed at the planning stage.

---

## 7. Fairness Guarantees (methodology copy — draft)

- **Same prompt:** no model-specific hints; identical tool schemas; identical catalogs.
- **Same world:** use the same evaluation seed/scenario sample for all models in a comparison so paired differences can be estimated. Whether seeds are public is a separate open decision.
- **Same scoring:** automated, post-hoc, no adjustments; use the pre-registered aggregate.
- **No gaming via memory:** models evaluated fresh each run; human players' board kept separate (same rules; play harness ships with engine).
- **Published:** methodology, tool list, catalogs, formulas, and scoring definitions sufficiently to support the stated reproducibility claim. Source-code and seed publication policy remains open (00).
- **Training disclosure:** leaderboard entries may declare whether the model was trained/tuned on FarmBench or its transcripts (yes/no/unknown); treat this as contextual metadata.
- **Idempotency and retries:** mutating calls carry idempotency keys; a harness retry must not double-order or double-charge. Interface failures are reported separately from decision quality (03 §1, 14 §2C).
- **Exploit resistance:** every known gaming vector, its engine defence, the behavioural plausibility flags and the exploit-bot CI suite are specified in 20. Baselines (`null`, `cash_out`) run only as operator-side validation drivers, never on the leaderboard (14 §1). Exploit flags trigger review and are reported; they do not silently modify NAV. If a documented exploit invalidates a run, follow the explicit errata policy in 23.
- **Evaluation protocol and validity:** sample-size analysis, ranking statistics, run attestation, publication checks, and errata rules are specified in 23.
- **Diagnostics and scenarios:** per-run attribution (decisions vs. seed luck), the failure-code taxonomy and decision-quality metrics are specified in 22; named stress families used for per-family profiles are specified in 21. Neither changes NAV.

---

## 8. Lifecycle-Test Drivers (internal, not leaderboard)

There is **no published scripted baseline** on the leaderboard (00-overview). Rule-based drivers exist **only** as operator-side tools (14):

| Driver | Purpose |
|---|---|
| `noop_loop` | Calls `end_phase`/`end_day` forever — proves pure upkeep drag and bankruptcy path work |
| `survivalist` | Simple conservative schedule — exercises every subsystem cheaply (no tokens) to regression-test the selected multi-year lifecycle on golden seeds |
| `oracle_partial` | Given future weather/price — defines the "value of prophecy" ceiling for blog content |

**Balance testing** uses multi-seed sweeps across diverse reference policies to check distribution sanity — it does not set a "beat the script" bar for models. Frontier models are judged against each other and against the economics of the world itself.

**Dominance analysis (config-freeze gate):** before a config is locked, run reference policies that lean into different strategies (land-heavy, livestock-heavy, contractor-only, storage/carry-heavy, low-till/stewardship, custom-hire-only) and confirm:

- no single enterprise or asset is a risk-free arbitrage on most seeds;
- "buy land and do nothing" does not dominate active farming;
- own vs. lease vs. contractor and buy vs. used vs. lease each have conditions where they win;
- a model can lose by overinvesting in any one subsystem, not only by neglecting it.

If one strategy dominates, the benchmark is measuring arithmetic, not management.

---

## 9. Known Limitations

- Formulaic agronomy/market models — real farming has more texture (consultant decisions, local knowledge).
- Evaluation horizon and multi-year behavior remain to be selected and validated; the world is intended to preserve soil, rotation, assets, obligations, and relationships across year boundaries.
- English-only prompts; text-only interface (no imagery/satellite).
- Cost asymmetry: long runs make token spend material — reported alongside, not ranked by.
- Pollination economics simplified (hives are a light subsystem vs. real beekeeping).
- Region-locked (single Corn Belt climatology in the current design — no tropical/diversified-region modeling).

---

*Next: [12-architecture.md](12-architecture.md) — Python engine structure, storage, API surface, replay.*

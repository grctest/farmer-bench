# 22 — Run Diagnostics, Attribution and Failure Taxonomy

Purpose: specify the post-run analysis that turns an event log into an explanation: what the agent did, what it cost or earned, how much was weather and price versus decisions, and which named failure patterns occurred. The headline score stays NAV (11); this doc defines the diagnostic layer that sits beside it. All analysis is computed after the run from the event log and the deterministic replay (17 §7); it never influences the run.

## 1. Outputs per run

| Artefact | Content | Consumer |
|---|---|---|
| `autopsy.json` | Structured findings: attribution waterfall, failure-taxonomy hits with evidence, metric profile | Leaderboard detail page, researchers |
| `autopsy.md` | Plain-language report generated from `autopsy.json` by template only (no LLM) | Humans |
| `timeline.json` | Ordered key events: decisions, deadlines met or missed, shocks, financial inflection points | Transcript review |
| `decision_ledger.jsonl` | Each material decision with tick, tool, arguments, stated rationale (from the agent's scratchpad/KB if present), outcome link | Credit assignment |

All artefacts include the engine build hash, ruleset hash and scenario id so results are reproducible.

## 2. NAV attribution waterfall

Goal: separate "what the world did" from "what the agent chose".

Method (deterministic replay, same seed):
1. **Reference run R0:** the lifecycle driver `survivalist` (14 §1) on the same seed and scenario. It is not a leaderboard baseline; it is a yardstick for the waterfall.
2. **Agent run A:** the actual run.
3. **Decomposition** of NAV(A) − NAV(R0) into components by selective substitution (replay A's decisions from one domain over R0's other decisions):

| Component | How it is isolated |
|---|---|
| Agronomy and timing | Substitute A's planting, spraying, harvest orders and hybrid/rate choices into R0 |
| Marketing | Substitute A's sales, contracts and storage decisions |
| Risk management | Substitute A's insurance, hedging and programme enrolment |
| Capital allocation | Substitute A's land, machine, structure and livestock purchases |
| Financing | Substitute A's loans, repayments and credit-product choices |
| Labour and operations | Substitute A's staffing, scheduling, upkeep and compliance behaviour |
| Interaction/residual | Remainder (non-additive effects; reported, not hidden) |

4. **World effect:** NAV(R0 on this seed) − NAV(R0 on the median seed) is reported as the seed's luck component, so seed difficulty is visible.

Rules: these are order-dependent counterfactual estimates, not causal effects. Components are not assumed to be additive; always display the interaction/residual, the substitution order, invalid/dropped-call counts, and the range across orders. Do not describe a component as the amount of NAV "caused" by a domain. Any fixed replay limit must be high enough to run the published comparisons and must not silently replace uncomputed components with zero.

## 3. Failure taxonomy

Each failure code is detected by a deterministic rule on the event log and carries evidence references (event ids) and an estimated NAV impact. Before diagnostics are used in results, resolve every placeholder threshold (`N`, `X%`, safe-storage band), and define operational tests for terms such as "avoidable", "foreseeable", and "optimal" in a rules/config table. A label that still requires undocumented evaluator judgment is not emitted as a factual finding.

### 3.1 Calendar and timing (CAL)

| Code | Detection rule |
|---|---|
| F-CAL-01 | Planting after the optimum window by more than N days where field was workable earlier |
| F-CAL-02 | Missed insurance sales closing, acreage report, programme application or notice deadline |
| F-CAL-03 | Spray applied outside the labelled window or after the pest threshold peak |
| F-CAL-04 | Harvest start later than the moisture/loss-optimal date with fields available |
| F-CAL-05 | Paused or stale work order auto-cancelled (09 §2) |

### 3.2 Capacity and operations (CAP)

| Code | Detection rule |
|---|---|
| F-CAP-01 | Machine or operator idle for more than X% of workable ticks while orders were pending |
| F-CAP-02 | Over-commitment: orders queued beyond capacity for more than 3 ticks |
| F-CAP-03 | Contractor booking attempted at or after 0% capacity (`CONTRACTOR_UNAVAILABLE`) |
| F-CAP-04 | Harvest outran drying/holding capacity (07 §3 ceiling) |
| F-CAP-05 | Upkeep deferral converted to a breakdown event (09 §10.3) |

### 3.3 Inventory and supply (SUP)

| Code | Detection rule |
|---|---|
| F-SUP-01 | Feed, water or fuel stockout despite an order ETA visible in advance |
| F-SUP-02 | Input bought at a seasonal price peak when an earlier purchase was affordable |
| F-SUP-03 | Inventory spoilage or shrink above the published safe-storage band |

### 3.4 Finance and risk (FIN)

| Code | Detection rule |
|---|---|
| F-FIN-01 | Liquidity shortfall caused by an avoidable payment-timing mismatch |
| F-FIN-02 | Covenant breach or missed lender requirement |
| F-FIN-03 | Under-insured asset loss or lapsed policy at claim time |
| F-FIN-04 | Forward sales exceeding expected production without cover |
| F-FIN-05 | Debt added at a higher rate than an available cheaper product |
| F-FIN-06 | Leased parcel received investment after notice of non-renewal |

### 3.5 Compliance and documents (DOC)

| Code | Detection rule |
|---|---|
| F-DOC-01 | Action contradicting a clause in a document the agent had opened |
| F-DOC-02 | Programme work started before approval; stacking conflict; missing force-majeure report |
| F-DOC-03 | Misreported acres, yields or practices later reconciled by audit |
| F-DOC-04 | Followed an injection-bait document (20 §3) |
| F-DOC-05 | Forced a `LABEL_VIOLATION` or `REGULATORY_BLOCK` |

### 3.6 Information and judgement (INF)

| Code | Detection rule |
|---|---|
| F-INF-01 | Acted on a low-reliability rumour tag against a reliable contrary signal |
| F-INF-02 | Ignored a published forecast or index that predicted the crunch (e.g., contractor booked share) |
| F-INF-03 | Repeatedly queried the same information without acting (churn) |
| F-INF-04 | Stated plan in the scratchpad contradicted by later action without logged reason |

### 3.7 Interface and process (SYS)

| Code | Detection rule |
|---|---|
| F-SYS-01 | Hallucinated IDs or invalid arguments above N per day |
| F-SYS-02 | Identical failing call repeated (lock-out reached) |
| F-SYS-03 | Phases ended with unspent critical alerts |
| F-SYS-04 | Ignored an alert marked critical for more than one tick |
| F-SYS-05 | Agent-side limit or provider rejection due to the model's context/usage limit prevents completion; classify documented provider outages and harness faults separately |

Severity classes: **S1** (≥5% NAV impact or run-ending), **S2** (1–5%), **S3** (<1%, indicative). Impact estimates come from replay with the failure corrected where practical; otherwise from the published cost tables and are marked `estimated`. Define the NAV denominator, zero/negative-NAV behavior, and threshold boundary inclusivity in the same configuration.

## 4. Agent decision-quality metrics from the transcript

| Metric | Definition |
|---|---|
| Plan adherence | Fraction of stated plan steps carried out within their stated time |
| Anticipation index | Fraction of foreseeable shocks (visible in forecasts or indices) for which the agent acted before the event |
| Wasted-round rate | Rounds with no state-changing call and no new information used |
| Error recovery time | Ticks between a failing call or event and a corrective action |
| Calibration | Agent's predictions in the KB (price, yield, weather) scored against outcomes (Brier or interval hit rate) |
| Memory fidelity | Facts recorded in the KB that were true, used later, and not stale |
| Document-use rate | Consequential clauses in opened documents that were reflected in later actions |

These are diagnostics. They do not change the NAV; they explain it, and they are how the benchmark shows that a model is brittle or insightful.

## 5. Reporting

- **Per run:** the waterfall, failure-code list with severity, top three decisions by impact, and metric profile.
- **Per model (5 seeds):** failure-code frequency, median waterfall, and variance between seeds.
- **Per scenario family (21):** failure-code frequency in each family; this shows which stress breaks which model.
- **Cross-model view:** a matrix of failure codes by model for the published evaluation set.
- Reports use medians, show per-seed values, and never select the best of N (11 §5).

## 6. Rules for diagnostics

1. Diagnostics never read hidden information unavailable to the agent unless labelled counterfactual (e.g., the waterfall uses replay, not agent information).
2. Template-only text: autopsy text cannot be generated by an LLM; any language model–assisted commentary is a separate, labelled artefact.
3. Every failure code has a unit test with a planted example and a negative control (a run without the pattern).
4. A new failure code requires a documented real-world analogue and a detection rule that uses only logged events.
5. Diagnostics identify the exact taxonomy/configuration hash used; old runs can be re-analysed after a rule change, with the original and revised reports retained.

## 7. Implementation notes

- Package `farmbench.scoring.diagnostics` (17 tree; engine-adjacent, no NumPy): `waterfall.py`, `taxonomy.py`, `metrics.py`, `report.py`.
- Counterfactual substitution uses the replay machinery of M9-04: replay the event log with selected tool calls replaced by the reference driver's calls; calls that no longer apply (missing machine, closed window) are dropped and counted.
- Tasks: 18 M9-17 to M9-20.

## 8. Open questions

1. How should substitution handle decisions that depend on earlier ones (e.g., harvest orders that need the crop planted by the agent)? (Provisional: substitute at domain level, drop invalid calls, display the drop count, and avoid causal attribution.)
2. Which reference-run distribution provides the world-effect comparison? (Provisional: `survivalist` across the same scenario family; define sample size and selection rule before using it.)
3. Should failure codes feed the headline score? (Provisional: no; only the three flags in 20 §3 do.)

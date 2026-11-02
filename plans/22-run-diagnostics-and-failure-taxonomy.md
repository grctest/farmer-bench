# 22 — Run Diagnostics, Attribution and Failure Taxonomy

Purpose: define the replayable records retained for a run and a small set of optional, factual post-run summaries. The initial benchmark does not require causal attribution, composite skill ratings, or a complex autopsy system. Diagnostics never change the farm net-worth score.

## 1. Outputs per run

| Artefact | Content | Consumer |
|---|---|---|
| Run bundle | Agent messages, tool calls/results, world events, checkpoints and score breakdown | Verification and replay |
| Optional timeline | Ordered decisions, dated events and financial changes directly present in the run log | Transcript review |

All exported records include the engine build hash, rules hash and season identifier. A timeline is a convenience, not a condition of leaderboard publication. Diagnostic warning thresholds for calibration runs are the bands in [24 §12.2](24-canonical-spec.md) and [14 §2B](14-lifecycle-roadmap.md); they do not affect the score.

## 2. NAV attribution waterfall

Counterfactual attribution is not part of the initial benchmark. Weather, markets, and agent decisions interact, so a replay-based "luck versus skill" split risks presenting assumptions as causal findings.

If future research adds counterfactual analysis, it must be clearly separated from leaderboard scoring, document its assumptions, and avoid causal language unless the method supports it. A single official season run has no cross-seed "luck" estimate.

## 3. Failure taxonomy

The detailed taxonomy below is a future analysis catalog, not an initial leaderboard feature. Do not publish a judgment as fact unless its detection is deterministic and supported by logged evidence. Do not assign estimated NAV impact or call a decision "avoidable" or "optimal" without a validated method.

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

Severity classes and impact estimates are deferred. The initial report may list objective facts such as a missed deadline, rejected tool call, or bankruptcy event, with links to the corresponding log records.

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

These transcript-derived metrics are deferred. The initial benchmark exposes the underlying transcript and score breakdown rather than a composite decision-quality score.

## 5. Reporting

- **Per run:** outcome, net-worth calculation, profit, and links to the replay bundle.
- **Unranked failures:** visible failure reason and last valid state; no fabricated score.
- **Season:** common seed commitment, model settings and hashes, as specified in 23.

## 6. Rules for diagnostics

1. Diagnostics never expose future draws or hidden seed material to the agent.
2. Any optional summary must be reproducible from the run bundle and link factual statements to recorded events.
3. Diagnostics never modify the score or convert a failure into a scored run.
4. Preserve old reports when a future diagnostic definition changes.

## 7. Implementation notes

- Initial implementation needs only the canonical run bundle and score breakdown. Add a timeline only if it can be generated directly from existing events at low cost.

## 8. Open questions

1. Which optional objective event summaries would make replay easier without implying causal attribution?
2. Should richer human-facing diagnostics be added after the initial leaderboard is working?

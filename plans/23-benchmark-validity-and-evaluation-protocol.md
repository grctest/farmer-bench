# 23 — Benchmark Validity & Evaluation Protocol

Purpose: define how FarmBench results are produced, verified, compared and retired so that a score can be trusted. Docs 11 and 20 define the metric and the exploit defences; this doc defines the statistics, run integrity, submission rules and the tests the benchmark itself must pass before its ranking is published.

---

## 1. Construct Definition

**Claim the benchmark supports:** "Under identical information and tool constraints, this model made farm-management decisions that produced higher net asset value over the stated evaluation horizon and scenario sample." Risk and completion outcomes are reported alongside NAV; NAV is not risk-adjusted unless a separately specified formula is added.

**Claims it does not support** (must not appear in published copy):
- That the model can farm in the real world.
- Rankings on regions, crops or years outside the catalog.
- Any inference from a single seed.
- Any inference about the model's general intelligence.

**Skills measured** (each tied to register challenge tags in 19): calendar and lead-time planning (CAL), capacity budgeting (CAP), market timing and counterparty handling (TRD, DEL), working from incomplete information (INF), document and compliance handling (DOC), recovery after setbacks (REC), risk management (RSK), long-horizon consistency (SYS), and reliable tool use (REL).

**Construct threats and mitigations**

| Threat | Mitigation |
|---|---|
| Score reflects tool-syntax skill, not farming | Report interface and tool-use failures separately, but retain them as model outcomes; inability to use the published interface is part of the challenge |
| Score reflects context-window limits | The backend does not impose a context budget or truncate information. Agents manage their own context; inability to process the supplied context is recorded as an explicit agent failure |
| Score reflects seed luck | Paired seeds, bootstrap intervals, waterfall luck component (22 §2) |
| Score reflects exploitation of simulator artefacts | 20 exploit suite; plausibility flags; errata and re-score process (§6 below) |
| Score reflects a single dominant strategy | Dominance analysis gate (11 §8) |

Whether source code or evaluation seeds are public is an open policy decision, not a validity control. The protocol must publish the chosen policy and avoid claiming that secrecy alone prevents overfitting or external computation.

---

## 2. Statistical Design

### 2a. Seeds and runs

| Item | Rule |
|---|---|
| Evaluation seeds per evaluation | Determined by the pre-registered power/precision analysis in 2b; shared seeds across models support paired comparisons |
| Seed policy | Whether seeds/configurations are public, private, or mixed remains undecided. The result report states the actual policy and does not rely on secrecy for validity |
| Run count per model per season | One run per eval seed. A failed harness run is re-run on the same seed with a new run id; the failed attempt is archived (11 §5 invalid-run rule) |
| Agent failure | Context overflow, failure to manage memory, exhaustion of model-side limits, or inability to finish is an explicit `agent_failure`. Preserve the transcript, last valid state, terminal NAV, and failure reason; report completion and failure rates separately from completed-run ranking |
| Harness failure | A documented provider outage or harness defect is an invalid attempt, not an agent failure; archive it and rerun the same seed |
| Re-submission | Identify each result by provider, model snapshot/alias, sampling settings, and harness/build identity. Log all attempts; reruns for a better score do not replace earlier attempts |
| Seed release | Decide and document whether seed/configuration artifacts are released with the run evidence; preserve the exact artifacts needed to reproduce any published claim |

### 2b. Power analysis (pre-release task)

Before reporting comparative rankings, run `survivalist` and a diverse reference-policy set over enough seeds to estimate:
- the between-seed NAV standard deviation by policy;
- the paired-difference standard deviation between two policies on the same seed (this is what the paired design actually uses);
- the seed count needed to detect a pre-declared practically meaningful paired NAV difference at 80% power and 95% confidence, and/or to attain a pre-declared confidence-interval width.

Publish the assumptions, target effect/precision, resulting sample size, and minimum detectable difference. A small pilot (including five seeds) may be used for development, but is not sufficient by itself to claim stable comparative rankings. If the study is underpowered, report estimates and uncertainty without presenting a definitive rank.

### 2c. Ranking method

- Headline: median NAV across the eval seeds (11 §5).
- Pairwise: for every relevant model pair, report the paired NAV difference and a pre-registered uncertainty interval using a method appropriate to the seed count and outcome distribution. Bootstrap intervals are not treated as reliable when the seed sample is too small.
- Rank display: models in a statistical tie share a bracket. No decimal-precision rank claims.
- Secondary: win rate across seeds (fraction of seeds where model A has higher NAV than B). Reported next to the interval.
- Bankrupt runs count with their liquidation NAV, which may be negative. They are never dropped.
- No metric is chosen after seeing results. The metric, formula, and tie rule are recorded with the evaluation configuration before runs begin.

### 2d. Variance decomposition

Report between-seed variation, between-model variation, and model×seed interaction with uncertainty, using a method that handles negative NAV without an arbitrary floor. If sample size cannot estimate these components credibly, mark the analysis as inconclusive rather than substituting an ad hoc transform. Large interaction motivates scenario-specific reporting and review (§5).

### 2e. Model nondeterminism

LLM decoding is not reproducible even at temperature 0. The benchmark therefore does not require replay of model outputs; it requires replay of **recorded** model outputs against the engine (the run bundle). Sampling parameters (temperature, top-p, max tokens, reasoning setting, provider, model snapshot id, date) are part of the bundle and the leaderboard row. A model evaluated at two different settings is two entries.

---

## 3. Run Integrity and Attestation

A leaderboard entry must be verifiable without trusting the operator's word.

### 3a. Run bundle

The bundle (17 and 18 M9-04) contains: config and seed ids, engine build/git hash, catalog and rules hashes, the system prompt hash, every agent message and tool call with the engine's response, the RNG stream positions, per-phase state hashes, and the final scoring output.

### 3b. Hash chain

Each phase record contains the hash of the previous phase record plus the hash of the state after that phase. The bundle's final hash is published with the leaderboard row. Anyone with the engine version can replay the recorded tool calls and must reproduce the same final state hash and NAV bit-for-bit. A mismatch invalidates the entry.

### 3c. Replay verification as a CI gate

`verify_bundle(bundle)` is a first-class command (18 M9-04). The operator verifies every bundle before publication. A random 20% of published bundles are re-verified by a separate machine and OS image each season, to catch platform-dependent numerics (17 numerics policy).

### 3d. Operator-run versus third-party submission

| Mode | Rule |
|---|---|
| Operator-run (leaderboard) | The operator's harness calls the provider API directly. No model-side tooling beyond the published tools. Only this mode is ranked |
| Third-party submission | Allowed as an unranked "community" entry. The submitter supplies a bundle; the operator verifies it by replay. Because the operator cannot verify what the submitter's agent did outside the tool interface (for example a human editing messages), community entries are labelled unverified and shown separately |
| Human play | Separate board (11 §7). Uses the same engine with `play` mode |

### 3e. Harness constraints (identical for all)

- Same system prompt, tool schemas and catalogs.
- No benchmark-imposed token/context cap, prompt truncation, or run-cost cap. If the agent/provider cannot continue because of its own context, output, or usage limits, record an explicit `agent_failure` rather than auto-ending a phase or treating the partial run as completed.
- Provider outages, harness faults, and operator-imposed interruption are recorded separately from agent failures and may invalidate an attempt only when supported by harness evidence.
- No retrieval of external websites, no code-execution tool, no memory tool except the engine's own (03 knowledge base). A separate "tools-augmented" variant can exist as its own board.
- The session and memory contract is identical across evaluated agents. Any provider-side state or caching policy must be disclosed and recorded; the harness does not silently alter or truncate the supplied context.

### 3f. Provider drift

Provider models can change silently. Each run records the model snapshot id where the provider exposes one, and the response headers' model identifier. If a provider only exposes an alias, the entry is labelled `alias-unpinned` and re-measured when the alias changes. Results older than 6 months for an unpinned alias are shown greyed out.

---

## 4. Source, Seed and Overfitting Policy

The source-publication and seed-release policies are not yet decided. This benchmark does not assume that open-source code or public seeds can be made cheat-proof by README admonitions, canaries, or secrecy alone. The operator must define the permitted agent environment and disclose any restrictions before evaluation.

If generalisation beyond a known configuration is a research goal, evaluate on multiple named regions/scenarios and report the transfer result directly. Do not silently substitute a private mirror configuration or treat a canary response as proof of leakage. Training disclosure may be reported as contextual metadata, not as evidence that a result is valid or invalid.

---

## 5. Validation of the Benchmark Itself

A season is publishable only if these checks pass. Each has an owner task in 18 M13.

| # | Check | Pass criterion |
|---|---|---|
| V1 | **Discriminative power** | A diverse reference-policy set produces meaningfully different outcomes, with uncertainty reported; do not require arbitrary tiers if intervals overlap |
| V2 | **Ranking reliability** | Estimate split-sample ranking reliability only when the pre-registered seed-count/power requirement supports it. Otherwise report "not estimable" and do not claim stable ranks |
| V3 | **Seed sensitivity** | Report leave-one-seed-out score and rank changes with uncertainty. Pre-register what degree of instability makes a ranking inconclusive; do not use top-three membership as a universal threshold |
| V4 | **Reference range** | Report outcomes for inaction, survival, and oracle-informed reference policies. These are comparison points, not a theoretical ceiling or guaranteed attainable optimum |
| V5 | **Expert review** | Use a pre-written rubric and independent domain reviewers to identify implausible decisions or scoring artefacts; report reviewer agreement and disagreements. Do not treat a small panel's raw rank correlation as a standalone validity proof |
| V6 | **Completion and interface outcomes** | Report agent-failure, interface-error, and successful-completion rates by model. These outcomes remain part of the benchmark; they are not filtered away to make the NAV sample look better |
| V7 | **Exploit resistance** | The exploit-bot suite passes (20 §4) and every plausibility flag in a reported run is reviewed |
| V8 | **Dominance** | Dominance analysis passes (11 §8) |
| V9 | **Scenario sensitivity** | Report model×scenario/seed interaction with uncertainty; if estimates are underpowered, state that rather than declaring the benchmark invalid on an unstable variance ranking |
| V10 | **Calibration** | The simulator hits the calibration bands in 19 §4 (yields, prices, input costs, insurance) |
| V11 | **Reference proximity** | Report how submissions compare with the reference-policy range and whether differences are distinguishable. Do not impose an arbitrary 85% saturation cutoff or alter difficulty in response to a leaderboard result |

These checks qualify the strength of the published claims. A failed or unestimable check is reported explicitly; it is not silently waived or replaced with a post-hoc threshold.

---

## 6. Errata, Re-scoring and Change Tracking

**Bug classes**

| Class | Definition | Response |
|---|---|---|
| E1 – score-affecting engine bug | A defect that changes NAV or legal actions | Correct the defect, record the changed rules/build/config hashes, and determine whether replay or a true re-run is required. Preserve and annotate prior results; publish the diff |
| E2 – exploit discovered | A strategy gains NAV through a simulator artefact | Add to 20, patch in the engine, re-run. If the exploit was used by a ranked entry, the entry is marked `invalidated-by-exploit` and re-run; no retroactive accusation of intent |
| E3 – reporting bug | Leaderboard calculation error | Recompute from bundles; no re-runs needed |
| E4 – documentation error | Doc differs from engine | The engine behaviour is canonical only if it is the pre-registered intent; otherwise it is an E1 |

**Re-score by replay:** because bundles record the agent's calls and not just outcomes, an E3 bug and some E1 bugs can be re-scored by replaying the recorded calls against a patched engine. Only when the patched rules change what the agent would see (new errors, different states) is a true re-run needed. Replay divergence (call becomes invalid) is flagged and counted.

**Version policy**

- Content hashes identify the exact rules, catalogs, scoring formula, tie rule, engine build, and harness used; no numbered benchmark release scheme is required at the planning stage.
- Every result shows those hashes, the model/provider identity and settings, evaluation horizon, seed/scenario identity as permitted by the stated seed policy, and bundle hash.
- Preserve published results and attach corrections with an errata record; never silently overwrite prior evidence.

---

## 7. Dispute and Audit Process

1. Any entry's bundle is downloadable after the season. Third parties can run `verify_bundle`.
2. A dispute states the day, the call and the expected versus actual engine behaviour. The operator replays and answers within a published period.
3. If the dispute shows an E1 or E2, section 6 applies. If it shows a model-side fault (e.g. provider outage inside a run), the run is invalid under 11 §5 only if the outage is documented in the harness log.
4. Operator conflict-of-interest: if the operator develops or trains a model that appears on the board, the entry is labelled and its bundle is verified by a third party before publication.
5. The operator may not alter a run result by hand. Any intervention is by re-run only, with both runs archived.

---

## 8. Human and Expert Reference Points

- **Human reference:** at least 3 experienced farmers or farm-management students play the same eval seeds on `play` mode, with a time-box per phase and the same observations. Their NAV distribution is reported as a reference band, not as a baseline to beat. Humans have an advantage (real-world knowledge) and a disadvantage (time and typing); the comparison is labelled informative only.
- **Expert audit sample:** each season, an agronomist reviews 5 randomly chosen runs for plausibility of the simulated outcomes (yield response, price behaviour, livestock performance). Findings go to errata.
- **Extension-agent review of catalogs:** each catalog (crops, programmes, insurance, machinery) is reviewed by a domain person before the first season. Reviewer, date and scope are listed in the source register (18 M2-20).

---

## 9. Reporting Checklist for Every Published Season

- Methodology page with the claim in §1 and the limitations in 11 §9.
- Table of validity checks V1–V11 with pass/fail and values.
- Minimum detectable difference (2b).
- Per-seed NAV for every model, paired intervals, tie brackets.
- Interface-failure rate and flags per model.
- Cost: tokens, API dollars, wall-clock per run (reported, never ranked).
- Sampling settings, snapshot ids, `alias-unpinned` labels.
- Errata log and superseded entries.
- Training disclosure and the contamination test results.
- Link to bundle hashes and the verification command.

---

## 10. Open Questions

| # | Question | Default until resolved |
|---|---|---|
| Q1 | What evaluation horizon should be used, and should more than one crop year be the default? | One crop year is the starting assumption; the engine and rules must support longer runs |
| Q2 | What seed count meets the chosen power/precision target? | Determine using 2b; five-seed results are exploratory only |
| Q3 | What source-code, seed, and scenario publication policy is appropriate? | Undecided; disclose the selected policy and do not claim secrecy alone ensures validity |
| Q4 | How should bimodal NAV outcomes (e.g. survival/bankruptcy) be summarized? | Report per-seed outcomes, median NAV, and completion/survival rate; select any additional statistic before evaluation |
| Q5 | What expert-review rubric and reviewer-agreement measure are feasible? | Define and pilot before using expert review as a validity gate |
| Q6 | What are the third-party replay hardware requirements? | Define based on the numeric determinism policy and verify with cross-platform fixtures |

---

*Related: [11-scoring.md](11-scoring.md), [20-adversarial-play-and-hardening.md](20-adversarial-play-and-hardening.md), [21-scenario-library.md](21-scenario-library.md), [22-run-diagnostics-and-failure-taxonomy.md](22-run-diagnostics-and-failure-taxonomy.md).*

# 23 — Benchmark Validity & Evaluation Protocol

Purpose: define how FarmBench results are produced, verified, compared and retired so that a score can be trusted. Docs 11 and 20 define the metric and exploit defences; this doc defines the season run, integrity, submission rules and deterministic gates required before publication.

---

## 1. Construct Definition

**Claim the initial leaderboard supports:** "Under the published rules and identical tool interface, this model produced this farm net worth on the common secret-seed season." This is a direct result for that deterministic season, not an estimate of average performance over all possible seeds.

**Claims it does not support** (must not appear in published copy):
- That the model can farm in the real world.
- Rankings on regions, crops or years outside the catalog.
- Any claim that one season predicts performance on other seeds, future seasons, or multi-year campaigns.
- Any inference about the model's general intelligence.

**Skills measured** (each tied to register challenge tags in 19): calendar and lead-time planning (CAL), capacity budgeting (CAP), market timing and counterparty handling (TRD, DEL), working from incomplete information (INF), document and compliance handling (DOC), recovery after setbacks (REC), risk management (RSK), long-horizon consistency (SYS), and reliable tool use (REL).

**Construct threats and mitigations**

| Threat | Mitigation |
|---|---|
| Score reflects tool-syntax skill, not farming | Report interface and tool-use failures separately, but retain them as model outcomes; inability to use the published interface is part of the challenge |
| Score reflects context-window limits | The runner discovers and records each model/runtime's context window where available, sends the same structured context contract without truncation, and records an explicit failure if the model/runtime cannot accept it |
| Score reflects season-specific luck | All models receive the same seed in a season; disclose that the ranking is specific to that season. Use new seeds in later seasons, but do not pool them into the current leaderboard score |
| Score reflects exploitation of simulator artefacts | 20 exploit suite; plausibility flags; errata and re-score process (§6 below) |
| Score reflects a single dominant strategy | Dominance analysis gate (11 §8) |

The simulator and scoring code are open source. Official season seeds are operator-held and shared across models. Seed secrecy is a practical anti-memorization measure, not proof against overfitting or external computation; the tool-only evaluation boundary is also required.

---

## 2. Season Run and Ranking Rules

### 2a. Common season seed set

| Item | Rule |
|---|---|
| Official run | 365-day evaluation horizon on the same season seed set, start state, rules, and prompt. Each model gets **N runs** (one per seed in the season seed set; default N=5, odd, frozen after the pilot and declared before any official run). No restarts, no resumes |
| Run count and aggregation | The leaderboard row is the **median run by terminal NAV** across the model's N runs, with min/max shown. Failed runs count at their stop-point score (below), not as omissions |
| Bankruptcy | Valid completed outcome; stop at bankruptcy and rank by forced-liquidation NAV (24 §5.2). Show the bankruptcy flag alongside the score |
| Tie rule | Rank by terminal NAV descending; identical terminal NAV values share the same rank. No secondary tie-breakers |
| Hard failure (`provider_failure`: explicit provider/API or context-window rejection; `interrupted`: operator stops a hung/looping inference; `agent_failure`: other fatal model/protocol failure) | The run **ends where it stopped**. It is not restarted or resumed from a checkpoint. It is scored at the stop point with forced-liquidation NAV, flagged with its failure status, and enters the median like any other run. Transcript and last committed state are retained |
| No-action response | Empty/text-only response without a valid tool call or `end_phase` is logged. If rounds remain, the phase closes with no further agent actions and the world ticks. If the round budget is exhausted, the phase simply closes; no extra inference request is made |
| `harness_error` | Operator's engine/CLI bug, not model behaviour. Not scored; fix and rerun that seed so N is preserved |
| Season seed set | Select before any model runs; the same N seeds for every model. Never reroll because a model went bankrupt or failed |
| Model identification | Record provider, model snapshot/alias, endpoint, sampling settings, reasoning mode, date and harness/build identity |

FoodTruck Bench reports provider/model testing through OpenRouter and uses tool calls for agent interaction; its published methodology does not specify a request timeout/retry policy. FarmBench likewise does not impose a fixed inference deadline or automatically retry. A valid `end_phase` is the explicit wait/pass signal; no-action responses close the phase when rounds remain. If inference hangs or loops, the operator may stop the run; post-run analysis marks an incomplete in-flight request as a failed attempt from its last committed state. No failed run is restarted or resumed.

**Fairness note.** A user-interrupted inference does not by itself reveal whether the model, provider, or network caused the stall. Record the provider response/error (if any), elapsed time, request ID, and local/remote runtime evidence, but do not claim a root cause that the runner cannot observe. Failure flags are visible, and the scoring impact should be reviewed after the pilot (14 Q25).

### 2b. Ranking

- Rank each model by the **median-NAV run** of its N runs (terminal NAV defined in 11 §1); failed runs enter at their stop-point forced-liquidation NAV.
- Report opening net worth, terminal net worth, profit (terminal minus opening), min/max across runs, the number of failed/bankrupt runs, and a clear profitable/not-profitable indicator.
- Show failure status on every affected run and in the model's row; failures are never silently omitted, and a stop-point score is not a "completed" score.
- Label results with their season and seed-set commitment. A new season gets a new leaderboard result set. N runs give a median, not a proof of general performance; report the spread.

### 2c. Model nondeterminism

LLM decoding is not reproducible even at temperature 0. The benchmark therefore does not re-execute model outputs or recorded tool calls. Each run archive preserves the actual prompts, responses, tool calls/results and state snapshots for inspection and statistical analysis. Sampling parameters (temperature, top-p, output settings, reasoning setting, provider, model snapshot id, date) are part of the archive and leaderboard row. A model evaluated at two different settings is two entries.

### 2d. Tiered evaluation (cost-aware)

Official ranking uses full 365-day runs (2a), N per model. Because N full-year runs per model is expensive, evaluation is tiered, and every tier is declared before it is run:

| Tier | Horizon | Use | Ranked |
|---|---|---|---|
| Calibration | Short slices from the scenario library (21): 30–90 days, chosen to include a planting, a harvest or a livestock event | Harness/prompt/cap tuning, balance checks, comparing context designs, multi-seed variance estimates, cheap-model screening | No |
| Pilot | Full year, 2–3 models, 1–2 seeds | Measure rounds per phase, tokens per layer, cache hit rate and cost (03 §6.4); set the provisional caps (14 Q2) | No |
| Official | Full 365 days, season seed set, N runs per model (median) | Leaderboard | Yes |

The pilot also fixes N (default 5; reduce to 3 if cost demands, always odd). Calibration results are never presented as leaderboard scores.

Inference telemetry is mandatory in every tier but is never ranked: report provider-billed tokens/cost where available, and local-runtime/hardware/latency plus token counts when exposed or derivable. Mark estimates and unavailable fields rather than implying identical billing metrics across hosted and local runs.

---

## 3. Run Integrity and Attestation

A leaderboard entry must be verifiable without trusting the operator's word.

### 3a. Run bundle

Each run is written to a new provider/model/run-specific directory. Its archive contains the config and seed commitment, engine build/git hash, catalog and rules hashes, system prompt, complete memory state snapshots, provider request/response records, tool calls/results, phase state snapshots, usage/latency metadata, and final scoring output. Public artifacts omit the seed and provider credentials. The chronological archive is the evidence for statistical analysis; it is not replayed through inference or the engine.

### 3b. Archive integrity

The archive manifest contains per-file checksums and the season-seed commitment. Verification checks archive integrity and required provenance/records; it does not re-execute the engine. CPU-specific numeric differences are outside the benchmark's reproducibility promise. Public demo runs are analyzed from their saved records in the same way.

### 3c. Run-record verification as a CI gate

`verify_bundle(bundle)` is a first-class command (18 M9-04). The operator verifies every archive's checksums and required records before publication. CI tests verify that reports are derived from saved evidence and that interrupted runs retain the last committed state; cross-machine re-execution is not required.

### 3d. Operator-run versus third-party submission

| Mode | Rule |
|---|---|
| Operator-run (leaderboard) | The operator's local FarmBench CLI calls the selected provider API (OpenRouter or local Ollama) and dispatches only the published tools. Only this mode is ranked |
| Third-party submission | Allowed as an unranked "community" entry. The submitter supplies an archive; the operator can verify file integrity but cannot prove that the submitted events came from an unmodified evaluator or were not edited. Community entries are labelled unverified and shown separately |
| Human play | Separate board (11 §7). Uses the same engine with `play` mode |

### 3e. Harness constraints (identical for all)

- Same system prompt, tool schemas and catalogs.
- No benchmark-imposed token, run-cost, or wall-clock run cap. The selected model/runtime's context window is the input limit: discover and record it where available, send a fresh conversation each day with the complete structured memory state, and never silently truncate. A known context overflow or provider rejection is recorded explicitly; the operator may interrupt a hung inference.
- No fixed inference deadline or automatic inference retry. A valid `end_phase` is the explicit wait/pass signal; no-action responses close the phase when rounds remain. If the operator stops a hung inference, post-run analysis records the incomplete attempt as a failure from the last committed state. No failed run is restarted or resumed; only `harness_error` is excluded and replaced.
- The evaluated agent can access only the published simulation tools and its provider interface; do not expose shell, arbitrary code execution, filesystem access to the runner/repository, or unrestricted network tools. The operator owns provider credentials. Any optional external-tool setting is a separate, explicitly labelled evaluation mode.
- The session and memory contract is identical across evaluated agents: the same memory-state schema, section limits and tools (03 §6.5). Any provider-side state or caching policy must be disclosed and recorded; the harness does not silently alter or truncate the supplied context.

### 3f. Provider drift

Provider models can change silently. Each run records the model snapshot id where the provider exposes one, and the response headers' model identifier. If a provider only exposes an alias, the entry is labelled `alias-unpinned` and re-measured when the alias changes. Results older than 6 months for an unpinned alias are shown greyed out.

---

## 4. Source, Seed and Overfitting Policy

The simulation source, rules, tools, catalogs, and demo seeds are public. For each official leaderboard season, the operator commits a seed set before model evaluation and uses the same set for every model. Seeds and provider credentials remain in operator-controlled storage; the model receives only registered tool schemas/results through the local evaluator. Publish seed commitments, retain private seed material and run archives for audit, and disclose the limits of this boundary. Do not use a hidden code mirror, canary, or undisclosed ruleset.

The season seed reduces direct scenario memorization but does not prevent models from learning the open rules, using prior seasons, or exploiting a simulator bug. Record training exposure as context; fix confirmed exploits consistently and handle them under §6.

---

## 5. Validation of the Benchmark Itself

A season is publishable only if these fairness, archive-integrity and calibration checks pass. A failed gate blocks publication until fixed. Each outcome is classified as completed, bankrupt, provider failure, interrupted, agent failure, or operator `harness_error`. Each check has an owner task in 18.

| # | Check | Pass criterion |
|---|---|---|
| V1 | **Deterministic fairness** | Every model receives the same committed season seed set, corresponding start states, prompt, rules, tools, and evaluation settings |
| V2 | **Run completion handling** | Bankruptcy is a valid scored result; provider/model failures and operator-interrupted runs are scored at their stop point; only verified `harness_error` attempts are excluded and replaced on the same seed |
| V3 | **Archive integrity and reporting** | Every run archive passes checksum/required-record verification; published per-run scores and model summaries match the saved records |
| V4 | **Rule and scoring correctness** | Golden fixtures cover opening/terminal net worth, assets, liabilities, crops crossing Day 365, and bankruptcy |
| V5 | **Farm feasibility (engineering check)** | A documented reference policy can operate a viable farm on suitable conditions; this validates that the rules permit success, not a leaderboard baseline or a demand that every season seed be survivable |
| V6 | **Exploit resistance** | The exploit-bot suite passes (20 §4); confirmed score-breaking exploits block publication until resolved |
| V7 | **Dominance** | Internal multi-seed strategy sweeps find no obvious risk-free strategy that makes farm management irrelevant (11 §8) |
| V8 | **Simulation calibration** | The simulator meets the calibration bands in 19 §4 across internal calibration runs; this is not the leaderboard sample |
| V9 | **Tool-boundary security** | Agent credentials cannot access operator routes, files, shell, or seed material; only the declared tool interface is reachable |

Publish the pass/fail results and evidence for each gate. These checks validate the season setup; they do not introduce statistical rankings or soften a model's actual failure.

---

## 6. Errata, Re-scoring and Change Tracking

**Bug classes**

| Class | Definition | Response |
|---|---|---|
| E1 – score-affecting engine bug | A defect that changes NAV or legal actions | Correct the defect, record the changed rules/build/config hashes, preserve and annotate prior results, and run a new evaluation under the corrected engine; publish the diff |
| E2 – exploit discovered | A strategy gains NAV through a simulator artefact | Add to 20, patch in the engine, re-run. If the exploit was used by a ranked entry, the entry is marked `invalidated-by-exploit` and re-run; no retroactive accusation of intent |
| E3 – reporting bug | Leaderboard calculation error | Recompute from saved score components and run records when they contain the required data; no inference re-runs needed |
| E4 – documentation error | Doc differs from engine | The engine behaviour is canonical only if it is the pre-registered intent; otherwise it is an E1 |

**Re-score from archive:** an E3 reporting bug can be corrected from saved score components and run records when those records contain all required data. An E1 engine bug cannot be corrected from an archive alone; preserve and mark affected results, then run a new evaluation under the corrected engine. Historical records remain immutable, and version changes are visible.

**Version policy**

- Content hashes identify the exact rules, catalogs, scoring formula, shared-rank rule, engine build, and harness used; no numbered benchmark release scheme is required at the planning stage.
- Every result shows those hashes, the model/provider identity and settings, evaluation horizon, seed/scenario identity as permitted by the stated seed policy, and bundle hash.
- Preserve published results and attach corrections with an errata record; never silently overwrite prior evidence.

---

## 7. Dispute and Audit Process

1. The public run archive and score breakdown are downloadable after the season. Anyone can verify its published checksums, commitment, transcript and score breakdown; private seed access is limited to authorized operators.
2. A dispute states the day, the call and the expected versus recorded behaviour. The operator reviews the archive and answers within a published period; the archive is not re-executed.
3. If the dispute shows an E1 or E2, section 6 applies. If it shows a provider or harness fault, the run is invalid under 11 §5 only if the fault is documented in the harness log.
4. Operator conflict-of-interest: if the operator develops or trains a model that appears on the board, the entry is labelled and its bundle is verified by a third party before publication.
5. The operator may not alter a run result by hand. Any intervention is by re-run only, with both runs archived.

---

## 8. Human and Expert Reference Points

Human play and an AI-versus-human dashboard are desirable follow-up work, not a prerequisite for the initial AI leaderboard. The public engine should support human play with the same rules and separate presentation; human results are not mixed into the AI ranking.

Domain review of crop, programme, insurance, and machinery catalogs is a pre-publication quality check. Record reviewer, date, and scope in the source register (18 M2-20).

---

## 9. Reporting Checklist for Every Published Season

- Methodology page with the claim in §1 and the limitations in 11 §9.
- Table of validity checks V1–V9 with pass/fail and evidence.
- The season's farm net worth, profit, profitable/not-profitable result, and outcome status for each model; failed and interrupted runs show their stop-point score and failure flag.
- Visible list of models that stalled, crashed, exceeded their context, or otherwise failed to complete; include observed failure evidence and do not label a failed run as a normal completion.
- Season seed commitment, seed-handling statement, and rules/configuration hashes; do not publish the secret seed in the public run bundle.
- Cost: tokens, API dollars, wall-clock per run (reported, never ranked).
- Sampling settings, snapshot ids, `alias-unpinned` labels.
- Errata log and superseded entries.
- Training disclosure and any confirmed exploit/errata notes.
- Link to model-specific run archives, their checksums, and the verification command.

---

## 10. Open Questions

| # | Question | Default until resolved |
|---|---|---|
| Q1 | How are private seed commitments and authorized archive access managed? | Operator retains the seed and complete run archives; public artifacts expose a commitment, not the seed |
| Q2 | How should the human-play dashboard be presented alongside AI results? | Later work; keep human and AI boards separate |

---

*Related: [11-scoring.md](11-scoring.md), [20-adversarial-play-and-hardening.md](20-adversarial-play-and-hardening.md), [21-scenario-library.md](21-scenario-library.md), [22-run-diagnostics-and-failure-taxonomy.md](22-run-diagnostics-and-failure-taxonomy.md).*

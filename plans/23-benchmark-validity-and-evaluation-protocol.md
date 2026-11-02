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
| Score reflects context-window limits | The backend does not impose a context budget or truncate information. Agents manage their own context; inability to process the supplied context is recorded as an explicit agent failure |
| Score reflects season-specific luck | All models receive the same seed in a season; disclose that the ranking is specific to that season. Use new seeds in later seasons, but do not pool them into the current leaderboard score |
| Score reflects exploitation of simulator artefacts | 20 exploit suite; plausibility flags; errata and re-score process (§6 below) |
| Score reflects a single dominant strategy | Dominance analysis gate (11 §8) |

The simulator and scoring code are open source. Official season seeds are operator-held and shared across models. Seed secrecy is a practical anti-memorization measure, not proof against overfitting or external computation; the tool-only evaluation boundary is also required.

---

## 2. Season Run and Ranking Rules

### 2a. One common season seed

| Item | Rule |
|---|---|
| Official run | One 365-day run per model on the same season seed, start state, rules, and prompt. No seed averaging or best-of-N selection. Repeated-run medians (FoodTruck's practice) are an evaluation-protocol option, deferred |
| Bankruptcy | Valid completed outcome; stop at bankruptcy and rank by forced-liquidation NAV (24 §5.2). Show the bankruptcy flag alongside the score |
| Tie rule | Rank by terminal NAV descending; break ties by (1) completed before bankrupt, (2) higher cash, (3) lower debt, (4) deterministic model-name hash. Publish the rule with the results |
| Agent stall/crash/context failure | Record as `agent_failure`, retain transcript and last valid state, and show visibly as not completed/not ranked. Do not auto-advance the farm or invent a numeric score |
| Provider/API/rate-limit/infrastructure fault | Invalid attempt, not a model result. Archive evidence and restart the full run on the same seed after the fault is resolved |
| Season seed | Select before any model runs; use one new seed for each leaderboard season. Never reroll because a model went bankrupt or stalled |
| Model identification | Record provider, model snapshot/alias, endpoint, sampling settings, reasoning mode, date and harness/build identity |

FoodTruck Bench's published methodology treats reaching the horizon or bankruptcy as a valid run, restarts documented API/rate-limit/infrastructure failures, and does not list a model that enters an infinite decision loop. Its pages do not specify a numeric stall timeout; FarmBench uses a fixed ten-minute deadline for each model response. This is a uniform operational stall rule, not a token or context cap.

### 2b. Ranking

- Rank completed and bankrupt runs by the single terminal farm net-worth value defined in 11 §1.
- Report opening net worth, terminal net worth, profit (terminal minus opening), and a clear profitable/not-profitable indicator.
- Show agent failures in a separate visible outcome list; they are failures, not zero-dollar scores and not silently omitted.
- There is no mean, median, confidence interval, paired-seed test, or cross-season aggregate in the initial leaderboard.
- Label results with their season and seed commitment. A new season gets a new leaderboard result set; do not imply that changing the seed creates a statistically valid average.

### 2c. Model nondeterminism

LLM decoding is not reproducible even at temperature 0. The benchmark therefore does not require replay of model outputs; it requires replay of **recorded** model outputs against the engine (the run bundle). Sampling parameters (temperature, top-p, max tokens, reasoning setting, provider, model snapshot id, date) are part of the bundle and the leaderboard row. A model evaluated at two different settings is two entries.

---

## 3. Run Integrity and Attestation

A leaderboard entry must be verifiable without trusting the operator's word.

### 3a. Run bundle

The private operator bundle contains: config and seed, engine build/git hash, catalog and rules hashes, the system prompt hash, every agent message and tool call with the engine's response, RNG stream positions, per-phase state hashes, and final scoring output. The public bundle omits the seed and sensitive provider credentials while retaining a seed commitment and enough metadata to identify the season.

### 3b. Hash chain

Each phase record contains the hash of the previous phase record plus the hash of the state after that phase. The bundle's final hash and season-seed commitment are published with the leaderboard row. An authorized verifier with the private seed and engine can replay the recorded tool calls and must reproduce the same final state hash and farm net worth bit-for-bit. Public demo runs remain independently replayable.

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
- No benchmark-imposed token/context cap, prompt truncation, or run-cost cap. A fixed per-response stall deadline is an operational safeguard, not a thinking-token cap; if the model fails to return a usable response by that deadline, record an explicit `agent_failure` and do not auto-end the phase.
- Provider outages, harness faults, and operator-imposed interruption are recorded separately from agent failures and may invalidate an attempt only when supported by harness evidence.
- The evaluated agent can access only the published simulation tools and its provider interface; do not expose shell, arbitrary code execution, filesystem access to the runner/repository, or unrestricted network tools. The operator owns provider credentials. Any optional external-tool setting is a separate, explicitly labelled evaluation mode.
- The session and memory contract is identical across evaluated agents. Any provider-side state or caching policy must be disclosed and recorded; the harness does not silently alter or truncate the supplied context.

### 3f. Provider drift

Provider models can change silently. Each run records the model snapshot id where the provider exposes one, and the response headers' model identifier. If a provider only exposes an alias, the entry is labelled `alias-unpinned` and re-measured when the alias changes. Results older than 6 months for an unpinned alias are shown greyed out.

---

## 4. Source, Seed and Overfitting Policy

The simulation source, rules, tools, catalogs, and demo seeds are public. For each official leaderboard season, the operator selects one secret seed before model evaluation and uses it for every model. The seed and provider credentials remain in operator-controlled storage; agent traffic is restricted to the simulation tool interface. Publish a seed commitment, retain the private replay bundle, and disclose the limits of this boundary. Do not use a hidden code mirror, canary, or undisclosed ruleset.

The season seed reduces direct scenario memorization but does not prevent models from learning the open rules, using prior seasons, or exploiting a simulator bug. Record training exposure as context; fix confirmed exploits consistently and handle them under §6.

---

## 5. Validation of the Benchmark Itself

A season is publishable only if these deterministic and calibration checks pass. A failed gate blocks publication until fixed. Each model outcome is classified as completed, bankrupt, or agent failure. Each check has an owner task in 18.

| # | Check | Pass criterion |
|---|---|---|
| V1 | **Deterministic fairness** | Every model receives the same season seed, start state, prompt, rules, tools, and evaluation settings |
| V2 | **Run completion handling** | Bankruptcy is a valid scored result; agent stalls/crashes are recorded as failures; infrastructure faults are separated and retried on the same seed |
| V3 | **Replay integrity** | Authorized replay reproduces every published score and state hash |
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

1. The public bundle and score breakdown are downloadable after the season. An authorized verifier with the private seed can run `verify_bundle`; public verification is limited to the published commitment, hashes, transcript and score breakdown until the seed is released.
2. A dispute states the day, the call and the expected versus actual engine behaviour. The operator replays and answers within a published period.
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
- The season's farm net worth, profit, profitable/not-profitable result, and bankrupt/completed status for each model.
- Visible list of models that stalled, crashed, exceeded their context, or otherwise failed to complete; include failure reason, not a fabricated score.
- Season seed commitment, seed-handling statement, and rules/configuration hashes; do not publish the secret seed in the public run bundle.
- Cost: tokens, API dollars, wall-clock per run (reported, never ranked).
- Sampling settings, snapshot ids, `alias-unpinned` labels.
- Errata log and superseded entries.
- Training disclosure and any confirmed exploit/errata notes.
- Link to bundle hashes and the verification command.

---

## 10. Open Questions

| # | Question | Default until resolved |
|---|---|---|
| Q1 | How are private seed commitments and authorized replay access managed? | Operator retains the seed and replay bundle; public artifacts expose a commitment, not the seed |
| Q2 | How should the human-play dashboard be presented alongside AI results? | Later work; keep human and AI boards separate |

---

*Related: [11-scoring.md](11-scoring.md), [20-adversarial-play-and-hardening.md](20-adversarial-play-and-hardening.md), [21-scenario-library.md](21-scenario-library.md), [22-run-diagnostics-and-failure-taxonomy.md](22-run-diagnostics-and-failure-taxonomy.md).*

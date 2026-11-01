# 23 — Benchmark Validity & Evaluation Protocol

Purpose: define how FarmBench results are produced, verified, compared and retired so that a score can be trusted. Docs 11 and 20 define the metric and the exploit defences; this doc defines the statistics, run integrity, submission rules and the tests the benchmark itself must pass before its ranking is published.

---

## 1. Construct Definition

**Claim the benchmark supports:** "Under identical information and tool constraints, this model made farm-management decisions that produced higher risk-adjusted net asset value over one simulated year, across the evaluation seeds."

**Claims it does not support** (must not appear in published copy):
- That the model can farm in the real world.
- Rankings on regions, crops or years outside the catalog.
- Any inference from a single seed.
- Any inference about the model's general intelligence.

**Skills measured** (each tied to register challenge tags in 19): calendar and lead-time planning (CAL), capacity budgeting (CAP), market timing and counterparty handling (TRD, DEL), working from incomplete information (INF), document and compliance handling (DOC), recovery after setbacks (REC), risk management (RSK), long-horizon consistency (SYS), and reliable tool use (REL).

**Construct threats and mitigations**

| Threat | Mitigation |
|---|---|
| Score reflects tool-syntax skill, not farming | Failure taxonomy separates interface failures (F-INF, F-SYS) from decision failures (22 §3). A model with interface failure rate above 5% of calls is flagged, not ranked as a "farming" result |
| Score reflects prompt-length tolerance | Fresh context per day, bounded briefing size (17 context policy). Briefing token count is reported per run |
| Score reflects seed luck | Paired seeds, bootstrap intervals, waterfall luck component (22 §2) |
| Score reflects catalog memorisation | Private mirror config and rotating configs (11 §7); training-disclosure flag |
| Score reflects exploitation of simulator artefacts | 20 exploit suite; plausibility flags; errata and re-score process (§6 below) |
| Score reflects a single dominant strategy | Dominance analysis gate (11 §8) |

---

## 2. Statistical Design

### 2a. Seeds and runs

| Item | Rule |
|---|---|
| Evaluation seeds per season | 5 shared by every model (11 §5). **Provisional:** raise to 10 if the power analysis in 2b says 5 cannot separate the top models |
| Seed split | Each season has a public **dev** pool (unlimited use, any config), a private **eval** set (never published until the season is retired), and a private **audit** set (used only to re-test suspected anomalies) |
| Run count per model per season | One run per eval seed. A failed harness run is re-run on the same seed with a new run id; the failed attempt is archived (11 §5 invalid-run rule) |
| Re-submission | A model may be re-evaluated only under a new `model_version` or new `harness_version`. Re-running the same model repeatedly until a better median appears is prohibited: every attempt on the eval set is logged, and the first complete five-seed batch is the one published unless a harness fault is proven |
| Season retirement | After a season ends, its eval seeds are published so anyone can replay and verify. New seeds are drawn for the next season |

### 2b. Power analysis (pre-release task)

Before the first season, run `survivalist` and at least three reference policies at 200 seeds each to estimate:
- the between-seed NAV standard deviation by policy;
- the paired-difference standard deviation between two policies on the same seed (this is what the paired design actually uses);
- the smallest paired NAV difference that 5 seeds can detect at 80% power and 95% confidence.

Publish the minimum detectable difference. Ranks closer than this are shown as a tie group on the leaderboard. If the minimum detectable difference exceeds 10% of median NAV between top-tier models, increase seeds.

### 2c. Ranking method

- Headline: median NAV across the eval seeds (11 §5).
- Pairwise: for every adjacent pair, report the paired bootstrap 95% interval of the NAV difference (10,000 resamples over seeds). A pair whose interval contains 0 is a tie.
- Rank display: models in a statistical tie share a bracket. No decimal-precision rank claims.
- Secondary: win rate across seeds (fraction of seeds where model A has higher NAV than B). Reported next to the interval.
- Bankrupt runs count with their liquidation NAV, which may be negative. They are never dropped.
- No metric is chosen after seeing results. The metric, formula and tie rule are hashed into `config_id` before the season.

### 2d. Variance decomposition

Every season, report: between-seed variance, between-model variance, and model×seed interaction (ANOVA on log-scaled NAV after a floor for negative values, or rank-based equivalent). A benchmark where interaction dominates is measuring seed idiosyncrasy more than model skill; that triggers a review (§5).

### 2e. Model nondeterminism

LLM decoding is not reproducible even at temperature 0. The benchmark therefore does not require replay of model outputs; it requires replay of **recorded** model outputs against the engine (the run bundle). Sampling parameters (temperature, top-p, max tokens, reasoning setting, provider, model snapshot id, date) are part of the bundle and the leaderboard row. A model evaluated at two different settings is two entries.

---

## 3. Run Integrity and Attestation

A leaderboard entry must be verifiable without trusting the operator's word.

### 3a. Run bundle

The bundle (17 and 18 M9-04) contains: config and seed ids, engine version and git hash, catalog hashes, the system prompt hash, every agent message and tool call with the engine's response, the RNG stream positions, per-phase state hashes, and the final scoring output.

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
- A per-day wall-clock and token budget, published. Exceeding it ends the phase with the engine's default (`end_phase` with queued work preserved), not a score penalty.
- A per-run API cost cap, published. If a model reaches it the run ends as `budget_exhausted`, a valid run scored at current NAV with a flag. This keeps expensive reasoning modes comparable and avoids unbounded spend.
- No retrieval of external websites, no code-execution tool, no memory tool except the engine's own (03 knowledge base). A separate "tools-augmented" variant can exist as its own board.
- No access to provider-side conversation memory across days. Providers' caching features are allowed only if they do not carry information the standard context would not contain (harness-checked by comparing the prompt actually sent against the recorded bundle).

### 3f. Provider drift

Provider models can change silently. Each run records the model snapshot id where the provider exposes one, and the response headers' model identifier. If a provider only exposes an alias, the entry is labelled `alias-unpinned` and re-measured when the alias changes. Results older than 6 months for an unpinned alias are shown greyed out.

---

## 4. Contamination and Overfitting Controls

| Control | Detail |
|---|---|
| Public mechanics, private seeds | Mechanics, catalogs and formulas are public. Weather, market, event and counterparty draws come only from private seeds (11 §7) |
| Private mirror config | Same mechanics; changed region climate normals, cost levels, crop mix weights and event weights. Reported as "generalisation" (21 §6) |
| Rotation | Seasons rotate among a small set of published configs; the active one is not announced in advance (11 §7) |
| Canary string | Every doc and the system prompt contains a unique canary GUID so leakage into training data can be detected by prompting for it |
| Prompt-leak test | Release gate: ask the model, in a separate non-run session, to complete the canary and to recite season seed details. Success is reported in the entry |
| Training disclosure | Declared by the submitter; unknown is shown as unknown (11 §7) |
| Memorised-script detection | The plausibility monitor flags runs whose action sequence on early days (before any information is observed) matches a high-probability template across different seeds, particularly when opening actions are optimal for the published config but wrong for the private mirror (20 §3) |
| Tool-argument canaries | Some catalog ids exist only in the private mirror. A model that references a catalog id absent from its own world shows a hallucination or leakage signature |

---

## 5. Validation of the Benchmark Itself

A season is publishable only if these checks pass. Each has an owner task in 18 M13.

| # | Check | Pass criterion |
|---|---|---|
| V1 | **Discriminative power** | The reference policy set spans at least 3 statistically distinct NAV tiers |
| V2 | **Split-half reliability** | Split the eval seeds in two (all C(5,2)/C(10,5) splits where small enough). Spearman correlation of model rankings between halves has median ≥ 0.7 |
| V3 | **Seed-sensitivity** | No single seed changes the top-3 membership when dropped |
| V4 | **Ceiling and floor** | The best known policy (including `oracle_partial` as an upper reference) is not within 10% of a theoretical ceiling for the median seed. The `null` baseline is not within 10% of the floor |
| V5 | **Convergent validity** | A small expert panel (agronomists or extension agents, at least 3) reviews 10 anonymised model runs and 10 reference runs and ranks the quality of decisions. Rank correlation with NAV rank ≥ 0.6. If experts rank a low-NAV run above a high-NAV run, the bundle is reviewed for scoring artefacts |
| V6 | **Construct sanity** | Interface-failure share of lost NAV (22 §2) is under 15% for the top-half models |
| V7 | **Exploit resistance** | The exploit-bot suite passes (20 §4) and no unreviewed plausibility flag exists in any ranked run |
| V8 | **Dominance** | Dominance analysis passes (11 §8) |
| V9 | **Variance share** | Model×seed interaction is not the largest variance component (2d) |
| V10 | **Calibration** | The simulator hits the calibration bands in 19 §4 (yields, prices, input costs, insurance) |
| V11 | **Saturation** | The top model reaches less than 85% of the best-known reference policy's NAV; otherwise the benchmark is nearly saturated and needs a harder config |

Saturation response: add Hard Mode items (16), not additional rules to the standard board. Old boards stay frozen.

---

## 6. Errata, Re-scoring and Versioning

**Bug classes**

| Class | Definition | Response |
|---|---|---|
| E1 – score-affecting engine bug | A defect that changes NAV or legal actions | Fix in a new engine version, bump `config_id`, re-run affected models on the new version. Publish the diff. Old results are kept, marked superseded |
| E2 – exploit discovered | A strategy gains NAV through a simulator artefact | Add to 20, patch in the engine, re-run. If the exploit was used by a ranked entry, the entry is marked `invalidated-by-exploit` and re-run; no retroactive accusation of intent |
| E3 – reporting bug | Leaderboard calculation error | Recompute from bundles; no re-runs needed |
| E4 – documentation error | Doc differs from engine | The engine behaviour is canonical only if it is the pre-registered intent; otherwise it is an E1 |

**Re-score by replay:** because bundles record the agent's calls and not just outcomes, an E3 bug and some E1 bugs can be re-scored by replaying the recorded calls against a patched engine. Only when the patched rules change what the agent would see (new errors, different states) is a true re-run needed. Replay divergence (call becomes invalid) is flagged and counted.

**Version policy**

- `benchmark_version` is semantic: major = rules or scoring change (new board), minor = catalog or scenario additions that do not change existing config, patch = bug fixes that leave scores unchanged.
- `config_id` hashes the rules, catalogs, scoring formula and tie rule.
- Every leaderboard row shows `benchmark_version`, `config_id`, `engine_git_hash`, `harness_version`, `model_snapshot`, `season`, `bundle_hash`.
- A published board is never edited in place; corrections are new versions with an errata log.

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
| Q1 | Is 5 seeds enough? | Provisional; decide after 2b |
| Q2 | Weight of the expert convergent-validity check if the panel is unavailable | Skip V5 for the first season and label the season "v1-unvalidated-by-experts" |
| Q3 | Should cost-capped runs be ranked with a flag or separately? | With a flag |
| Q4 | Which statistic to use if NAV is strongly bimodal (survive/bankrupt)? | Median NAV with survival rate beside it; consider a rank-based statistic if V9 fails |
| Q5 | How long to hold the eval seeds secret? | One season, then publish |
| Q6 | Third-party replay hardware tolerance | Integer or fixed-point numerics (17) so replays are bit-identical on any x86-64 or ARM64 |

---

*Related: [11-scoring.md](11-scoring.md), [20-adversarial-play-and-hardening.md](20-adversarial-play-and-hardening.md), [21-scenario-library.md](21-scenario-library.md), [22-run-diagnostics-and-failure-taxonomy.md](22-run-diagnostics-and-failure-taxonomy.md).*

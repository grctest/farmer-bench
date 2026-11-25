# Step 1 — Claim inventory

Every behavioral and readiness claim extracted from `README.md` and the focus `lat.md/` docs. Status is assigned in [step 2](step-2-evidence-check.md). Source of truth is the current tree, not prior audits. Files are referenced by repo-root-relative path and line.

## README.md claims

| ID | Line | Claim (condensed) | Kind |
|---|---|---|---|
| R-01 | 3 | Repo contains deterministic primitives, validated catalogs, state model, phase systems, work orders, dispatcher, SQLite storage, provider adapters | Inventory |
| R-02 | 3 | Published 365-day reference shows scripted driver profitable on seeds 2–3, unprofitable on seed 1 | Readiness |
| R-03 | 3 | Exact seed 1–3 profits are −478,835 / +945,707 / +1,469,650 cents | Numeric |
| R-04 | 3 | Published `profitable` flags checked against recomputed profit; false claims fail closed | Gate |
| R-05 | 3 | `bun run reference:check` re-verifies NAVs, lot counts, flags and hashes on every `check` | Gate |
| R-06 | 3,5 | Partial benchmark; scripted driver is a regression driver, not general agent eval / playability proof | Readiness |
| R-07 | 5 | `farmbench run` defaults to no-op run through dispatcher for one 365-day year | Behavior |
| R-08 | 5 | `--driver scripted_farm_year` runs deterministic crop-and-layer script through public tools and reports score | Behavior |
| R-09 | 5 | Scripted driver is partial lifecycle, not canonical `survivalist` / completed benchmark / AI eval | Readiness |
| R-10 | 5 | Reproducible 365-day result published; `reference:year` regenerates it | Artifact |
| R-11 | 5 | `smoke` only checks CLI and phase-clock plumbing | Behavior |
| R-12 | 5 | `run --driver ai` delegates a one-attempt model season to `season` | Behavior |
| R-13 | 5 | Deterministic drivers stay provider-free | Behavior |
| R-14 | 7 | Initial catalog-backed seasonal crop lifecycle via public planting/harvest tools; quality/yield factors partial and uncalibrated; no-op run does not exercise it | Behavior |
| R-15 | 13 | `standard` default ruleset; `realism_v1` opt-in with `--cellM` / `--livestock-detail` | Behavior |
| R-16 | 13 | `standard` runs bit-identical with/without realism code; never mix rulesets on one leaderboard | Invariant |
| R-17 | 19 | Bun 1.3.14 pinned requirement | Config |
| R-18 | 25-30 | Settings validate data dir, seed mode, log level, provider config, run concurrency | Behavior |
| R-19 | 30 | Structured logging redacts configured provider credentials | Behavior |
| R-20 | 32 | Persistence provides managed run dirs and exclusive writer locks | Behavior |
| R-21 | 32 | Current no-op `run` does not create a scored run archive | Behavior |
| R-22 | 44 | `bun run check` runs the full gate chain listed in `package.json#scripts.check` | Gate |
| R-23 | 44 | Advertised commands do not invoke model providers | Behavior |
| R-24 | 44 | `catalog check` validates cross-references and prints content hash | Behavior |
| R-25 | 44 | `noop_loop` / `scripted_farm_year` deterministic, not AI evaluations | Readiness |
| R-26 | 44 | `season` runs committed model seasons; `run --driver ai` delegates a single attempt | Behavior |
| R-27 | 44 | Provider adapters not yet integrated into a complete N×M evaluation workflow | Readiness |
| R-28 | 44 | Do not run live model evaluations without operator authorization | Policy |
| R-29 | 50 | Golden changes require `Golden-Update: true` trailer and Unreleased `CHANGELOG.md` comparability bullet | Process |
| R-30 | 50 | The golden update gate checks both requirements on pull requests | Gate |
| R-31 | 52 | Links to CONTRIBUTING / ADR template / CHANGELOG exist | Inventory |

## lat.md claims (focus docs)

| ID | File:line | Claim (condensed) | Kind |
|---|---|---|---|
| L-01 | `lat.md/lat.md:3-5` | Graph describes implemented state; source backlinks anchor behavior | Meta |
| L-02 | `lat.md/cli-and-operations.md:9-11` | `runCli` routes catalog, smoke, run, season, play, models, human-baseline, replay, report, timeline, archive, export/import, verify | Behavior |
| L-03 | `lat.md/cli-and-operations.md:11` | `run --driver ai` delegates one-attempt season; deterministic drivers provider-free | Behavior |
| L-04 | `lat.md/cli-and-operations.md:15-17` | Settings validated once; logs redact credentials | Behavior |
| L-05 | `lat.md/cli-and-operations.md:21-23` | Replay/reporting read persisted evidence, not recomputed outcomes | Behavior |
| L-06 | `lat.md/cli-and-operations.md:27-29` | Human play uses same registered tools/dispatcher as model runs | Behavior |
| L-07 | `lat.md/cli-and-operations.md:37-41` | `verify-run` checks domain invariants in addition to hashes/manifests | Gate |
| L-08 | `lat.md/cli-commands.md:5,9-11` | Run-scoped commands open exactly one run store; catalog/smoke/models store-free | Behavior |
| L-09 | `lat.md/cli-commands.md:15-17` | Leaderboard and report both filter through rankability/validity gates | Gate |
| L-10 | `lat.md/cli-commands.md:27-29` | `withSingleRun` enforces exactly one run per command | Behavior |
| L-11 | `lat.md/validity.md:3,9` | Nine gates V1–V9; `GATE_NAMES` authoritative; V5 enforces one-crop-year horizon | Gate |
| L-12 | `lat.md/validity.md:11` | `ValidityGateId` names V1–V9; `evaluateValidityGates` evaluates them | Gate |
| L-13 | `lat.md/validity.md:13-43` | Nightly harness, calibration bands, exploit bots, metamorphic coverage, independent verifiers are live | Gate |
| L-14 | `lat.md/validity-evidence.md:5` | Evidence feeds V1–V9 | Gate |
| L-15 | `lat.md/validity-evidence.md:11` | Baseline profit figures −478,835 / +945,707 / +1,469,650 | Numeric |
| L-16 | `lat.md/validity-evidence.md:11` | Floor is 1 cent and enforced bidirectionally | Gate |
| L-17 | `lat.md/validity-evidence.md:15-47` | Capability/disclosure, archive drift, errata/retention, methodology, engine exploits, evidence assembly live | Gate |
| L-18 | `lat.md/scoring.md:23` | V1–V9 publication gates check horizon/fairness/outcomes/basis before leaderboard counts | Gate |
| L-19 | `lat.md/remediation-state.md:9` | V10 blocks one-run leaderboards; verifiers mandatory | Gate |
| L-20 | `lat.md/remediation-state.md:33` | Seeds 2–3 profitable, seed 1 unprofitable after corrected cost model | Readiness |
| L-21 | `lat.md/code-quality-improvements.md:27` | All 15 individual gates green; full suite has one pre-existing exploit-probe fixture failure | Readiness |
| L-22 | `lat.md/testing-readiness.md:5-17` | Fifteen provider-free audits; specific unguarded guards and stress findings | Readiness |
| L-23 | `lat.md/agent-readiness.md:77` | Reference profits +945,707 / +1,469,650 / −478,835; flags verified bidirectionally | Numeric |
| L-24 | `lat.md/navigation.md:3-41` | Task-to-module guide points at live docs/symbols | Meta |

## Totals

- README claims: 31
- lat.md claims: 24
- Total: 55 (numeric/readiness claims are the most drift-prone; see [step 2](step-2-evidence-check.md)).

# FarmBench report card

> Location: `/workspace/farmer-bench/hmm/` inside the repository, as requested.

Grades judge the *source* (`src/`) against the benchmark's own stated goals: deterministic, comparable, sealed, evidence-driven, realistic. Only code under `src/` is in scope (the repository-level `tests/` tree is not graded; `lat.md` is used as documentation). They are deliberately harsh (the question is "what would A+ require"), and each grade cites the evidence behind it. Finding ids refer to [01-critique.md](./01-critique.md).

Scale: A+ flawless · A excellent · A- excellent with nits · B+ good · B good with gaps · B- gaps dominate · C+ adequate · C shaky · C- barely adequate · D failing · F broken.

## Core simulation

| Aspect | Grade | Rationale |
|---|---|---|
| Determinism architecture (seed-addressed RNG, streams, stateless draws) | **A** | `core/rng.ts` is clean, documented, bounded; streams are isolated by design. |
| Determinism in practice (no nondeterministic leaks into hashed paths) | **B-** | Grid accounting is 3/4 of a day (B1), shard close is not bit-identical (B10), off-by-one weather day (B2). |
| Tick ordering & system-set comparability | **A-** | One canonical order, exact-set assertion, duplicate/out-of-order rejection (`engine/tick.ts`). Reserved slots are doc-only names, slightly muddying the "16 systems" claim. |
| State immutability & identity caching | **A-** | Spread-not-mutate discipline, identity-keyed caches, opt-in verification. One overwrite path violates it (B4). |
| Canonical hashing | **B+** | Strong strictness (accessors, symbols, non-finite, -0) but array holes/accessors are mishandled (F5). |
| Invariant hub coverage | **B** | ~70 checks and one entry point, but live seams bypass it (E4) and the hub header's own rule is violated. |
| Validation cadence / performance trade-off | **B** | Night-close default is sensible; many stronger checks are opt-in only (G5). |
| Ledger & double-entry integrity | **A-** | Unbalanced postings rejected, cash always a projection, monotonic POST ids. Some settlement seams bypass loss postings (B5, B19). |
| NAV single-authority & dual basis | **A-** | One fold, both bases always carried, bankruptcy authoritative. Terminal settlement double-subtracts property tax (C11). |
| Terminal settlement / insolvency | **B-** | Priority order and discharge are documented and implemented, but the accrued-liability double count (C11) and arbitrary loan default (C6) are real. |
| Spatial grid realism | **B-** | Serious engineering (dirty chunks, shards, deltas, LOD), undermined by quarter-phase accounting (B1), stale fallow accumulators (B11), unaligned shards (B10) and a ~2 s night tick (G8). |
| Crop/soil agronomy | **B** | Deep calibrated model; specific settlement bugs (B2, B3, B12). Many provisional magnitudes. |
| Livestock model | **B-** | Very rich, but the mortality authority is doubled (B4), predation loses value (B5), per-head tables never compact (B14), HPAI hold is 4× short (B8). |
| Apiary enterprise | **C+** | Wrong bloom calendar (B6), duplicate notices (B7), quarter-day rates (B15), unposted winter loss (B19), divergent split authority (G3). |
| Weather & climate | **B+** | Calibrated Ames anchor, Markov/Gamma generator, microclimate tails. One-based ordinal inversion in drydown (B2). (A hail-geometry claim was withdrawn after re-derivation.) |
| Markets & contracts | **B** | Strong anti-mint posture (engine quotes, clamped bands, once-keys). Contract delivery swallows faults (C8), buyback bypasses cash check (C9). |
| Finance night order & idempotency | **A-** | Explicit hash-order pipeline, once-keyed postings, no-op absent seams. Tax year scoping (C2) and covenant inputs (C4) are the weak spots. |
| Tax | **C+** | Calibrated tables and state-derived elections are good, but basis is double-recorded (C1), prepayments read the wrong account (C3), income is not year-scoped (C2). |
| Credit & covenants | **C+** | Well-specified products and once-keys, but covenant debt omits term loans (C4), breach detection is unreachable at rollover (C5), default attribution is arbitrary (C6). |
| Insurance & government programs | **B-** | State-derived premiums/eligibility and deadlines; a planted-acres year bug (C14) and unverified operator data (G7). |

## Agent & tooling layer

| Aspect | Grade | Rationale |
|---|---|---|
| Tool registry structure & discovery | **A-** | Ordered domain entries, frozen name index, phase/domain availability, provider-visible filtering. |
| Caller-authority discipline in tools | **C+** | Strong on primary paths, but several secondary paths still trust callers: honey storage (D2), activation labels (D3), zone acreage (D4), HPAI evidence id (H2), contractor spray gates (H6), milk screen / water lab (H7). |
| Schema ↔ handler ↔ dispatch agreement | **C** | `dry_run` advertised but rejected (D5), stale price-arg allowlist (D8), split population contracts (D11), permissive fallback rollout still default. |
| Result-code taxonomy integrity | **C-** | ~29 emitted codes unregistered → classified as harness errors (D1); duplicate literals in the inventory (D9). This is a scoring-integrity issue, not cosmetics. |
| Error model & harness-vs-agent separation | **B+** | Clear taxonomy and throw-kind conventions; undermined where D1 reclassifies domain refusals. |
| Dispatcher guards, limits, idempotency | **A-** | Fixed guard order, byte limits, canonical failure keys, 3-strike locks, content+callId idempotency, batch cap. |
| Batch semantics | **B-** | Independent application is documented in code and reasonable, but `lat.md` still claims transactional rollback, and a whole-batch rejection leaves dangling native tool_calls (D14). |
| Prompt assembly & truncation | **B-** | Severity-aware truncation and critical deadline retention are good; the notice cap silently slices the newest 25 (G6) and feedback contradicts the doc. |
| Observation layer | **B** | 15.5k lines across three files (G1); rich and basis-labelled, but size is a maintainability risk and stale quality can leak (B11). |
| Provider adapters & session loop | **B** | Clean normalization, timeouts, redaction, retries. Conversation trimming corrupts round boundaries on repeat folds (D13) and batch rejection can leave unmatched tool calls (D14). |
| Agent memory | **A-** | Well bounded, patch-validated, archived with overflow accounting, persisted. |

## Benchmark, evidence & publication

| Aspect | Grade | Rationale |
|---|---|---|
| Season orchestration | **B-** | Concurrency caps, preflight, journal + resume are solid; resume validates only the span (A7) and trusts manifests (A8). |
| Manifest sealing | **C+** | Content-hashed core is a good idea, but the seal includes a machine-local path (A4) and written seals are not verified at read (A5). |
| Result-record sealing | **C** | The "seal" doesn't bind run id, season id or score (A1) - it can be transplanted, contrary to the docs. |
| Rankability & leaderboards | **B-** | One shared predicate, small-sample disclosure, duplicate/mixed-season rejection - but the board writer rejects its own output (A3) and mixes provenance identities (A-level report). |
| Publication gate (V1-V13) | **D** | V1 can never pass on the production path (A2); strict profile is opt-in; several evidence sections are advisory-only (A10). The gate is rigorous in design but not currently satisfiable. |
| Provenance & seed disclosure | **B+** | Private-field stripping, seed scans, portable provenance digest, commitment crosswalks. Operator evidence is self-attested (A6) and disclosure checks can deadlock the writer (A3). |
| Calibration & source provenance | **C+** | Honest (all nulls disclosed) but thin: no URL-backed verification, three open blockers, a manual required-constant list (F3). |
| Exploit/metamorphic/counterfactual harness | **B+** | Extensive bot set, zero-profit margin, engine-level probes. Persona-lane evidence is synthetic and presented as multi-seed (F2). |
| Performance evidence | **C** | Budgets exist, but an empty profile passes (F1) and the headline grid tick is ~40× over budget (G8). |

## Persistence & operations

| Aspect | Grade | Rationale |
|---|---|---|
| Run store schema & migrations | **B-** | Versioned, forward-only, WAL, watermarks. Inconsistent trust across migrations (E5) and a NULL-hash acceptance (E2). |
| Snapshot/row hash verification on read | **A-** | Recomputed digests, per-row hashes, invariant hub on reads - except the NULL legacy hole (E2). |
| Archive/bundle integrity & safety | **B-** | Root hash over sorted entries, path checks, symlink rejection, atomic import. Gzip-bomb exposure (E1) and export TOCTOU (E6). |
| Run directory locking | **B** | Exclusive lock with reclaim heuristics; check-then-unlink race (E3) and lock release after failed close (E7). |
| CLI surface & single-run guard | **A-** | Thin router, closed flag tables, read-only opens that never create DBs, exit-code separation. |
| Operator dashboard server | **B** | Well-bounded protocol, path containment, redaction, SSE replay, job rings - but run listing is dead (H1), and lifecycle accounting has holes (H24, H25). 24.5k lines. |
| Web client | **B** | Huge but disciplined: honest formatting, no reconstructed values, one API layer - but session-scoped state bleeds across sessions (H14), confirm paths bypass dialog validation (H15), and token exchange is not retry-safe (H16). 159k lines. |

## Engineering quality

| Aspect | Grade | Rationale |
|---|---|---|
| Documentation (lat.md) | **B+** | A- for depth and honesty, C+ for accuracy (G6) and navigability - averaged. |
| Module layering & architecture gate | **A-** | Layer table is canonical, fingerprinted and enforced; grandfathered edges are explicit. |
| Dead code & vestigial surfaces | **C+** | Ratcheted, not shrinking: unused exports, discarded calls, dead gates (G4). |
| Code size & file organisation | **C+** | 74 files over the size gate; three observation files at 15.5k lines (G1). |
| Type strictness | **A-** | Strict tsconfig extras, no non-null assertions in open-bag access, `unknown` narrowing. |
| Determinism of ordering in reports | **B** | `compareCodeUnits` is the rule, but `localeCompare` still appears in evidence code (F7) and dispatcher telemetry. |
| Secret handling & redaction | **A-** | Provider key redaction in logs, errors, prompts, artifacts; private-key stripping. |
| Test suite | **out of scope** | `tests/` is outside `src/`; in-`src` test suites are covered by the server and web-client rows. (For reference: ~9,369 tests across 1,354 groups, some of which assert guarantees the source violates - see D1.) |
| Performance | **C** | Budgets nominal; grid tick 40× over; heavy O(state) hashing on hot paths (envelope per call, NAV folds). |
| Maintainability | **B-** | Excellent local documentation and naming, but scale, duplication and opt-in correctness checks raise long-run cost. |

## Weighted overall

Weights: simulation 30 %, agent/tooling 20 %, benchmark/evidence 20 %, persistence/ops 15 %, engineering quality 15 %.

Approximate grade points (A+ = 4.3, A = 4.0, A- = 3.7, B+ = 3.3, B = 3.0, B- = 2.7, C+ = 2.3, C = 2.0, C- = 1.7, D = 1.0, F = 0):

- Simulation average ≈ **B** (3.1)
- Agent/tooling average ≈ **B-** (2.8)
- Benchmark/evidence average ≈ **C+** (2.4)
- Persistence/ops average ≈ **B** (3.1)
- Engineering quality average ≈ **B** (3.0)

**Overall: B (≈ 2.90 / 4.3), with the benchmark/evidence pillar at C+ and the publication gate at D.**

The weak pillar is not the simulator - it is the trust chain around it: sealing, publication and result-code integrity. That is also the cheapest pillar to fix, which is why the remediation plan can credibly target A/A+ overall.

# Stage 3 — Skill, certification and training

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_workforce action=certify` `src/farmbench/tools/registry/workforce.ts:149-170`; schema keys (`...certification, cert`) in `src/farmbench/tools/input-schema-fallbacks.json` | Exposed and provider-callable | source-verified |
| Registration / availability predicate | `workforceToolEntries` order 98.1, domain `labor`, phase `M/A/E` `workforce.ts:30-39` | Ungated; no hidden prerequisite | source-verified |
| Handler | `workforce.ts:149-170` → `attemptCertification` | Handler discards `result.data` on failure (SH-08) | source-verified |
| Engine mutation | `CERT_EXAM_IDS` `src/farmbench/engine/workforce.ts:642-647` (both `sprayer_applicator` and `wps_handler` present); `CERT_EXAM_COST_CENTS=6000` `:47`; `CERT_EXAM_BASE_PASS_PROB=0.7` `:48`; `MAX_CERT_ATTEMPTS=12` `:49`; `CERT_RETRY_COOLDOWN_DAYS=7` `:50`; `attemptCertification` `:529-639`; skill gain `TRAINING_SKILL_GAIN=0.1` `:44` applied at `:614` | Cost, base probability, cap and +0.1 skill implemented; **7-day cooldown only reported, never enforced** (SH-03) | source-verified |
| Scheduler / Night caller | `SPECIALTY_FOR_OPERATION` (private const) `src/farmbench/engine/scheduler/index.ts:209-228` maps `spray → spray_hand` `:212`; `SPRAY_REQUIRED_CERTIFICATION` `:158`; `WPS_REQUIRED_CERTIFICATION` `:164`; `operatorQualifiedForOperation` `:239-307` (both certs `:286-292`); activation gate `src/farmbench/tools/registry-work-order-activation.ts:216-252` (`sprayer_applicator` explicit `:218`, `wps_handler` via `evaluateWorkSafety` `src/farmbench/engine/safety.ts:101-114`) | Both certs block an uncertified hired hand; owner is exempt (`scheduler/index.ts:246-256`, `activation.ts:194`) | source-verified |
| Persisted state + invariants | `certAttempts` on `workerSeams` `workforce.ts:544-546,579-583`; ledger fee `:553-577`; `assertStateInvariants` `src/farmbench/engine/state/invariants-extra.ts:1130-1134` (non-negative attempts) | Failed attempts and cost persist; next-attempt day does not | source-verified |
| Observation / alert | `readiness.crew[].certifications` `src/farmbench/engine/observe.ts:732-752`; `manage_workforce certify` failure `data` `workforce.ts:600-606` is **dropped** by the tool handler `workforce.ts:165-169` | Agent sees earned certs but not exam cost/probability/attempt count/cooldown (SH-08) | source-verified |
| Ledger / NAV settlement | `postLedgerEntry(professional_fees / cash)` `workforce.ts:553-577` | One 6,000c debit per attempt, even on failure | source-verified |

## Full trace

- **Public tool/action + exact schema.** `manage_workforce(action='certify', workerId, certification)`. No schema for `attempts`/`nextAttemptDay` inputs because the engine derives them from state + clock.
- **Registration/availability.** One registry entry (`workforceToolEntries`), no placeholder/shadow.
- **Handler.** `workforce.ts:149-170` passes `state.clock` and the session seed into `attemptCertification`; on failure it returns only `{workerId, certification}`.
- **Engine mutation.** `attemptCertification` checks worker exists, cert id known, not already held, attempts < 12, cash ≥ 6,000c; posts the fee; increments `certAttempts`; rolls `bernoulli(0.7 × min(1, skill/0.6), seed, 'labour.cert', day, cert:worker, attempts)`; on pass adds the cert, +0.1 skill (cap 2.0) and a training record; on fail returns `CERT_EXAM_FAILED` with `nextAttemptDay = day + 7`.
- **Scheduler/Night caller.** `SPECIALTY_FOR_OPERATION`, `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION` and `operatorQualifiedForOperation` are live in dispatch and auto-dispatch; activation repeats both cert checks. `SPECIALTY_FOR_OPERATION` is module-private (not exported), but reachable via `operatorQualifiedForOperation`.
- **Persisted state/invariants.** Certificates on WorkerState, attempts on worker seam, fee on the ledger; invariants check non-negative attempts and seam bounds.
- **Observation/alert.** Certificates visible in `readiness`; exam diagnostics are lost at the tool boundary (SH-08). `hire_worker` grants the same certificates for free to any caller who names valid IDs (SH-02), which defeats the exam loop economically.
- **Ledger/NAV.** Exam fee posts once per attempt; no refund on failure. No NAV asset is credited for a certificate.

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Single tool entry with complete schema |
| Reachable | Pass | No hidden prerequisite; cash gate explicit |
| Executed | Pass | Paid seeded exam actually runs |
| Effective | Partial | Certs gate spray binding, but are also free at hire (SH-02); specialty not enforced (SH-04) |
| Observable | Partial | Earned certs visible; failure diagnostics dropped (SH-08) |
| Settled | Pass | Fee posted once; attempts persisted |
| Repeatable | Partial / not re-probed | Cap enforced; cooldown not enforced (SH-03); no run probe |

## Stage verdict

**Partially functional.** Both required certifications, cost, probability, cap and skill gain are implemented and consumed, but the 7-day cooldown is advisory-only, the failure diagnostics are dropped by the public tool, and free hire-time certificates bypass the whole exam path.

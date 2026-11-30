# Stage 3: Skill, certification and training — Spray hand

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Certifications & training | `src/farmbench/engine/workforce.ts:48-51,957-1111` 6000¢ exam, 0.7×skill/0.6, cap 12, 7-day cooldown, +0.1 skill; `CERT_EXAM_IDS` covers sprayer_applicator, wps_handler, cdl, equipment_training, livestock_safety, vet_assistant. | source-verified | pass |
| Both spray certs | `scheduler/index.ts:179,185` `SPRAY_REQUIRED_CERTIFICATION='sprayer_applicator'`, `WPS_REQUIRED_CERTIFICATION='wps_handler'`; `:373-377` both required at execution. | source-verified | pass |
| Cert-equivalence caveat | `scheduler/index.ts:334-341` both certs satisfy the `spray_hand` mapping without a seam specialty (`effectiveSpecialty`), so 'specialty required strictly' is not exact. | source-verified | caveat |
| Cost/cooldown persistence | `workforce.ts:972-1069` attempts, fee ledger entry, `nextAttemptDay` cooldown and +0.1 skill on pass; observed via `observe-views.ts:2351-2352`. | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

Both credentials are persisted and enforced; documentation should disclose cert-equivalence.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `DRIFT_MIN_WIND_MS`, `MPH_PER_MS`, `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.

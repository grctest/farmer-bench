# Verification — conservation-lease farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified): `TOOL_REGISTRY` (`tools/registry.ts:578`) → `providerVisibleTools` (`:736`) / `exportToolSchemas` (`:802`) → `availableToolsForState` (`:714`) → `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`tools/registry-types.ts:325`) → `invokeTool` (`runner/dispatcher.ts:835`). `buildObservation` is at `engine/observe.ts:2377`; `postLedgerEntry` at `engine/ledger.ts:141`; `scoreFarmRun` / `computeDetailedNav` at `engine/scoring.ts:968` / `:1484`; `assertStateInvariants` at `engine/state/invariants.ts:106`.

## Symbol-location audit (current owners)
| Symbol | Current location |
|---|---|
| `LAND_ENTERPRISES / publishedLandEnterpriseBands / enrollLandEnterprise / honourLandEnterpriseDuty / terminateLandEnterprise / advanceLandEnterpriseNight` | `src/farmbench/engine/land-enterprises.ts` |
| `sweepExpiredLandEnterprises / landEnterpriseAlerts / landEnterpriseStatusView / landEnterpriseNavBucket` | `src/farmbench/engine/land-enterprises.ts (bucket imported scoring.ts:31)` |
| `croppingAcresForLandEnterprise` | `src/farmbench/engine/land-enterprises.ts:28` |
| `FieldState` | `src/farmbench/engine/state/field-state.ts` |
| `createAgronomySystem` | `src/farmbench/engine/agronomy.ts` |
| `createEventSystem` | `src/farmbench/engine/events.ts` |
| `landEnterpriseToolEntries` | `src/farmbench/tools/registry/land-enterprises.ts:19` |
| `postLedgerEntry / scoreFarmRun / computeDetailedNav` | `src/farmbench/engine/ledger.ts:141 / scoring.ts:968 / :1484` |
| `assertLandEnterpriseState` | `src/farmbench/engine/state/invariants-extra.ts` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all findings + matrix rows | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-27 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized/run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

Exposed: all four tools in `landEnterpriseToolEntries:19`, operations/M-A-E phases. Reachable: owned eligible field (`enterpriseUse === undefined`, `:663`), positive acres, record cap. Executed: enrollment/duty/termination handlers mutate state; `advanceLandEnterpriseNight` called from `engine/events.ts`. Effective: annual cash posts immediately; duty/clawback via persisted state; NAV bucket excluded from total (F1); partial-acre easement does not stop planting (F2). Observable: status/alerts live. Settled: payment posts once but no receivable for unpaid clawback (F4); id reuse (F3). Repeatable: sweep/re-enrollment guarded; economics not re-probed.

## Probe limitations
Runtime behavior, one-seed profitability, and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Annual land enterprises only. Land purchase/sale, crop production on remaining acres, energy conversion and marketing are out of scope except where an enrollment decision changes them.

# Verification — conservation-lease farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Dispatcher and shared-infrastructure chain
Dispatcher chain (source-verified on 2026-11-29): `TOOL_REGISTRY` (`tools/registry.ts:579`) → `providerVisibleTools` (`:741`) / `exportToolSchemas` (`:807`) → `availableToolsForState` (`:715`) → `validateToolArgs` (`runner/tool-validation.ts:43`) / `normalizeToolArgKeys` (`tools/registry-types.ts:357`) → `invokeTool` (`runner/dispatcher.ts:901`). Shared infrastructure: `buildObservation` (`engine/observe.ts:2702`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` / `computeDetailedNav` (`engine/scoring.ts:968` / `:1484`), `assertStateInvariants` (`engine/state/invariants.ts:115`).

## Symbol-location audit (current owners)
| Symbol | Current location |
|---|---|
| `LAND_ENTERPRISES / publishedLandEnterpriseBands` | `src/farmbench/engine/land-enterprises.ts` |
| `enrollLandEnterprise` | `src/farmbench/engine/land-enterprises.ts (:160-234)` |
| `honourLandEnterpriseDuty / terminateLandEnterprise` | `src/farmbench/engine/land-enterprises.ts` |
| `advanceLandEnterpriseNight / sweepExpiredLandEnterprises` | `src/farmbench/engine/land-enterprises.ts (:425-501)` |
| `landEnterpriseAlerts / landEnterpriseStatusView / landEnterpriseNavBucket` | `src/farmbench/engine/land-enterprises.ts` |
| `FieldState / createAgronomySystem` | `src/farmbench/engine/state/field-state.ts, src/farmbench/engine/agronomy.ts` |
| `createEventSystem` | `src/farmbench/engine/events.ts` |
| `landEnterpriseToolEntries` | `src/farmbench/tools/registry/land-enterprises.ts` |
| `assembleNav / computeDetailedNav` | `src/farmbench/engine/scoring.ts (:654-738, :1484)` |
| `assertLandEnterpriseState` | `src/farmbench/engine/state/invariants-extra.ts` |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts (:115)` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all open findings + every matrix row | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-28 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized or run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

Exposed: four tools, operations domain, M/A/E phases, aliases and result codes present. Reachable: owned eligible field and cash gate. Executed: enrollment posts immediate annual cash; Night breach detection runs. Effective: `enterpriseUse` now set for partial acres (resolved F2); NAV bucket is breakdown-only (F1). Observable: status/alerts and duty previews present. Settled: clawback capped by cash with no receivable (F4); id reuse hazard (F3). Repeatable: expiry/re-enrollment structurally present; economics not re-probed.

## Resolved-item verification
- F2 (High): source-verified resolved — Partial-acre easements now stop cropping: `enrollLandEnterprise` sets `enterpriseUse:'conservation_easement'` unconditionally for `restrictsCropping` profiles instead of only when `acres>=field.acres` (`engine/land-enterprises.ts:206-216`). The prior 'enrolled acres remain plantable' claim no longer reproduces.

## Probe limitations
Runtime behavior, one-seed profitability and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Annual land enterprises only. Land purchase/sale, crop production on remaining acres, energy conversion and marketing are out of scope except where an enrollment decision directly changes them.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/scoring.ts#assembleNav (597, 679, 690-704): landEnterpriseReceivable in breakdown but not `total`. New/relevant symbols: No new-export symbol maps directly; re-verified authorities are `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` and `src/farmbench/engine/scoring.ts#assembleNav`.
Changed files: `src/farmbench/engine/state/foundation-seams.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/systems.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

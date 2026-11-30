# Verification — flex and crop-share lease farmer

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
| `createLeaseAgreement / LEASE_TERM_* / payableLeaseInstallmentCents` | `src/farmbench/engine/lease-engine.ts` |
| `leaseRentDueToday / cropShareSettlement / leaseStructureSettlement` | `src/farmbench/engine/lease-engine.ts (:475-500)` |
| `settleDueCropShare / CROP_SHARE_KIND` | `src/farmbench/engine/lease-engine.ts` |
| `flexLeaseRentCents / leaseImprovementCompensationCents / renegotiateLeaseRent / renewLeasesOnNoticeDay` | `src/farmbench/engine/lease-engine.ts (:1193+)` |
| `settleLeaseAuction` | `src/farmbench/engine/lease-engine.ts` |
| `leaseRenews / leaseNoticeRequiredDay / cropShareSettlementCents / missedNoticeRecurrenceDay` | `src/farmbench/engine/leases.ts, src/farmbench/engine/lease-shared.ts` |
| `leaseInstallments` | `src/farmbench/engine/lease-shared.ts` |
| `flexLeaseRentWithTriggerCents / cropShareFiftyFiftyCents / grazingLeaseCents` | `src/farmbench/engine/parcel-transfers.ts` |
| `leasesToolEntries / landAuctionsToolEntries` | `src/farmbench/tools/registry/leases.ts, src/farmbench/tools/registry/land-auctions.ts` |
| `leaseRentNight` | `src/farmbench/engine/finance/obligations-night.ts (:282-356)` |
| `acreageReportKey` | `src/farmbench/engine/programs.ts` |
| `scoreFarmRun / assertStateInvariants` | `src/farmbench/engine/scoring.ts (:968), src/farmbench/engine/state/invariants.ts (:115)` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all open findings + every matrix row | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-28 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized or run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

Exposed: exact public names, required alternatives, aliases and phases present. Reachable: catalog parcel eligibility + cash/certification gates. Executed: `leaseRentNight`, `settlementSweepsNight` and `renewLeasesOnNoticeDay` run on Night. Effective: rent/share math state-derived, but notice keys omit year (F1), flex label disagrees with posted amount (F3). Observable: scheduled share items and obligations projected, but ids reusable (F2). Settled: shortfall posts full rent without receivable (F4). Repeatable: renewal/termination and share settlement structurally present; economics not re-probed.

## Resolved-item verification
- None.

## Probe limitations
Runtime behavior, one-seed profitability and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Lease terms and settlement only. Land purchase/sale, production depth on the acres and marketing are out of scope except where a lease term directly changes them.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: tools/registry/leases.ts#give_lease_notice / engine/lease-engine.ts#renewLeasesOnNoticeDay notice keys lack yearIndex. New/relevant symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.
Changed files: `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/systems.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

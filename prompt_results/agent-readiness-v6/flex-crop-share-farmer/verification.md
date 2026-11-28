# Verification — flex and crop-share lease farmer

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
| `createLeaseAgreement / LEASE_TERM_LENGTH_DAYS / payableLeaseInstallmentCents / leaseRentDueToday / cropShareSettlement / leaseStructureSettlement / settleDueCropShare / CROP_SHARE_KIND / flexLeaseRentCents / leaseImprovementCompensationCents / renegotiateLeaseRent / renewLeasesOnNoticeDay / settleLeaseAuction` | `src/farmbench/engine/lease-engine.ts (:1189 renew, :1220+ settle)` |
| `leaseRenews / leaseNoticeRequiredDay / cropShareSettlementCents / missedNoticeRecurrenceDay` | `src/farmbench/engine/leases.ts` |
| `leaseInstallments` | `src/farmbench/engine/lease-shared.ts` |
| `flexLeaseRentWithTriggerCents / cropShareFiftyFiftyCents / grazingLeaseCents` | `src/farmbench/engine/parcel-transfers.ts` |
| `leasesToolEntries / landAuctionsToolEntries` | `src/farmbench/tools/registry/leases.ts:222 / land-auctions.ts:117` |
| `leaseRentNight` | `src/farmbench/engine/finance/obligations-night.ts:282` |
| `settlementSweepsNight` | `src/farmbench/engine/finance/lending-night.ts` |
| `createFinanceSystem` | `src/farmbench/engine/finance-system.ts` |
| `acreageReportKey` | `src/farmbench/engine/programs.ts` |

## Evidence-class ledger
| Material claim class | Count | Basis |
|---|---|---|
| source-verified | all findings + matrix rows | direct `src/` reads on the re-run date |
| committed-artifact | 0 used as evidence | prior 2026-11-27 reports read as leads only |
| runtime-probed | 0 | no fixed-seed dispatcher probe authorized/run |
| historical | 0 used as evidence | prior claims not relied on |

## Gate coverage
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

Exposed: `leasesToolEntries:222` and `landAuctionsToolEntries:117` provide all public lease/auction tools with required alternatives. Reachable: catalog parcel eligibility, cash, duplicate-lease guards. Executed: `create_lease`/`lease_pasture`/`settle_crop_share` handlers, `bid_on_land_auction` → internal `settleLeaseAuction`; Night `leaseRentNight` / `settlementSweepsNight`. Effective: rent/share math engine-derived; notice year leak (F1), scheduled id reuse (F2), flex label mismatch (F3), shortfall without receivable (F4). Observable: `get_lease_status`, `get_upcoming_obligations`. Settled: once-only posting but full-rent-on-shortfall (F4). Repeatable: renewal/termination cycle works; economics not re-probed.

## Probe limitations
Runtime behavior, one-seed profitability, and the 365-day terminal-state path were **not re-probed**; no `bun test`, full check chain, or live provider was run. Conclusions are source-only: they establish defects/impossibilities in current code, not dispatcher success. Economic viability is reported separately from technical support and is **Not verifiable** by this audit.

## Scope guardrails
Lease terms and settlement only. Land purchase/sale, production depth on the acres and marketing are out of scope except where a lease term changes them.

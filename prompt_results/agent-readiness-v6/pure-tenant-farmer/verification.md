# Verification — Pure tenant farmer (re-run)

**Re-run metadata:** 2026-11-28, current source `b170effb` (21:23 UTC). Re-verified after `d65e9624`, `b22a8a34`, `54238115`, `9fe6429a`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/land-water.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/season-workflows.md`, root `README.md`, `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry/leases.ts#leasesToolEntries` — `settle_crop_share` at 1167-1208 (schema 1173-1193, ignoredArgs 1235-1247, flex basis 1249-1254, share kind 1295/1396); `land-auctions.ts#landAuctionsToolEntries`; `TOOL_REGISTRY:579`; `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `tool-validation.ts#validateToolArgs:43`; `dispatcher.ts#invokeTool:901`.
- `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` / `#LEASE_TERM_LENGTH_DAYS` / `#LEASE_TERM_START_DAY` / `#LEASE_TERM_END_DAY` / `#leaseRentDueToday` / `#CROP_SHARE_KIND:1024` / `#settleDueCropShare:1027-1134` / `#flexLeaseRentCents:542` / `#renewLeasesOnNoticeDay` / `#renegotiateLeaseRent`; `lease-shared.ts#leaseInstallments`.
- `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents:160` / `#cropShareFiftyFiftyCents` / `#grazingLeaseCents`; `engine/leases.ts#leaseNoticeRequiredDay` / `#leaseRenews` / `#missedNoticeRecurrenceDay`.
- `src/farmbench/engine/state/land-state.ts#LandParcelState`; `state/opening-scenarios.ts#buildOpeningState`; `run-config.ts#resolveRunConfig`; `water-rights.ts#checkIrrigationFeasibility`; `programs.ts#acreageReportKey` / `#acreageSpotCheck`.
- `src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS:48-52` / `#upcomingObligationItems:57-118` / `#leaseRentNight`; `finance/lending-night.ts:128` (`settleDueCropShare` caller); `ledger.ts#accountBalanceCents` / `#postLedgerEntry`; `scoring.ts#computeDetailedNav`; `state/nav.ts#assessNavAcrossStates`.
- `src/farmbench/engine/observe.ts#buildObservation`; `state/invariants.ts#assertStateInvariants`.

## Method

Traced registry → schemas → availability → validation/normalization → dispatcher → handler → engine mutation → Night settlement → observation → ledger/NAV → invariants by direct reads and symbol searches. Checked lease kind whitelist, flex revenue basis in handler and Night path, ignored economics keys, term arithmetic, notice/renewal and liability/NAV handling.

## Evidence classes used

- **source-verified** for current traces and finding status.
- **committed-artifact** for `lat.md/` docs and root docs.
- **historical** for prior-audit leads.
- **runtime-probed**: none (no dispatcher probe, test, check chain, script or live provider).

## Re-status of prior findings

- **F20-01 — STILL OPEN:** `crop_share_settlement` omitted from `PAYABLE_SCHEDULED_KINDS`.
- **F20-02 — STILL OPEN:** flex rent uses cumulative whole-farm `crop_sales` (handler + Night).
- **F20-03 — STILL OPEN:** `settle_crop_share` schema admits ignored caller economics.
- Remediated leads (money-mint, flex suppression) re-verified fixed; not current findings.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and tenant profitability **not runtime-probed**.
- Zero-owned-acre opening constructibility verified from source only, not probed.

## Caveat

Source snapshot at `b170effb`. Other agents may edit source in parallel. A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`; changed files `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/tools/registry/leases.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

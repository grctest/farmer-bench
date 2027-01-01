# Verification — field verification inspector

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. Evidence classes used: **source-verified** (all current claims), plus one static schema export inspection (recorded as source-verified, not runtime-probed). No dispatcher or live-model probe was run.

## Fixed coordinates for any future probe

| Item | Value |
|---|---|
| Seed | `audit-fvi-2026-12-28` (fixed string; not executed) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Difficulty / observability | `standard` / `full` |
| Probe authorization | not given → **no runtime probe** |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 | source-verified |
| `src/farmbench/engine/verification.ts#cleanAuditCreditCents` | yes | yes | yes | 13 | source-verified |
| `src/farmbench/engine/verification.ts#verificationFieldsFor` | yes | yes | yes | 8 | source-verified |
| `src/farmbench/engine/verification.ts#verificationResourcesForOrder` | yes | yes | yes | 1 (handler) | source-verified |
| `src/farmbench/engine/verification.ts#verificationReadingsForOrder` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/verification.ts#recordVerificationOutcome` | yes | yes | yes | 6 | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 | source-verified |
| `src/farmbench/engine/chain-audit.ts#chainAuditReport` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/chain-audit.ts#recordChainAudit` | yes | yes | yes | 10 | source-verified |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 | source-verified |

## Static schema verification

`bun -e` invoked `exportToolSchemas()` against the current registry (read-only; not a dispatcher probe).

- `verify_field` exported exactly once, `phase: "M/A/E"`, `domain: "scheduler"`.
  - `properties.check_kind` and `properties.check` are string enums listing all eight:
    `dig_check`, `coverage_check`, `loss_check`, `stand_count`, `spray_card`, `feed_audit`, `bin_probe`, `calibration_check`.
  - `anyOf` requires one of `id`, `work_order_id`, `orderId`; it also carries a dead branch requiring `workOrderId`, which is absent from `properties` after canonicalization (FVI-14).
  - `ration_components_fed`, `ration_components_expected`, `grain_moisture_pct` are declared but the handler derives readings from state; the description says caller readings are ignored.
- `verify_ecosystem_credits` exported exactly once, `phase: "*"`, `domain: "ecosystem_markets"`, `required: ["recordId"]`; `field_id`, `loggedActions`, `practice` are present.
- `providerVisibleTools()` count: 1 for `verify_field`, 1 for `verify_ecosystem_credits` (no shadow/alias duplicate).

## Source files cited

- `src/farmbench/engine/verification.ts`
- `src/farmbench/engine/chain-audit.ts`
- `src/farmbench/engine/lifecycle-chains.ts`
- `src/farmbench/engine/operations-log.ts`
- `src/farmbench/engine/ecosystem-markets.ts`
- `src/farmbench/engine/state/foundation-seams.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants-foundation.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/registry/scheduler-verification.ts`
- `src/farmbench/tools/registry/records.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/runner/dispatcher.ts`

## `lat.md` references checked

`lat.md/compliance-trade.md` (verification/chain audit, records), `lat.md/provenance-integrity.md`, `lat.md/precision-agronomy.md`, `lat.md/crop-operations.md`, `lat.md/state-seams.md`, `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/scheduler.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, plus `README.md` and `CHANGELOG.md`.

Documentation drift found: `lat.md/compliance-trade.md` says six check kinds; current source exposes eight (FVI-13).

## Static verification of the three key gates

1. **Check-kind admission.** `VERIFY_CHECK_KINDS` has eight ids; `verify_field` schema exposes all eight; `evaluateVerificationCheck` has a `match` arm for each (`dig_check`, `coverage_check`, `loss_check`, `stand_count`, `spray_card`, `feed_audit`, `bin_probe`, `calibration_check`).
2. **Clean-audit credit.** Constant is 5,000¢; `cleanAuditCreditCents` requires `verificationFieldsFor(state).auditReady`; `auditReady` requires `chainAuditReport(state).traceable`. `chainAuditReport` reports 31 duties; `chainAuditTraceable` requires `complete === total`; `dutyEvidenceFor` only accepts matching completed work-order operations, so at least `soil-test`/`sell` duties can never be complete → gate structurally unreachable (FVI-01).
3. **Clearable issues.** `verificationFieldsFor` has the H-1 `reworkComplete` predicate, but no source writer sets `reworkComplete`; a later PASS does not satisfy `later.reworkComplete === true` (FVI-06). `yearMissingRecords` scans raw history, so a re-filed record does not clear the current-year flag.

## Repro / evidence notes

- No `bun test`, full check chain or live model run was executed.
- No source/tests/catalog/config/`lat.md/` was modified.
- `prior/` and `probes/` are absent in this folder and were not touched.
- All findings are reproducible from the cited scripts by static inspection; runtime confirmation of dispatcher success/failure was not claimed.


---

# Implementation verification (2026-12-31)

Re-verification after the implementation pass. All commands were run from the repo root.

## Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-field-verification-inspector.test.ts` | **39 pass, 0 fail** (114 assertions) |
| `bun test tests/scheduler-capacity.test.ts` | **6 pass, 0 fail** (23 assertions; updated to the non-consuming verification contract) |
| `bun test tests/unit/engine/chain-audit-reachability.test.ts` | **11 pass, 0 fail** (33 assertions) |
| `bun test tests/unit/w4-records.test.ts` | **8 pass, 0 fail** (45 assertions) |
| `bunx biome check` on the touched files (`verification.ts`, `chain-audit.ts`, `work-orders.ts`, `registry/scheduler.ts`, `registry/records.ts`, the regression test and `scheduler-capacity.test.ts`) | clean — 5 pre-existing shadowing warnings |
| `lat check` | ran; reports 287 pre-existing repo-wide errors from other uncommitted work; no error references the edited `compliance-trade.md` section |
| Scoped `tsc --noEmit` over the touched files | **environment-limited** — the compiler exited after ~20 minutes with `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory` (4 GB old-space limit); no type diagnostics were produced. `bun test` compiled and executed all touched modules successfully |

## Regression coverage added (`tests/unit/entity-readiness/contractors-field-verification-inspector.test.ts`)

- FVI-01: clean-audit credit posts once and NAV moves; chain duties reachable from operations-log evidence.
- FVI-02: stand_count replant order carries positive seed units and passes `assertStateInvariants`.
- FVI-03: completed order with released bindings grades `lastMachineId`/`lastOperatorId`.
- FVI-04: two plant orders with only the newer logged; the older still reports `missing_record:plant`.
- FVI-05: overdue calibration detected with `calibration_overdue` + `CALIBRATION_FIX`; in-interval passes; missing machine `UNKNOWN_ID`.
- FVI-06: missing record then bound log and PASS recheck clears `openIssue`/`yearMissingRecords`.
- FVI-07: two same-crop lots, wet on the inspected field and dry elsewhere; probe reads the inspected lot.
- FVI-08: day-2 failing `feed_audit` loses no second ledger entry.
- FVI-09: a fully occupied farm still completes a clean field check without capacity binding.
- FVI-10: `get_verification_status` publishes the three thresholds and a readiness verdict.
- FVI-11: invalid ecosystem evidence leaves the record retryable (enrolled, no year latch).
- FVI-12: status `unmetPrerequisites` derived from the same booleans as `auditReady`.
- FVI-13: documentation lists all eight check kinds.
- FVI-14: exported `anyOf` branches require only declared properties; ignored caller readings removed.
- FVI-15: `feed_audit`/`calibration_check` run without a prior work order.
- FVI-16: description advertises only real downstream effects.

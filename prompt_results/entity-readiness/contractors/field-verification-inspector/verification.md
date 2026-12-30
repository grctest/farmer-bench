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


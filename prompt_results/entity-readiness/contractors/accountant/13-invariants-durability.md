# 13 — Invariants, guard paths and 365-day durability

## Scope

Verify `assertStateInvariants` holds after the fee posts, after `runTick`, and
across the year boundary; that too-early/too-late/insufficient-cash/duplicate
paths fail safely; and that a fixed-seed 365-day run using the accountant
reaches terminal state without harness faults or money minting.

## Evidence matrix

| Gate | Source | Outcome | Check | Evidence |
|---|---|---|---|---|
| Invariant hub includes consultation seam | `invariants.ts` domain `consultation` → `assertConsultationState` | caps, IDs, fee, topic, brief, quality, deliverable, expiry, conflict | pass | source-verified |
| Invariant hub includes ledger | `assertLedgerBalanced` via finance/invariant hub | balanced after fee/refund/forfeit | pass | source-verified |
| `runTick` validates | `runTick` → `assertSummaryInvariants` + `assertStateInvariants` | fee post + tick persist | pass | source-verified |
| Fee post state | `requestConsultation` is a pure state transform; invariant passes | (located in tests as well) | pass | source-verified |
| Year boundary | `requestedYearIndex` cap filter; `addInfoDays` wrap; `assertConsultationState` year cap | no crossing request; retained record valid | pass | source-verified |
| Too late (day 361+) | arrival year guard | `VALIDATION_ERROR`, no fee | pass | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS`, state unchanged | pass | pass | source-verified |
| Duplicate | `DUPLICATE_CONSULT`, state unchanged | pass | pass | source-verified |
| Cap | `RECORD_CAP_EXCEEDED`, state unchanged | pass | pass | source-verified |
| `taxDeliverables` shape | invariant does not validate | malformed entries pass | **fail** (ACC-10) | source-verified |
| Closed-ledger same-tick | `postLedgerEntry` throws → `HARNESS_ERROR` | harness fault | **fail** (ACC-11) | source-verified |
| Tax state after accountant reply | writes `tax_filed:`/`tax_election:`; blocks real filing; no `taxLastFiled` | inconsistency | **fail** (ACC-01) | source-verified |
| 365-day terminal | not executed | — | not verified | runtime |

## Detail

`assertStateInvariants` iterates a domain list that includes
`{ domain: 'consultation', check: assertConsultationState }`
(`invariants.ts:203`). `assertConsultationState` checks collection cap,
unique ids, specialist validity, fee equality (accountant exact 20,000),
`briefQuality` range, topic, conflict flag, requested/arrival year/day bounds,
confidence range, suggestion enum, deliverable shape and quality, contract
review enum, expiry ordering, adviceApplied/conflictNoted booleans and
second-opinion shape. `assertLedgerBalanced` is part of the hub, so a balanced
posting passes and any imbalanced one throws.

`runTick` always runs `assertSummaryInvariants` and (by default)
`assertStateInvariants` on the post-tick state, including the Night pass that
resolves the reply.

Guard paths:

- too late: arrival year crosses year → `VALIDATION_ERROR`;
- insufficient cash: state unchanged;
- duplicate request key / duplicate brief in 90 days: `DUPLICATE_CONSULT`;
- annual/per-specialist cap: `RECORD_CAP_EXCEEDED`;
- unknown specialist: `UNKNOWN_SPECIALIST`;
- wrong topic: `VALIDATION_ERROR` with the field;
- short/overlong brief: `VALIDATION_ERROR`.

Two invariant-relevant gaps:

1. `taxDeliverables` is not validated by `assertConsultationState` (ACC-10).
2. The accountant reply write is invariant-clean but semantically corrupting:
   `tax_filed` with no `finance.taxLastFiled` is accepted by
   `assertProgramsState` and the consultation invariant, so the year-end
   inconsistency (observation says "not filed", filer says "already filed")
   is not caught (ACC-01).
3. Same-tick `close_period` + consultation throws an uncaught `TypeError`
   (classified as `HARNESS_ERROR`) rather than a domain rejection (ACC-11).

A fixed-seed 365-day run was **not** executed; terminal-state durability is
therefore **not verified** beyond the source-level guard analysis.

## Status

**Partially functional** (source-verified; 365-day run not verified).

## Findings

- ACC-01 (Critical), ACC-10 (Low), ACC-11 (Low).

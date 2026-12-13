# Stage 3 - Chain audits

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** Recording is state-validated and bounded, and the
report shows the latest row per duty with counts and dates. But a duty id
shared by several chains resolves to the first match, a rejected evidence
tool causes a silent no-op that the tool still reports as `OK`, and an
oversized note can persist state that fails the next invariant.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `record_chain_audit` | order 138.5, `chains` | `foundationDispatch` | writes `chainAudit` | - | `ChainAuditState` | `get_chain_audit` | - | `foundation.ts:229-235, 1139-1213` | source-verified |
| Exposed | `get_chain_audit` | order 134 | - | none | - | reads | rows/summary/traceable | - | `foundation.ts:197-203, 1134-1136` | source-verified |
| Executed | duplicate day | - | `recordChainAudit` | replaces same chain+duty+day | - | unique id via `uniqueId` | - | - | `chain-audit.ts:147-182` | source-verified |
| Executed | cap eviction | - | - | slice(-MAX) | - | `MAX_CHAIN_AUDIT_RECORDS = max(64, duties*2) = 64` | - | - | `chain-audit.ts:34-37, 186` | source-verified |
| Effective | caller status | - | - | downgraded to `missing` without evidence | - | persisted status | - | traceability | `chain-audit.ts:138-146` | source-verified |
| Observable | latest row | - | `chainAuditReport` | none | - | reverse find per duty | summary + traceable | - | `chain-audit.ts:41-98` | source-verified |
| Durability | invariant | - | `assertChainAudit` | validation only | every tick | note <= 2,000 chars, unique ids, dates | - | - | `invariants-advanced-systems.ts:1018-1053` | source-verified |

## Trace

- `record_chain_audit` pre-validates `dutyId` against `allDuties()` and
  `chainId` against chains that own that duty, and rejects an `evidenceTool`
  outside the duty's published list (`foundation.ts:1140-1190`).
- `recordChainAudit` then re-derives status: `waived` only with a note;
  `complete` only when `dutyEvidenceFor` finds a completed matching work
  order; everything else `missing` (`chain-audit.ts:138-146`). Evidence is
  work-order truth, not filed log rows, despite the function's comment
  ("completed work and filed operations-log rows").
- Same chain, duty, year and day replaces the existing row and reuses its id;
  otherwise `uniqueId` allocates a fresh id (`chain-audit.ts:147-182`).
  Records are capped at 64, keeping the newest.
- `chainAuditReport` reverse-finds the latest row per duty, counts
  complete/missing/waived and computes `traceable = total > 0 && complete === total`
  (`chain-audit.ts:41-98`). A `waived` row therefore counts in the report but
  blocks traceability.

## Findings

- **VR-03 (High).** The handler passes `note` through unbounded
  (`foundation.ts:1192-1199`), while `assertChainAuditRecord` rejects a note
  longer than `MAX_SHORT_TEXT` 2,000 (`invariants-advanced-systems.ts:1045`).
  The record is written first, so the next validated tick throws. Fix: refuse
  `note.length > 2000` in `record_chain_audit` before mutation.
- **VR-04 (Medium).** `dutyId` is resolved by `allDuties().find(...)` (first
  match) while the chain is resolved separately (`foundation.ts:1141-1170`).
  Duty ids `sell` (crop, value-added, aquaculture) and `harvest` (crop,
  aquaculture) collide. If the first-match duty's tool list differs from the
  selected chain's duty, an evidence tool can be wrongly accepted; then
  `recordChainAudit` silently returns the unchanged state
  (`chain-audit.ts:132-137`) while the tool replies `code: 'OK'` with the
  caller's requested status (`foundation.ts:1194-1210`).
- **VR-10 (Low).** The tool result's `status` is the caller's requested value,
  not `record.status`; a downgraded `complete -> missing` is reported as
  `complete` in the envelope even though `record` shows the truth
  (`foundation.ts:1194-1210`).
- **VR-11 (Low).** `traceable` requires every duty `complete`, so a `waived`
  duty - the documented escape hatch - permanently blocks traceability and
  the clean-audit gate, while `conduct.chainAudit.coveragePct` counts waived as
  covered (`conduct.ts:348-366`).

# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree with fixed-seed
`--seed 1` dispatcher probes.

## Evidence classes

- `source-verified`: symbol, export and live-caller chain read from the current tree.
- `runtime-probed`: executed through `createRun({seed:'1'})` → `createSession` →
  `invokeTool` (no live model provider).

## Source symbol anchors (source-verified)

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/consultation.ts#requestConsultation` | yes | yes | yes | `tools/registry/consultation.ts:183,392` |
| `src/farmbench/engine/consultation.ts#advanceConsultationNight` | yes | yes | yes | `engine/finance-system.ts:182` |
| `src/farmbench/engine/consultation.ts#consultationAlerts` | yes | yes | yes | `engine/observe-views.ts:7624` |
| `src/farmbench/engine/consultation.ts#consultEnablingTool` | yes | yes | yes | `tools/registry/consultation.ts`, `consultation.ts` |
| `src/farmbench/engine/consultation.ts#SPECIALISTS` | yes | yes | yes | `tools/registry/consultation.ts` |
| `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS` | yes | yes | yes | `tools/registry/consultation.ts`, `requestConsultation` |
| `src/farmbench/engine/consultation.ts#CONSULT_SUGGESTIONS` | yes | yes | yes | `advanceConsultationNight`, invariants |
| `src/farmbench/engine/consultation.ts#unionRepLabourBlock` | yes | yes | yes | `tools/registry/labor-payroll.ts:51`, `engine/observe-alerts.ts:1135` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `tools/registry/observe.ts` dispatcher |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | `tools/registry.ts:150` |
| `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` | yes | yes | yes | `engine/state/invariants.ts:203` |
| `src/farmbench/engine/consultation.ts#verifiedProjectionDocumentKeys` | yes | yes | yes | **none in src** (tests only) — F6 |

## Runtime probes (`--seed 1`)

| Stage | Probe | Observed |
|---|---|---|
| 1 Orientation | `buildObservation` day 1 | no specialist/consultation fields, no `manage_consultation` mention |
| 2 Tool exposure | `availableToolsForState('morning')` | `manage_consultation`, `request_consultation`, `consult_union_rep` present |
| 3 Fee debit | book all six | cash −107000c, `professional_fees` debit / `cash` credit, ledger balanced |
| 4 Latency | vet day 1, `arrivalDay:3` | unresolved day 3 morning; resolved day 4 morning |
| 5 Scope | `vet` + `finance` | `VALIDATION_ERROR` (reason stripped — F5) |
| 6 Vocabulary | 7 resolved replies | all suggestions ∈ closed 5-value set; enabling hints wrong-domain for lawyer/union_rep (F2) |
| 7 Cap | 6 vet requests + 1 more | 7th → `RECORD_CAP_EXCEEDED` |
| 8 Evidence | 9-day dispatcher window | all 4 guarantees observable in-session; no annual manifest summary |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Professional consultations` | yes |
| `lat.md/tools.md#Tool registry` | yes |
| `lat.md/tools.md#Tool contracts and perception` | yes |
| `lat.md/tools.md#Observations` | yes |

## Summary

- Anchors checked: 12; missing: 0; zero-live-caller: 1 (`verifiedProjectionDocumentKeys`).
- Runtime probe scope: fixed seed `1`, public dispatcher only.
- Known limitation: a full 365-day dispatcher year was started but not completed
  (~10 s/day measured: 10 `advance_one_day` calls = 100,354 ms). The 9-day window plus the
  engine-level resolution probe cover the mechanics; annual evidence absence is recorded in
  F4 as `source-verified`.

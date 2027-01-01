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

---

## Post-implementation verification (2026-12-30)

Re-verified after the F1–F6 code changes. Each command below was run from the repo root.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/consultation.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/engine/consultation-paid-readiness.test.ts` | 6 pass, 0 fail (new F1–F6 regressions) |
| `bun test tests/consultation-conflict.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-lawyer.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-union-representative.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-accountant.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/consultation-budget-scope.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/tools/consultation-schema.test.ts tests/consultation-alias.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/engine/v3-finance-wiring.test.ts` | 15 pass, 0 fail |
| `bunx biome check --write <touched files>` | clean (10 files) |
| scoped `tsc -p tsconfig.check.json --noEmit` over the 10 touched files | no diagnostics |
| `bun run types` | timed out at 300 s (very-long-running, environment-limited) |
| `bun run lat-coverage` | pre-existing unrelated failures (963 files, 18 unanchored, 7 unreferenced, 3 duplicate); no new consultation errors |
| `bun run unused-exports` | pre-existing unrelated failures; no new consultation unused export |
| `bun /tmp/probe-paid-consultation.ts` (`--seed 1` dispatcher) | see below |

### New `--seed 1` dispatcher probe output

```
F3 observation roster: 6 specialists; vet= {"id":"vet","label":"Veterinarian","costCents":25000,"lagDays":2,"topics":["health"]} requestsUsed= 0 requestsMax= 24 enablingTool= manage_consultation
booking: OK {"id":"CONSULT-0-1-0","costCents":25000,"specialistId":"vet","arrivalDay":3}
F5 scope rejection: VALIDATION_ERROR {"field":"topic","reason":"topic outside specialist scope","specialistId":"vet","topic":"finance"}
arrivalDay: 3
F1 arrival morning day 3 suggestion: change_plan enablingTool: manage_livestock action=call_vet
F4 evidence summary: {"requests":1,"resolved":1,"feesCents":25000,"perSpecialist":{"vet":1},"capRejections":0,"lateReplies":0}
F2 union enabling tool: pay_payroll
```

(Note: the probe's later `lawyer` booking returned `PHASE_NOT_ALLOWED` because the walk
had already left the morning/allowed phases — expected schema behaviour, not a defect.)

### Known stale artifact

`docs/reference/scripted-year-baseline.json` (terminal NAV/profit/finalHash for seeds 1–3)
is now stale because the reference driver books one 25,000c vet consultation on day 1.
It was intentionally not regenerated (`bun run reference:year` / `golden:update` are
disallowed in this pass); `bun run reference:check` will report drift until the release
workflow regenerates it.

### Pre-existing failures observed in scope (not introduced by this pass)

- `tests/unit/entity-readiness/contractors-veterinarian.test.ts`: 4 stale tests
  (`REPORTABLE_DISEASE_HOLD` gate, a `BRIEF.repeat(200)` oversize-brief expectation, and a
  resolved-alert expectation that disagrees with `consultationAlerts`).
- `tests/unit/entity-readiness/contractors-nutritionist.test.ts`: 8 stale nutrition tests
  (second-opinion gate and pending-alert expectations).
- `tests/unit/entity-readiness/contractors-crop-consultant-agronomist.test.ts`: 2 stale
  tests (`ENABLING_TOOL_REQUIRED` vs `PRECONDITION_FAILED`, alias identity check).
- `tests/unit/contractfixes-consultation.test.ts`: 1 stale nutrition `apply_advice` test
  (`SECOND_OPINION_REQUIRED`).

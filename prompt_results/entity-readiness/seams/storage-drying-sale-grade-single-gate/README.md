# Storage -> drying -> sale-grade seam - three-entity readiness audit

Prompt: `prompts/plan-prompt/seams-05-storage-drying-sale-grade-single-gate.md`

Evidence base: **source-only**; no dispatcher probe, no test run, no model provider.
Fixed setup for any future probe: seed **42**, current ruleset (`realism_v1`),
opening scenario "standard diversified farm", horizon **365 days**.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** Bin mixing, Night storage decay,
  the dryer and the elevator/spot/direct outlets all derive moisture and grade
  from persisted lot state. The single-grade claim fails at one outlet:
  `settle_specialty_contract` prices `lot.grade` directly and never applies
  `effectiveGradeForLot` or the hold/quarantine/unsound gate (F1). Drying-fee
  credit for a lot already dried on farm is also applied at only one outlet
  (F2).
- **Economic result: Exploitable via F1.** A heating, chilled or held lot that
  the shared gate grades `sample` can settle a specialty contract at its
  persisted grade. Not quantified at runtime.

Runtime behaviour: **not re-probed.**

## Index

| Document | Section-3 stage |
|---|---|
| [stage-01-bin-truth.md](stage-01-bin-truth.md) | 1. Bin truth |
| [stage-02-storage-decay.md](stage-02-storage-decay.md) | 2. Storage decay |
| [stage-03-drying-authority.md](stage-03-drying-authority.md) | 3. Drying authority |
| [stage-04-single-grade-gate.md](stage-04-single-grade-gate.md) | 4. Single grade gate |
| [stage-05-settlement.md](stage-05-settlement.md) | 5. Settlement |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 - High 1 - Medium 0 - Low 1. See
[findings-and-fixes.md](findings-and-fixes.md).

## Seam verdict per stage

| Stage | Exposed | Reachable | Executed | Effective | Observable | Durable | Verdict |
|---|---|---|---|---|---|---|---|
| 1 Bin truth | pass | pass | pass | pass | pass | pass | functional |
| 2 Storage decay | pass | pass | pass | pass | pass | pass | functional |
| 3 Drying authority | pass | pass | pass | pass | pass | pass | functional (fee-credit caveat) |
| 4 Single grade gate | pass | pass | pass | **fail** | pass | pass | partially functional |
| 5 Settlement | pass | pass | pass | pass | pass | pass | functional |

## Published terms checked against source

| Term | Value | Source | Match |
|---|---|---|---|
| Mixing limit | 2 moisture points | `storage-logistics.ts:1175`, `:1190-1233` | yes |
| Dryer fuel rate | calibrated drying band (derived alias) | `drying.ts:384`, `:997-1005` | yes |
| Aeration exchange | 0.1/hour, engine-owned | `drying.ts:602`, `:2179-2184` | yes |
| Sample threshold | shared mycotoxin threshold | `drying.ts:1383-1479`, `:1466-1474` | yes |
| Test weight band | `publishedTestWeightBandForCrop` | `crop-quality.ts:2616-2635` | yes |
| Drying fee credit | only at the elevator outlet | `logistics.ts:1643-1665` | partial (F2) |

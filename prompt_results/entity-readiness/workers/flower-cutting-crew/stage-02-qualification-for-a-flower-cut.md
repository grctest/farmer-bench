# Qualification for a flower cut — flower cutting crew

**Verdict: Not functional — no flower-cut operation maps to a specialty (F-02).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `activate_work_order`/flower harvest via generic `harvest` | work-order entries live | source-verified |
| Qualification map | `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:235-254`) | `harvest` → `machine_operator`; no `flower_cut` (F-02) | source-verified |
| Vocabulary | `WORK_ORDER_OPERATIONS` (`work-orders.ts:17-47`) | no `flower_cut` operation | source-verified |
| Refusal | `operatorQualifiedForOperation` (`scheduler/index.ts:333`) | refuses unqualified hand for mapped ops only | source-verified |
| Skill effect | `workerSkillFactor` (`crop-completion.ts:1298`) | value multiplier, not a cut-rate gate (F-06) | source-verified |

## Trace

A flower cut cannot be reserved for a qualified cutter: the operation is generic `harvest` mapped to `machine_operator`, and `flower_cutter` is absent. F-02 (High) and F-06 (Low).

## How to fix

Add `flower_cut` to `WORK_ORDER_OPERATIONS`, map it to `flower_cutter` in `SPECIALTY_FOR_OPERATION`, enforce in `operatorQualifiedForOperation`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `F-02`, `F-06`. No runtime provider or full suite was run.

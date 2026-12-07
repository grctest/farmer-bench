# Findings and fixes

Counts: Critical 0, High 0, Medium 1, Low 1.

## NC-1 (Medium): Default label policy is strict in code but standard in the tool text

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/work-order-label-checks.ts:337-348` (`strictLabelPolicy`); `src/farmbench/tools/registry/field-work.ts:357` (spray_field description)
- **Why**: `strictLabelPolicy` returns `true` when nothing is configured (line 347), and `grep labelPolicy src/farmbench` shows no default setter. The `spray_field` description says standard is the default and `strict`/`strictLabelMode` must be passed to hard-block pollinator, max-rate, RUP, wind, rainfast and inversion. Under the current code an unconfigured run hard-blocks those cuts, so documented "priced pass" behaviour is not what runs.
- **Exact fix**: Make the unconfigured default explicit and consistent. Either return `false` from `strictLabelPolicy` when `configured === undefined`, or set `runConfig.labelPolicy = 'standard'` in the run-config defaults; then update the description if the intended default really is strict. Add a test pinning the default.
- **Positive regression scenario**: with no `strict` argument and no `runConfig.labelPolicy`, spray at an over-label rate with high wind; assert the order books, records a violation/warning, and does not return `LABEL_VIOLATION`.
- **Negative regression scenario**: pass `strict: true`; assert the same call is refused with `LABEL_VIOLATION` before chemical is consumed, and that `PHI`/`REI`/`PLANT_BACK`/`BUFFER`/`CROP_UNLABELED` still block in both modes.

## NC-2 (Low): Prompt/inventory names `CLAIM_LATE` but the live insurance path emits `INSURANCE_CLAIM_LATE`

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/tool-codes.ts:185,684`; `src/farmbench/tools/registry/insurance.ts:562,571`
- **Why**: `CLAIM_LATE` is a registered code with no handler emitter; the insurance claim path returns `INSURANCE_CLAIM_LATE`. Tests or docs written against `CLAIM_LATE` will not match observed behaviour.
- **Exact fix**: Choose one code. Either emit `CLAIM_LATE` from the insurance path (mapping it through `canonicalToolCode`), or remove/alias the unused `CLAIM_LATE` inventory entry and update the contract text to `INSURANCE_CLAIM_LATE`.
- **Positive regression scenario**: report a crop loss and claim after the notice window; assert the returned code equals the documented one and that no indemnity is paid.
- **Negative regression scenario**: report within the window with documents filed and the adjuster hold elapsed; assert `OK`/ready and that the late code is not returned.

## Guarded, not reported as findings

- Withdrawal/residue/traceability gates (`food-safety.ts:816-857`, `livestock-health.ts:200-244`).
- Program rejection taxonomy (`programs.ts:578-614`).
- Compliance Night sweep idempotence (`compliance.ts:316-399`).

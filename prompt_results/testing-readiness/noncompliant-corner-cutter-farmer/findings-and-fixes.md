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
- **Re-verified**: `strictLabelPolicy` still returns `true` for an unconfigured run (`work-order-label-checks.ts:337-348`, fallback at `:347`), is OR-ed with `legal.strict` at `:463-464`, and gates `isBlockingLabelReason` at `:499`; the `spray_field` description still says standard is the default (`registry/field-work.ts:356-357`); grep for `labelPolicy` across `src/farmbench` still finds four read-only hits in `work-order-label-checks.ts` (source-verified).
- **Improved fix**: take the first option - change the fallback in `strictLabelPolicy` (or pass an explicit default from the two call sites) - and do **not** set `runConfig.labelPolicy` in the run-config defaults: `runConfig` is part of the persisted opening state (`persistence/README.md:7`), so adding a default changes the canonical state and every committed opening/final hash (e.g. the `finalHash` values in `docs/reference/scripted-year-baseline.json`). Whichever default is chosen, pin it with a test for both the full-field and the zoned path (`checkZoneSprayBlocks` shares the same flag).

## NC-2 (Low): Prompt/inventory names `CLAIM_LATE` but the live insurance path emits `INSURANCE_CLAIM_LATE`

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/tool-codes.ts:185,684`; `src/farmbench/tools/registry/insurance.ts:562,571`
- **Why**: `CLAIM_LATE` is a registered code with no handler emitter; the insurance claim path returns `INSURANCE_CLAIM_LATE`. Tests or docs written against `CLAIM_LATE` will not match observed behaviour.
- **Exact fix**: Choose one code. Either emit `CLAIM_LATE` from the insurance path (mapping it through `canonicalToolCode`), or remove/alias the unused `CLAIM_LATE` inventory entry and update the contract text to `INSURANCE_CLAIM_LATE`.
- **Positive regression scenario**: report a crop loss and claim after the notice window; assert the returned code equals the documented one and that no indemnity is paid.
- **Negative regression scenario**: report within the window with documents filed and the adjuster hold elapsed; assert `OK`/ready and that the late code is not returned.
- **Re-verified**: `CLAIM_LATE` appears only in the code inventory (`tool-codes.ts:185,684`); `registry/insurance.ts:562,571` emits `INSURANCE_CLAIM_LATE` (source-verified by grep over `src/farmbench/tools`).
- **Corrected (scope)**: the mismatch is also in the design docs - `lat.md/error-model.md:23` documents `CLAIM_LATE` as an insurance code. Tests, docs and the prompt all disagree with the live handler.
- **Fix assessment**: Valid, but prefer aliasing rather than emitting the legacy code: add `CLAIM_LATE: 'INSURANCE_CLAIM_LATE'` to `LEGACY_TOOL_CODE_ALIASES` (`tool-codes.ts:72-80`) and update `lat.md/error-model.md:23`; the handler already emits the canonical code. Removing the inventory entry is riskier - the boundary inventory test re-extracts code literals and any test referencing `CLAIM_LATE` would break.

## New findings (enhancement pass)

## NEW-01 (Medium): Inspection fines are capped at cash and the remainder is forgiven

- **Severity**: Medium (High if combined with the unreported-movement evasion path, where the marker is set after the truncated fine).
- **Evidence class**: source-verified.
- **File/symbol**: `src/farmbench/engine/finance/compliance-night.ts:63-105` (`inspectionNight` fine posting).
- **Why**: `fineCents = Math.min(Math.max(0, cashCents), nominalFine)` and only `fineCents` is posted (`:63-90`). The violation is then marked `inspected: true` with the truncated `fineCents` (`:105`), the repeat multiplier is consumed, and no payable is booked for the shortfall - so an agent can hold near-zero cash (assets/inventory are not touched) and the fine is permanently reduced. The notice at `:101` reports the truncated amount as the fine. This is the same root cause as the synthesis "cash-capped fines silently forgive the remainder" theme; this report owns the inspection-fine instance.
- **Exact fix**: post the nominal fine in full, debiting `fines` and crediting `cash` for what is available plus `accounts_payable` for the remainder (the lease pattern at `lease-engine.ts:1503-1556`), or allow negative cash if the engine's bankruptcy rule is the intended backstop. Record the nominal and paid amounts on the violation entry.
- **Positive regression scenario**: zero cash and a 5,000-cent fine leaves cash at 0 and a 5,000-cent `accounts_payable` balance; the notice reports the nominal fine.
- **Negative regression scenario**: sufficient cash pays the fine in full with no payable; an uncaught violation posts nothing.

## Guarded, not reported as findings

- Withdrawal/residue/traceability gates (`food-safety.ts:816-857`, `livestock-health.ts:200-244`).
- Program rejection taxonomy (`programs.ts:578-614`).
- Compliance Night sweep idempotence (`compliance.ts:316-399`).
- Enhancement pass addition: the compliance filing sweep posts the full penalty without a cash cap (`compliance.ts:405-419`) - inconsistent with `NEW-01`, which is part of the same defect class.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| NC-1 | Confirmed | default still strict; fix refined to avoid a state-hash change |
| NC-2 | Corrected | scope extended to `lat.md/error-model.md:23`; alias preferred |
| NEW-01 | New | inspection fine truncated to cash, remainder never accrued |

Counts: confirmed 1, corrected 1, invalidated 0, new 1. Runtime not re-probed.

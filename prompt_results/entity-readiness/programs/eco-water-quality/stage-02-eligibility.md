# Stage 2 - Eligibility (`eco-water-quality`)

Whether only the documented nutrient-management practice on eligible crops is
accepted and a cover-crop or habitat label aimed at this program is rejected.
Evidence setup: seed 42, ruleset `standard`, opening scenario "standard
diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Practice gate | `program.practice === practice` | `ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`) | source-verified |
| Eligible crops | corn, soybean, winter wheat, oats | `programs.json`; gate `ecosystem-markets.ts:114-116` | committed-artifact |
| Cover-crop label aimed here | rejected (`cover_crop !== nutrient_management`) | `ecosystem-markets.ts:107-118`; throw mapped to `VALIDATION_ERROR` at `advanced-systems.ts:1961-1985` |
| Habitat label aimed here | rejected (`habitat_strip !== nutrient_management`) | same | source-verified |
| Field/practice evidence gate | field exists, acres <= field acres, required log actions present | `ecosystemFieldPracticeEligible` (`:243-276`) | source-verified |
| Required log action | `fertilize` filed by the agent on the field | `catalog/ecosystem-markets.ts:20-24`; `ecosystem-markets.ts:264-273` | source-verified |
| Caller `loggedActions` at enrollment | accepted as a parameter but never read by `ecosystemFieldPracticeEligible` | `ecosystem-markets.ts:249`, `:264-275` | source-verified |
| Crop cross-check against the field | none (crop only checked against the program list) | `advanced-systems.ts:1967-1975` | source-verified |

## Trace

The entity gate is narrow and correct: only `nutrient_management` on the four
listed crops passes. A cover-crop or habitat practice aimed at
`eco-water-quality` throws inside `ecosystemEnrollmentRecord`, and both
enrollment tools translate that into `VALIDATION_ERROR` without mutating state.

The field-level gate requires an agent-filed `fertilize` operations-log entry
targeting the field (a free-text entry written by `file_log_entry`, optionally
bound to a work order). The enrollment tool's own `loggedActions` argument is
dead - eligibility always reads the persisted log.

The crop id is a caller label: it is checked against the program's crop list
but never against what the field grows (EW-07).

## Gate classification

- **Executed: pass** - real gate in the real handler.
- **Effective: pass** - caller labels for practice are rejected.
- **Observable: pass** - `FIELD_PRACTICE_INELIGIBLE` with reasons.

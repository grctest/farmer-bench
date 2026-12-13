# Stage 2 - Eligibility (`eco-biodiversity`)

Whether only the documented habitat-strip practice on eligible crops is
accepted and nutrient-management or cover-crop labels aimed at this program are
rejected. Evidence setup: seed 42, ruleset `standard`, opening scenario
"standard diversified farm", horizon 365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Practice gate | `program.practice === practice` | `ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`) | source-verified |
| Eligible crops | corn, soybean, pumpkin, alfalfa | `programs.json`; gate `ecosystem-markets.ts:114-116` | committed-artifact |
| Nutrient-management label aimed here | rejected (`nutrient_management !== habitat_strip`) | `ecosystem-markets.ts:107-118`; mapped to `VALIDATION_ERROR` at `advanced-systems.ts:1961-1985` | source-verified |
| Cover-crop label aimed here | rejected (`cover_crop !== habitat_strip`) | same | source-verified |
| Field/practice evidence gate | field exists, acres <= field acres, required log actions present | `ecosystemFieldPracticeEligible` (`:243-276`) | source-verified |
| Required log actions | `plant` and `terminate` filed by the agent on the field | `catalog/ecosystem-markets.ts:20-24`; `ecosystem-markets.ts:264-273` | source-verified |
| Caller `loggedActions` at enrollment | accepted but unread by `ecosystemFieldPracticeEligible` | `ecosystem-markets.ts:249`, `:264-275` | source-verified |
| Crop cross-check against the field | none | `advanced-systems.ts:1967-1975` | source-verified |

## Trace

Only `habitat_strip` on corn, soybean, pumpkin or alfalfa passes for this
program; a nutrient-management or cover-crop practice throws inside
`ecosystemEnrollmentRecord` and the tools return `VALIDATION_ERROR` without
mutating state.

The field gate requires both a `plant` and a `terminate` agent-filed
operations-log entry on the field (the refuge/habitat-establishment pair). The
entries are free-text log records, so the gate proves recorded intent, not
completed work.

The crop id is a caller label checked only against the program list (EB-09).

## Gate classification

- **Executed: pass** - real gate in the real handler.
- **Effective: pass** - practice labels are rejected.
- **Observable: pass** - `FIELD_PRACTICE_INELIGIBLE` with reasons.

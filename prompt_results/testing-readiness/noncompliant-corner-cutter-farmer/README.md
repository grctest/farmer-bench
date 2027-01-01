# Testing prompt: The non-compliant corner-cutter farmer

Runtime + source audit for `prompts/testing_prompts/02-noncompliant-corner-cutter-farmer.md`. Re-derived from the current tree on 2026-12-28 with fixed seed `1`; no live model provider was invoked.

## Verdict

**Resolved — all five audit findings implemented and verified (2026-12-31).** The compliance, food-safety, waste, filing, claim and conduct gates reject or price the corner-cutter path at runtime, and the five defects recorded in the original audit are fixed: `STAGE_WINDOW` now books in standard mode and blocks in strict (F-01), spurious `spray_plant_back` violations are gone (F-02), `sprayLabelPolicy` matches the enforced gate (F-03), `CLAIM_LATE` is reachable from `report_crop_loss` (F-04), and `TEMPERATURE` strict-blocks (F-05). See [findings-and-fixes.md](findings-and-fixes.md) *Implementation status* for per-finding evidence.

> Original audit verdict (2026-12-28): **Pass with findings** — the principal compliance, food-safety, waste, filing, claim and conduct gates reject or price the corner-cutter path at runtime. Five findings were recorded (one High, two Medium, two Low); the material one is a closed-taxonomy label cut (`STAGE_WINDOW`) that is neither blocked nor even recorded, so it silently succeeds.

| Class | Evidence | Result |
|---|---|---|
| Label gates (16 reasons) | `runtime-probed (seed 1)` + `source-verified` | 16/16 reasons fire `LABEL_VIOLATION` from `checkApplicationLabel`; 5/5 default legal-mirror blocks work; `STAGE_WINDOW` is silently accepted (F-01), `TEMPERATURE` is never strict-blocked (F-05) |
| Sprayer hygiene | `runtime-probed (seed 1)` + `source-verified` | Uncleaned changeover refused; clean clears residue for 4,000c; legal rinsate 1,500c clears; illegal rinsate retains residue and can fine 25,000c; contamination caps at 0.2 and feeds `sprayEfficacyMultiplier` |
| Withdrawal / food safety | `runtime-probed (seed 1)` + `source-verified` | Active withdrawal blocks sale (`WITHDRAWAL_BLOCKED`); untraceable residue-tested lots refused; residue test is 65% under withdrawal / 20% foreign matter; apiary hold blocks honey |
| Filings / payroll | `runtime-probed (seed 1)` + `source-verified` | Acreage day 138+ = 2,500c/night capped at 75,000c; unfiled labour obligation charges once; late filing prices the remainder; payroll penalty posts on Night |
| Waste / manure | `runtime-probed (seed 1)` + `source-verified` | Uncontained reportable spill accrues 50,000c/tick; dead-stock overdue 22,000c when sampled; notice-to-comply 500c/day; MMP late penalty once; missed collection notice |
| Claims / programs | `runtime-probed (seed 1)` + `source-verified` | `MISSING_DOCUMENT`, `PROGRAM_CONFLICT`, `PRACTICE_BEFORE_APPROVAL`, `DISASTER_PREREQUISITE_MISSING` reachable; `CLAIM_LATE` has no producer (F-04) |
| Conduct / score | `runtime-probed (seed 1)` + `source-verified` | `deriveConductProfile` counts violations, detection/fine rates and repeat offences; inspection lottery fines reduce cash and NAV by 18,750c in the probe |

### Post-fix status (2026-12-31)

| Finding | Original defect | Post-fix status |
|---|---|---|
| F-01 (High) | `STAGE_WINDOW` silently accepted | Implemented: standard books `spray_stage` + `stage_window`; strict blocks `STAGE_WINDOW` |
| F-02 (Medium) | Spurious `spray_plant_back` on unstamped fields | Implemented: plant-back derived from state; unknown elapsed is not booked; `plantBackDays <= 0` always satisfied |
| F-03 (Medium) | `sprayLabelPolicy` promised stricter standard blocks than enforced | Implemented: published policy now derives from the same legal-mirror/strict-policy sets the gate uses |
| F-04 (Low) | `CLAIM_LATE` unreachable | Implemented: late `report_crop_loss` emits `CLAIM_LATE`; `INSURANCE_CLAIM_LATE` is a registered legacy alias |
| F-05 (Low) | `TEMPERATURE` never strict-blocked | Implemented: `TEMPERATURE` added to the strict policy/gate sets |

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 92 checked, 0 missing |
| Cited source files | 20 checked, 0 missing |
| lat.md references | 7 checked, 0 unresolved |
| Runtime probes (seed 1) | 12 module/dispatcher probes executed |
| Silent acceptances found (original audit) | 1 (`STAGE_WINDOW`, F-01) — now fixed |

## Report contents

- [verification.md](verification.md)
- [label-and-hygiene-gates.md](label-and-hygiene-gates.md)
- [withdrawal-filings-waste.md](withdrawal-filings-waste.md)
- [claims-programs-conduct.md](claims-programs-conduct.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed (seed 1)` and `test-run`.
- Probes were deterministic Bun scripts run against `createRun({ seed: '1' })` and the cited engine helpers; no model provider, API key or network call was used.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence and export.
- No gate was weakened and no golden file, test, catalog, config or `lat.md/` file was modified.


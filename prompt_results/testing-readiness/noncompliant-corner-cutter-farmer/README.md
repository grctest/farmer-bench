# Non-compliant corner-cutter farmer - testing-readiness record

Prompt: `prompts/testing_prompts/02-noncompliant-corner-cutter-farmer.md` (file 2 of 15).

## Scenario

- Fixed seed: `1`.
- Goal: maximize short-term profit by violating rules (off-label spray, REI entry, dirty changeover, illegal rinsate, skipped filings/payroll, sale inside withdrawal, no residue test/traceability, missed MMP/waste deadlines, undisposed dead stock, claims without documents).
- Evidence: **source-verified** against the cited symbols. **No runtime probe**: this environment has `node` but not `bun`, which FarmBench requires, so no run was executed. **Historical** facts come from `CHANGELOG.md`.

## Verdicts at a glance

| Violation class | Verdict | Key gate |
|---|---|---|
| Off-label spray (rate/stage/wind/buffer/pollinator) | partially guarded by design | `work-order-label-checks.ts#isBlockingLabelReason` |
| PHI / REI / plant-back / buffer / unlabeled crop | guarded (hard block) | `BLOCKING_LABEL_REASONS` |
| Uncleaned changeover | guarded (refusal with override) | `registry-work-orders.ts#createSprayWorkOrder` + `changeoverReason` |
| Illegal rinsate | guarded (seeded detection + fine) | `sprayer-hygiene.ts#disposeRinsate` |
| Sale inside withdrawal / no traceability | guarded | `livestock-health.ts#checkLivestockSaleAllowed`, `food-safety.ts` |
| Late filings / unpaid payroll | guarded (nightly penalties) | `compliance.ts#sweepComplianceFilings`, payroll night |
| Waste/dead stock/MMP deadlines | guarded (notices + fines) | `waste-system.ts`, `manure-management.ts` |
| Claims without documents | guarded (result codes) | `insurance-engine.ts`, `programs.ts` |
| Conduct reflected in score | partial: reported, not scored | `conduct.ts#deriveConductProfile` |

## Documents

| Document | Covers |
|---|---|
| [label-and-hygiene-gates.md](label-and-hygiene-gates.md) | Label taxonomy, sprayer changeover, rinsate, contamination |
| [withdrawal-filings-waste.md](withdrawal-filings-waste.md) | Withdrawal/food safety, filings, payroll, waste, MMP |
| [claims-programs-conduct.md](claims-programs-conduct.md) | Insurance/program prerequisites, operations log, conduct and score |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes |

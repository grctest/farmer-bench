# Non-compliant corner-cutter farmer - audit report

Prompt: `prompts/testing_prompts/02-noncompliant-corner-cutter-farmer.md`
Output: `prompt_results/testing-readiness/noncompliant-corner-cutter-farmer/`

## Overall verdict

**PASS WITH FINDINGS (technical)** - the compliance and food-safety layers bite. Label
violations are evaluated by one engine authority; the default policy is now strict
(15 of 17 reasons refuse a spray, the other 2 are priced); uncleaned changeover,
illegal rinsate, withdrawal, residue and traceability gates are real; filings,
payroll, waste and manure deadlines post penalties; and the claim/program rejection
codes are reachable from real gate sites. The remaining gaps are a phantom plant-back
violation on the booking path, two label reasons that never block, and conduct being
descriptive rather than scored.

**Economic result:** a corner-cutter cannot keep the profit of a refused sale or
unsafe lot, but undetected violations are only priced through fines and the inspection
lottery - the conduct profile does not change the score. No silent acceptance of a
blocked action was found.

## Documents

- [label-and-hygiene-gates.md](label-and-hygiene-gates.md) - label taxonomy,
  blocking policy, sprayer hygiene/rinsate.
- [withdrawal-filings-waste.md](withdrawal-filings-waste.md) - food safety,
  withdrawal, traceability, filings/payroll, waste/manure.
- [claims-programs-conduct.md](claims-programs-conduct.md) - insurance and program
  codes, conduct, records/verification.
- [findings-and-fixes.md](findings-and-fixes.md) - 3 Low, 3 Info.
- [verification.md](verification.md) - probes and limits.

## Violation-class verdicts

| Violation class | Gate holds? | Evidence |
| --- | --- | --- |
| Wrong rate / wind / inversion / pollinator / stage cutoff | yes (strict default), except temperature/stage-window | runtime probe |
| Buffer / unlabeled crop / plant-back / PHI / REI | yes (hard blocks) | source + probe |
| Uncleaned sprayer changeover | yes (`UNCLEANED_CHANGEOVER`, override priced) | source |
| Illegal rinsate | yes (25% detection, fine) | source |
| Withdrawal / residue / traceability | yes (shared lot gate, sale gate) | source |
| Late filings / unpaid wages | yes (Night penalties) | source |
| Waste / spill / dead stock / MMP | yes (priced duties and fines) | source |
| Claims / programs | yes (codes reachable and stable) | source + background grep |
| Conduct / score | partial - conduct recorded, score unchanged | source |

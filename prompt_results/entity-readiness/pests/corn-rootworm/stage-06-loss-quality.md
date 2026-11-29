# Stage 6: Crop loss and quality — `corn_rootworm`

Verdict: **Partially functional (loss not settled)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| host loss factor | `agronomy.ts#fieldPestQuality:596-633` | source-verified | WARN — fixed floor |
| `settledValueFactor` consumes disease/quality | `crop-completion-harvest.ts:1037-1048` | source-verified | PASS |
| `pestEconomics` is advisory record | `pests.ts:423-442`; `crop-completion-harvest.ts:1072-1079` | source-verified | WARN — V-05 |
| grade persists on lot | `crop-completion-harvest.ts:1080-1109` | source-verified | PASS |

**Trace/analysis:** insect hosts use the fixed 0.55/0.30 floor in `fieldPestQuality` (`agronomy.ts:596-633`); the corn/corn_early insect band never multiplies `settledValueFactor`. `pestSettlementEconomics` books the 25% loss into `lot.pestEconomics` only (V-05). A severe outbreak therefore does not visibly lower grade/bushels for rootworm from the profile band. No runtime probe.

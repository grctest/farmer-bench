# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | repeated same-mode passes; repeat unclean changeover; leave product in storage |
| Engine | `application-constraints.ts#resistanceStampAfterPass`, `#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`, `#crossFieldResistanceUplift`; `sprayer-hygiene.ts#recordContamination` (0.06-0.14 per hit, cap 0.2), `#storageEfficacyFactor` (floor 0.5), `#contaminationFactor`; `agronomy-spray-efficacy.ts#sprayEfficacyForField` (haircut capped 0.5). |
| Clamps | contamination cap 0.2; storage efficacy floor 0.5; efficacy haircut cap 0.5; resistance persisted 0..1 (invariant `assertFieldChemicalState`). |
| Persistence | resistance/carryover/contamination survive the season. |
| Observation | field resistance readout, alerts. |
| Recovery | machine cleanout, mode rotation, storage rotation. |
| Buyer/disposal gate | residue refusal. |
| Ledger/NAV | cleanout 4,000c; legal rinsate 1,500c; illegal fine 25,000c on a 0.25 draw. |
| Exact source symbol | `sprayer-hygiene.ts#recordContamination`; `application-constraints.ts#resistanceStampAfterPass` |
| Evidence class | source-verified |

**Verdict: PASS.**

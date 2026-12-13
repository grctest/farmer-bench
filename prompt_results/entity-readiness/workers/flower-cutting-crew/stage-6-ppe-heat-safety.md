# Stage 6 - PPE, heat and safety

Question: are `PPE_PROFILES`, `usablePPEQuantity`, `ppeHazardFactor`, `buyPPE`, `heatInjuryFactor` and the labour filings live, with real consequences and a real purchase handler? Is a cosmetic PPE notice a High finding?

## Verdict

Partially functional. PPE and filings are real engine authorities with handlers and Night consequences, and flower-specific `cut_gloves` exists. The defect is that the flower cut's own PPE gate is bypassed by the completion fallback, and the cut has no synchronous heat/injury roll.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| PPE profile table | `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES` (132-164), includes `cut_gloves` 2,800c / hazard 0.6 | source-verified | Pass |
| Coverage allocation | `labour-compliance.ts#usablePPEQuantity` (172-175): one unit per employed hand | source-verified | Pass |
| Hazard factor | `labour-compliance.ts#ppeHazardFactor` (184-204) | source-verified | Pass |
| Flower PPE gate | `labour-compliance.ts#flowerCutPPEStocked` (222-228), checked in `postFlowerCutLabour` (265-270) | source-verified | Pass |
| PPE purchase handler | `buy_ppe` tool -> `labour-compliance.ts#buyPPE` | source-verified | Pass |
| PPE changes injury outcomes | `safetyIncidentRate` uses `ppeHazardFactor` in the Night pass (`labor-system.ts:797-810`) | source-verified | Pass (Night only) |
| Heat factor | `src/farmbench/engine/safety-system.ts#heatInjuryFactor` consumed by the Night pass | source-verified | Pass (Night only) |
| Cut-time consequence | none in `postFlowerCutLabour` | source-verified | **Fail - FCC-04** |
| PPE gate cannot be bypassed | `crop-completion.ts` fallback runs when no posting exists, including when PPE is missing | source-verified | **Fail - FCC-03 (PPE bypass)** |
| Filings | `labour-compliance.ts#LABOUR_FILING_IDS` (20-24), `#fileLabourFiling`, `#advanceLabourComplianceNight`; tool `file_labour_compliance`; penalties once per year with a bounded follow-up | source-verified | Pass |
| Filings observable | `get_labour_compliance_status`; observation labour compliance view (`observe-views.ts:5171`) | source-verified | Pass |

## Trace

`buy_ppe` stocks PPE lines; `usablePPEQuantity` allocates at most one unit per employed hand; `ppeHazardFactor` scales the Night injury rate. The flower cut checks `flowerCutPPEStocked` before posting - but if that check fails, `postFlowerCutLabour` returns a reason with no posting, and `applyFlowerHarvestCompletion` then books a cash labour charge and completes the cut anyway. So the PPE gate is non-authoritative for the cut that matters. Labour filings are a separate, fully wired loop: `file_labour_compliance` records a filing, `advanceLabourComplianceNight` charges bounded penalties, and status is observable.

## Findings

- **FCC-03 (High)** - PPE/crew refusal is discarded at completion.
- **FCC-04 (Medium)** - no synchronous heat/injury roll on the cut.

See [findings-and-fixes.md](./findings-and-fixes.md).

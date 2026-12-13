# Stage 4 - PPE

Source-only: no probe. Claims **source-verified**.

Tool: `buy_ppe` (`compliance.ts:955`, compliance domain, `M/A/E`) -> `src/farmbench/engine/labour-compliance.ts#buyPPE`.

| Check | Source-verified behaviour |
| --- | --- |
| PPE ids | `respirator`, `gloves`, `goggles`, `hearing`, `applicator_respirator`, `cut_gloves`, `fall_harness` (`PPE_PROFILES`). |
| Integer quantity | `Number.isSafeInteger(quantity) && quantity >= 1` else `VALIDATION_ERROR`. |
| Stock caps | Cap is on distinct lines (`MAX_PPE_LINES` 12), not units; merging into an existing line is allowed at the cap. |
| Cash posting | `costCents = unit cost x quantity`; `INSUFFICIENT_FUNDS` guard; posts `equipment` debit / `cash` credit; cash re-derived from the ledger. |
| Hazard-factor composition | `ppeHazardFactor`: takes the strongest line (lowest hazard factor) and scales it by `min(1, allocated/heads)` where `allocated = min(quantity, max(1, employed hands))`; lines do not multiply together. |
| Measurable injury-roll change | `labor-system.ts#rollInjury` passes `ppeStatus(state).factor` into `ergonomicInjuryRate` and `safetyIncidentRate`; machinery breakdown also multiplies `ppeHazardFactor` (`machinery-system.ts:441-442`); spray activation requires `applicator_respirator` (`registry-work-order-activation.ts:493`). |
| Quantity beyond presence | Yes up to one unit per employed hand; beyond that no effect, and a second weaker line adds nothing while a stronger one covers the crew (LC-5). |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass (`ppeAllocation`), Settled pass, Repeatable pass.

Stage verdict: **fully functional** with the line-composition caveat (LC-5).

# Stage 5 — Tillage and rotation (weed-program farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`set_tillage_system`, `start_work_order operation=till`, `plant_field`: policy conflicts, residue/erosion/compaction effects, rotation history writes, diversity/penalty calculations, weed-pressure feedback into quality.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Tillage policy and planting tools registered once. | source-verified |
| Reachable | `tillageSystemForbids:98` gates conflicting operations. | source-verified |
| Executed | `tillagePolicySettlement:144` posts effects; `plant_field` writes rotation history. | source-verified |
| Effective | `rotationAcceptance:107`, `plantingRotationQuality:567`, `rotationWeedPressure:1388`, `refinedRotationQualityFactor:582` reach quality. | source-verified |
| Observable/recoverable | Field status discloses policy/rotation and enabling tools. | source-verified |
| Settled/durable | Rotation history persists across years; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Settlement applies once per policy decision; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `set_tillage_system`, `start_work_order(operation=till)`, `plant_field`.
- **Registration/availability:** field-work/planting registry; `TOOL_REGISTRY:579`.
- **Handler:** tillage/planting handlers.
- **Engine mutation:** `tillage-policy.ts#tillageSystemForbids:98`, `#tillagePolicySettlement:144`; `field-history.ts#rotationAcceptance:107`, `#plantingRotationQuality:567`.
- **Scheduler/Night caller:** till completion via `crop-operations.ts#applyFieldOperationCompletion:1208`.
- **Persisted state/invariants:** field history; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** policy settlement through `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/engine/tillage-policy.ts:98,144`; `src/farmbench/engine/field-history.ts:107,567`; `src/farmbench/engine/crop-quality.ts:582,1388`.

## Positive path
Adopt a conservation system and plant a diverse rotation; assert erosion/residue benefits and quality uplift.

## Negative / guard path
Attempt a forbidden operation under the policy; assert rejection with an enabling tool and no mutation.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`. Historical stage analysis above is retained; no runtime probe was run.

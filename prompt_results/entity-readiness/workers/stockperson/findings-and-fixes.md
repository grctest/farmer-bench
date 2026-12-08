# Findings and fixes - stockperson

All findings are **source-verified** in the current tree.

## SP-01 - The stockperson specialty gates only a subset of the advertised duties

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** gated paths: `src/farmbench/engine/workforce.ts:113-123`,
  `src/farmbench/tools/registry/herd-work.ts:110-126`,
  `src/farmbench/tools/registry/herd-health.ts:74-90`.
  Ungated paths: `src/farmbench/tools/livestock/registry-livestock-sales.ts:1551-1593`
  (`quarantine_herd` has no operator or specialty check),
  `src/farmbench/engine/care.ts:128-133` (`dispose` has no `SPECIALTY_FOR_CARE_TASK` entry),
  `src/farmbench/engine/routine-husbandry.ts:236-243` (non-invasive procedures check skill only).
- **Why it matters:** the prompt's stockperson persona is responsible for quarantine, movement,
  deadstock disposal and biosecurity, but a worker with no stockperson specialty can perform
  several of them (or they bypass labour entirely). The specialty is meaningful for care tasks,
  herd-work sessions and diagnostics, not for the whole advertised duty set. An agent cannot rely
  on "stockperson" as the authority for stock handling.
- Re-verified: `src/farmbench/tools/livestock/registry-livestock-sales.ts:1551-1593` (`quarantineHerd` reads no operator/specialty), `src/farmbench/engine/care.ts:128-133` (`dispose` has no `SPECIALTY_FOR_CARE_TASK` entry), `src/farmbench/engine/routine-husbandry.ts:236-243` (non-invasive procedures check skill only) (source-verified).
- **Exact fix:** route quarantine/disposal/non-invasive procedure handlers through
  `stockOperatorQualified` (or an explicit documented owner exemption), or narrow the published
  specialty description to the duties it actually governs.
- **Positive regression:** a non-stockperson hired hand is refused `quarantine_herd` and
  `husbandry_task task=dispose` with `OPERATOR_NOT_QUALIFIED` and `enablingTool: manage_workforce`.
- **Negative regression:** a stockperson at skill 0.5 completes a drench session, and the owner
  remains exempt.

## SP-02 - Invasive procedures accept a certificate instead of requiring the stockperson specialty

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/routine-husbandry.ts:164-180` (`routineProcedureQualified`
  returns true on `livestock_safety` cert **or** stockperson specialty) versus
  `:144-162` (`stockOperatorQualified` requires the specialty).
- **Why it matters:** dehorn/castrate are the most invasive routine procedures, yet a hand with the
  safety certificate but no stockperson specialty passes, while less invasive herd-work sessions
  refuse a non-specialist. The qualification rule is inconsistent across stock paths.
- Re-verified: `src/farmbench/engine/routine-husbandry.ts:144-162` (`stockOperatorQualified` requires the specialty) versus `:164-180` (`routineProcedureQualified` accepts the safety cert OR the specialty) (source-verified).
- **Exact fix:** require the specialty for invasive procedures as well (optionally the safety cert
  in addition), or document the certificate as an intentional alternative on every path.
- **Positive regression:** a certified but unspecialised hand is refused a castrate unless policy
  explicitly allows cert-only.
- **Negative regression:** a stockperson with the cert still passes.

## SP-03 - No PPE/biosecurity gate on deadstock disposal or vet duties

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/animal-care.ts:669-796` (dispose handler reads no PPE),
  `src/farmbench/engine/labour-compliance.ts:216` (`ppeStatus`) consumed only by
  `registry-work-order-activation.ts:498-523` and `tools/registry/labor.ts:252-257`.
- Citation correction (enhancement pass): the last two paths are stale. The work-order PPE gates now live at `src/farmbench/tools/registry-work-order-activation.ts:494-528` (`PPE_REQUIRED` for machine work and for spray, `enablingTool: 'buy_ppe'`); the flower-cut PPE gate is `src/farmbench/engine/labor.ts:252-257` via `flowerCutPPEStocked` (`src/farmbench/engine/labour-compliance.ts:207-213`). `ppeStatus` is consumed at `src/farmbench/engine/labor-system.ts:229`, `src/farmbench/tools/registry/compliance.ts:940` and `src/farmbench/tools/registry/labor.ts:2066`, not at `:252-257`. The core claim (no PPE/biosecurity gate on `dispose` or `vet`) is unchanged (source-verified).
- **Why it matters:** handling dead stock and vet work are biohazard exposures, but the PPE gate exists only for spray application and flower cutting. A farm with no gloves/PPE can dispose of carcasses with no refusal, while a flower cut is blocked for `cut_gloves`. That is an inconsistent safety surface for the stockperson.
- **Exact fix:** require the relevant PPE allocation (or at least publish a warning) for `dispose` and `vet` care tasks, reusing `ppeStatus` and `PPE_REQUIRED`/`buy_ppe`.
- **Positive regression:** with no PPE stock, `husbandry_task task=dispose` is refused `PPE_REQUIRED` with `enablingTool: buy_ppe`.
- **Negative regression:** with PPE stocked, disposal proceeds and posts its normal renderer/compost cost.

## Enhancement pass summary

- SP-01: Confirmed (Medium) - `registry-livestock-sales.ts:1551-1593`, `care.ts:128-133`, `routine-husbandry.ts:236-243`.
- SP-02: Confirmed (Low) - `routine-husbandry.ts:144-180`.
- SP-03: Corrected (Low, citations only) - `tools/registry-work-order-activation.ts:494-528`, `engine/labor.ts:252-257`, `ppeStatus` consumers at `labor-system.ts:229`/`compliance.ts:940`/`labor.ts:2066`.
- No new stockperson-entity defect was established.

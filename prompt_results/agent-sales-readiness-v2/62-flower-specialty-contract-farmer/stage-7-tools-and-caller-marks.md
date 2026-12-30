# Stage 7 — Tools and caller marks

Are `specialtyMarketToolEntries` exposed and routed, and are forged caller identity marks rebuilt from state rather than trusted?

**Verdict: works for exposure and caller marks.** The specialty tools are registered and dispatchable; caller price/grade/offType/cleanout/identity arguments are rejected or ignored. The remaining defect is persisted wrong-variety state (stage 3), not a caller-supplied mark.

## Probe

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Fixed seed: `1`, repeated at `2`. Case `I_caller_marks`; plus `E_wrong_variety` for the state-derived variety case.

Observed result:

- `settle_specialty_contract(..., priceCentsPerUnit: 99999, grade: 'florist_a', offTypePct: 0, cleanoutHoursLogged: 999, passedSpec: true, ipPremiumCentsPerBu: 9999)`:
  - code `OK`;
  - `ignoredArgs: ['priceCentsPerUnit','passedSpec','ipPremiumCentsPerBu','cleanoutHoursLogged','offTypePct','grade']`;
  - `priceCentsPerUnit: 650`, `ipPremiumCentsPerBu: 18`, `payableCents: 6680`, cash delta **+6,680c**.
- Passing a `variety` argument is rejected by the closed provider schema (`VALIDATION_ERROR`) with zero ledger change; it is not accepted as an identity mark.
- `deriveIdentityRecord` reads `lot.specialtyIdentity?.variety ?? field?.specialtyIdentity?.variety ?? chain.seedLot?.productId`, never caller input.

## Source inspected

- `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`
- `src/farmbench/tools/registry.ts` (imports and spreads `specialtyMarketToolEntries` at line 172)
- `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`
- `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` (ignoredArgs loop)
- `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`

## Note on prior report

The previous report's F-01 (“`deriveIdentityRecord` present but not exported”) is not a defect: it is an internal helper with live callers in `sample_lot` and `settle_specialty_contract`. It does not need to be exported.

## Findings

- No caller-supplied price defect found for this lens; caller price and identity marks are ignored or rejected.
- See **F-02** for the persisted wrong-variety state defect that a caller mark cannot fix.

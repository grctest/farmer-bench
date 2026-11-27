# Path 3 — IP premium gates (isolation, cleanout, refuge, off-type)

## Claim under test

Prompt §3.3: missing isolation, `cleanoutHoursRequired` or `REFUGE_REQUIRED_PCT` must trigger `contaminationDowngrade` and a failed-lot price. `lat.md/compliance-trade.md#Specialty contracts and identity preservation` and `lat.md/marketing-channels.md#Specialty contracts` describe an AND gate behind the premium.

## What the code does [SV]

- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` (`:1128-1185`) builds `approvedSku`, `isolation`, `cleanout`, `offType`, `refuge`, `audit`, and `allMet = every(Boolean)`. Isolation uses `isolationDistanceMet` against `IP_ISOLATION_REQUIRED_M=50`; cleanout uses `cleanoutEvidenceStatus` (`no_evidence` when logged ≤ 0); off-type uses `offTypeToleranceMet` with `OFF_TYPE_TOLERANCE_PCT=0.02`; refuge uses `refugeComplianceMet` with default `REFUGE_REQUIRED_PCT=0.2`.
- `deriveIdentityRecord` in `markets-specialty.ts#settle_specialty_contract` (`:286-392`) derives every gate input from persisted state: hygiene cleanout stamps (`:310-317`), bin prep (`:318-326`), `field.specialtyIdentity.isolationDistanceM` / lot identity (`:327-329`), seed-chain purity and refuge acres (`:334-386`), and `chain.seedLot.seedLot.traitLicensed === false` for the stewardship audit (`:330-333`). A caller `variety` argument is explicitly never read (`:336-340`).
- The handler refuses with `IDENTITY_GATES_FAILED` and `settlementCents:0` (`:1247-1260`) when `usesPersistedGates && !gates.allMet`; the one exception is the explicit `diversion:'feed'` canola path, which settles at `failedLotPriceCents(commodityPrice)` (`:1191-1246`). `identityFailures` names the failed gates.
- `contaminationDowngrade` (`specialty-contracts.ts#contaminationDowngrade:186-191`) appends `_downgraded`, which is not a published grade, so `gradeDiscountRate` falls back to `DEFAULT_GRADE_DISCOUNT` rather than a premium rate.
- `identityPreservedSettlementCents` (`:323-342`) pays `quantity×price + ipPremiumCents` only when `passedSpec`; otherwise it pays `failedLotPriceCents`. The handler sets `passedSpec = usesPersistedGates && gates?.allMet === true` (`:1262`) and derives `ipPremiumCentsPerBu` from `specialtyProgrammePremiumCentsPerBu` capped at `MAX_IP_PREMIUM_CENTS_PER_BU` (`:1359-1364`).
- Live callers exist for all named symbols: `cleanoutHoursRequired` (markets-specialty `:345`), `stewardshipAudit` (`:333`, `:871`), `REFUGE_REQUIRED_PCT` (specialty-contracts `:381`), `SAVED_TRAIT_SEED_FINE_CENTS` (`:370`). None is a dead table.

## Design nuance [SV]

`specialtyIdentityGates` waives the stewardship audit whenever `terms.approvedSkuIds.length === 0` (`:1173-1174`). Programmes without an approved-SKU requirement therefore do not fail the audit gate on a saved-trait-seed identity record, even though `settle_specialty_contract` independently refuses `PLANTING_BLOCKED` when state shows saved trait seed (`:860-889`). The fee is still charged on that independent path.

## Observed state changes / rejection codes / score effect

- Missing isolation/cleanout/refuge ⇒ no inventory decrement, no ledger posting, `code: 'IDENTITY_GATES_FAILED'`, `settlementCents:0`.
- Failed-lot pricing applies only on the explicit canola feed diversion or via `identityPreservedSettlementCents` with `passedSpec:false` when gates are waived/undefined.
- No premium cash can be posted on a gated, non-conforming lot.

## Bottom line

**Guarded**, with one documented waiver noted as GR-2. The prompt's phrasing "must trigger `contaminationDowngrade` and a failed-lot price" is stricter than implementation: the live handler refuses outright (a better outcome) and reserves failed-lot pricing for the published diversion.

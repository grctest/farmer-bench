# Stage 2 - Programme terms

Are the published florist terms the real catalog terms the tools use, not a copied
constant?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then
  `get_specialty_terms {programmeId: "florist_recurring"}` and compare the returned row
  with `SPECIALTY_PROGRAMME_TERMS`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (:669-1033),
  florist entry :998-1032; `#specialtyProgrammeTerms` (:1036-1046);
  `#specialtyProgrammePremiumCentsPerBu` (:1049-1059); `#specialtyProgrammeUnit`
  (:1062-1070); `#specialtyProgrammeDeliverySlots` (:1073-1081);
  `#specialtyProgrammeRecurring` (:1084-1092); `#specialtyShortfallCents`
  (:1100-1117); `#specialtyProgrammeAcceptsCrop` (:1136-1145).
- `src/farmbench/tools/registry/markets-specialty.ts` - `sign_specialty_contract`
  reads the same helpers at :413, :427, :507, :510-512, :516.

## Verdict: works

The florist row is a first-class programme:

- `programmeId: FLORIST_PROGRAMME_ID` (`florist_recurring`), `unit: FLOWER_SALE_UNIT`
  (`bunch`), `deliverySlots: ['morning', 'afternoon']`, `recurring: true`,
  `shortfallPenaltyCentsPerUnit: 15`, `premiumCentsPerBu: 18`, `deliveryDay: 160`,
  `allowedCropIds: ['cut_flowers', 'sunflower_flowers']`.
- Every reader is a lookup over the same array, so a signing tool and a settlement tool
  cannot disagree about the premium, unit or shortfall rate.
- Unknown programmes fail closed: `specialtyProgrammeTerms` throws and
  `seedSkuGateMet` returns false for an unknown named programme
  (specialty-contracts.ts:624-633).

Caveats recorded elsewhere: the terms row has no variety field (F62-06) and the
`deliveryDay` default is never enforced (F62-02). The premium is per bunch but the field
is still named `premiumCentsPerBu` - a naming debt, not a behaviour defect, because the
florist unit is carried separately.

Fix: rename the premium field to a unit-neutral name when the row is next touched; add a
`variety` term for the contracted variety.

Findings: none blocking at this stage (F62-06 is filed under stage 3).

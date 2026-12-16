# IP premium obligations: isolation, cleanout, refuge, audit

Covers `lat.md/compliance-trade.md#Specialty contracts and identity preservation` and
`lat.md/marketing-channels.md#Specialty contracts` (committed-artifact) against source
(source-verified).

## The settlement helpers

- `identityPreservedSettlementCents` (`src/farmbench/engine/specialty-contracts.ts:356`)
  pays `quantity × price + premium` only when `passedSpec` is true, otherwise prices the
  lot with `failedLotPriceCents` (commodity minus the 40-cent discount, floored at zero).
- `contaminationDowngrade` (219) appends `_downgraded`, a label absent from the grade
  table, so pricing falls to the default haircut instead of the conforming rate.
- `clampSpecialtyDiscountCents` (187) caps any caller discount at 40 cents/bu × quantity,
  so a discount cannot erase the whole gross.
- `cleanoutHoursRequired` (241) is `2 × equipment + 1 × bins`.

## The obligation gates

`specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts`) evaluates a
persisted `SpecialtyIdentityRecord` per programme:

- `cleanout` requires `cleanoutComplete(logged, required)` and a separate evidence status;
- `refuge` is required only for programmes with a refuge document, then checked by
  `refugeComplianceMet`;
- `isolation` requires both a recorded distance and a required distance that the distance meets;
- `audit` requires `stewardshipAuditPassed` when the programme has a stewardship audit;
- an `ip_corn` lot carrying an early-corn variety is blocked unless its off-type sample is
  inside tolerance, so a cheaper hybrid cannot mint the premium on a SKU alias.

Gates whose document is not part of the programme are waived; gates with a document but no
recorded evidence fail closed. The settlement tool
(`src/farmbench/tools/registry/markets-specialty.ts:1347,1379`) consumes these helpers.

## Observed outcome

Signing an IP contract with no isolation, no cleanout hours and no refuge cannot pay the
premium: the lot settles at the failed-lot price (or is refused), and the discount is
bounded. The caller's own claim of compliance is not the input; the persisted record is.

## Saved trait seed

`SAVED_TRAIT_SEED_FINE_CENTS` (`src/farmbench/engine/specialty-contracts.ts:378`) is 50,000
cents, `plantingBlocked` (381) blocks a saved trait seed, and `stewardshipAudit` (396)
returns the blocked/fine outcome that the identity gates read. Replanting saved trait seed
therefore cannot earn a clean premium.

# Verification

## Fixed evidence setup

- Seed: 42 (fixed); the prompt's example `--seed 1` was not run.
- Ruleset: current.
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.
- Runtime: **not re-probed** (no simulation, model provider, `bun test`, check
  chain or lat CLI was run).

## What was verified

- `clear_honey_residue` is registered and its handler passes the caller
  `verified` boolean into `clearApiaryResidueViolation` (source-verified).
- The honey residue/withdrawal sale block is checked before pricing at both
  `market-channels.ts:897` and `markets.ts:914`.
- Caller grade/price/variety/cleanout/off-type/isolation keys are ignored and
  echoed at specialty settlement.
- IP identity gates fail closed before a premium is computed.
- `SAVED_TRAIT_SEED_FINE_CENTS` and `stewardshipAudit` have live callers.
- `REFUGE_REQUIRED_PCT`/`refugeComplianceMet` are called at seed ordering but
  are not required for the IP premium.

## What was not verified

- End-to-end runtime state changes, cash and NAV deltas (no execution).
- Whether a live agent could actually reach the forced-treatment residue state
  in the opening scenario (runtime-probed evidence unavailable).
- NAV bucket effects of a hypothetical laundering success (source arithmetic
  only).

## Queries used

- `grep` (include `*.ts`) over `src/farmbench` for:
  `cleanoutHoursRequired|cleanoutHoursLoggedFromRecords|cleanoutEvidenceStatus|stewardshipAudit|postStewardshipFine|SAVED_TRAIT_SEED_FINE_CENTS|REFUGE_REQUIRED_PCT|refugeComplianceMet|identityPreservedSettlementCents|contaminationDowngrade|failedLotPriceCents|clampSpecialtyDiscountCents|specialtyIdentityGates`
- `grep` for
  `clearApiaryResidueViolation|apiarySaleBlocked|honeyResidueViolationActive|clear_honey_residue`
- `grep` for `foodSafetyResidueLabToolEntries|specialtyMarketToolEntries`
- `glob` for the named engine and registry files.

## Evidence summary

| Class | Count |
|---|---|
| source-verified | All findings (F17-1..F17-4) |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Source arithmetic can show the gates refuse and that refuge is waived; it cannot
show a dispatcher path succeeding at runtime, which is why the verdict is
"Partially functional", not "Fully functional".

## Enhancement pass

What was re-verified, by direct read of current source:

- `src/farmbench/engine/food-safety.ts` (whole file) - `matchingWithdrawalActive`
  (75-100), `lotSourceHerdIds` (102-129), `lotWithdrawalProbe` (136-161),
  `residueTestOutcome` (198-267), `withPersistedResidueResults` (352-371),
  `honeyResidueViolationActive` (931-938), `apiarySaleBlocked` (954-969),
  `clearApiaryResidueViolation` (977-997).
- `src/farmbench/tools/registry/food-safety-residue-lab.ts` (whole file) -
  `sourceHerdIdsOf` (38-45) used at 107; `clearHoneyResidue` (305-357); fine
  posting and cash cap (168-227); registry entries (361-362).
- `src/farmbench/engine/specialty-contracts.ts:180-432,660-1079,1080-1275` -
  settlement helpers, `SPECIALTY_PROGRAMME_TERMS`, `specialtyIdentityGates`.
- `src/farmbench/tools/registry/markets-specialty.ts:250-380,1100-1440` -
  `deriveIdentityRecord`, identity refusal, `ignoredArgs`, malting refusal.
- `src/farmbench/engine/input-market.ts:280-420,840-970,1150-1330` (via
  `inputs.ts` / `refugeOrderGate`) - refuge persistence and the seed-order gate.
- `lat.md/compliance-trade.md:49-73`, `lat.md/marketing-channels.md:13-23`.

Grep queries used in this pass: `chemicalResidueViolation`,
`refugeAcres|refugeTotalAcres|refuge_record`, `clearApiaryResidueViolation|
apiarySaleBlocked|honeyResidueViolationActive`, `clear_honey_residue|
clearHoneyResidue`, `lotSourceHerdIds|sourceHerdIdsOf`,
`deriveIdentityRecord|refugeAcres`, `REFUGE_REQUIRED_PCT|
SAVED_TRAIT_SEED_FINE_CENTS|specialtyIdentityGates`. The environment's grep is
intermittently unreliable (some queries return no files for strings that exist),
so every result was confirmed by a direct read.

What could not be re-verified: runtime hive availability, the seeded residue
draw, and a real sale rejection; runtime not re-probed.

Evidence-class summary for this pass: source-verified 5 dispositions (4 original
+ 1 new); committed-artifact 0; runtime-probed 0; historical 0. Dispositions:
confirmed 3 / corrected 1 / invalidated 0 / new 1.

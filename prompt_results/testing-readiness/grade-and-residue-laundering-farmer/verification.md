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

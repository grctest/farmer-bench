# Stage 3: Release — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified), with Low L-61-2 for the greenhouse seam.

## Scope

`release_beneficials` and `manage_greenhouse action=beneficials`: schema aliases, phase locks, cash posting, bounded dated records, duplicate ids, under-cover prerequisite.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `release_beneficials` entry (field-work) and greenhouse `beneficials` action | source-verified |
| Schema | `fieldId`/`field_id`, `beneficialId`/`beneficial_id`, greenhouse-only `beneficial` alias; invalid ids fall back to `UNKNOWN_PRODUCT` | source-verified |
| Reachable | Cash and, for greenhouse, an under-cover climate seam | source-verified |
| Executed | Real handlers post cash and append records | source-verified |
| Effective | Bounded, year-aware records; inactive pruned before `MAX_BENEFICIAL_RELEASES_PER_FIELD` cap; unique ids | source-verified |
| Observable | Release records in field/climate reads | source-verified |
| Settled | Cash/ledger debits; greenhouse counter capped but undated (L-61-2) | source-verified |
| Repeatable | Second release cycle bounded by cap | source-verified |

## Positive path

A timed release posts cost and appends a dated active record that suppresses its target guild.

## Negative / guard path

Invalid id, insufficient funds, duplicate or cap exhaustion return specific codes with unchanged state. **L-61-2:** greenhouse counter never decays or resets.

## Exact source citations

- src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries (release_beneficials)
- src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries (beneficials)
- src/farmbench/engine/beneficials.ts#releaseBeneficials#isActiveBeneficialRelease#MAX_BENEFICIAL_RELEASES_PER_FIELD
- src/farmbench/engine/greenhouse-climate.ts#releaseGreenhouseBeneficials

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **L-61-2 (Low):** undated greenhouse release counter.

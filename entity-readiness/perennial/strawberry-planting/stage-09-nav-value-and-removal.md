# Stage 9 — NAV, value and removal (`strawberry`)

**Verdict: Partially functional.** Arithmetic and single posting hold; salvage claim/basis wrong.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `perennialBlockValueCents = max(1, round(acres × 600,000 × costFactor))` | S | `perennial-blocks.ts#perennialBlockValueCents:174–187` | pass |
| Structure in `computeNav` | S | `scoring.ts#structureNavBasisCents:273`, `#structureWriteDownCents:282`, `:551`, `:667` | pass |
| Undepreciated structure | CA vs S | `lat.md/plan-prompts.md:29`; `finance/household-night.ts#structuresWearNight:14–31` | fail P-04 |
| Removes exactly one structure once | S | `perennial-blocks.ts:599–621`, `:583` | pass |
| Age-based salvage | S | `perennial-blocks.ts:588–592` has no age term; description `registry/perennial-blocks.ts:236` | fail P-04 |
| Salvage = carried NAV basis | S | `machinery.ts#applyStructureConditionWrite:433–445` decays resale; removal pays full cost | fail P-04 |

## Trace

`remove_perennial_block` (order 150.7) → handler `registry/perennial-blocks.ts:237–244` → `removeBlock` clears block, filters `PERENNIAL-<field>`, posts one `cash` debit / `equipment` credit at full profile cost, refreshes cash → no Night → status reports profile-based salvage → NAV carried decayed resale, so removal can inject cash above removed NAV → ledger balance and structure uniqueness hold. Second removal returns `NO_PERENNIAL_BLOCK`. Note the harvested FRUIT lot is not consumed by removal; it remains in inventory but cannot be sold (P-01).

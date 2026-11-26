# Stage 9 — NAV, value and removal (`grape`)

**Verdict: Partially functional.** Value arithmetic and single posting hold; salvage claim and basis are wrong.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `perennialBlockValueCents = max(1, round(acres × 2,200,000 × costFactor))` | S | `perennial-blocks.ts#perennialBlockValueCents:174–187` | pass |
| Structure contributes to `computeNav` | S | `scoring.ts#structureNavBasisCents:273`, `#structureWriteDownCents:282`, `:551`, `:667` | pass |
| Structure undepreciated | CA vs S | `lat.md/plan-prompts.md:29`; `finance/household-night.ts#structuresWearNight:14–31` | fail P-04 |
| Removes exactly `PERENNIAL-<fieldId>` once | S | `perennial-blocks.ts:599–621`, `:583` | pass |
| Salvage age-based | S | `perennial-blocks.ts:588–592` calls value helper with no age term; tool description `registry/perennial-blocks.ts:236` claims age-based | fail P-04 |
| Salvage equals carried NAV basis | S | `applyStructureConditionWrite` (`machinery.ts:433–445`) decays resale; removal pays full profile cost | fail P-04 |

## Trace

`remove_perennial_block` (order 150.7) → handler `registry/perennial-blocks.ts:237–244` → `removeBlock` clears the block, filters one structure, posts one `cash` debit / `equipment` credit at full profile cost, refreshes cash → no scheduler/Night → `get_perennial_status` reports the same misleading profile-based salvage → NAV carried the decayed structure resale, so removal can inject cash above removed NAV → ledger balance and structure uniqueness invariants hold. Second removal returns `NO_PERENNIAL_BLOCK`.

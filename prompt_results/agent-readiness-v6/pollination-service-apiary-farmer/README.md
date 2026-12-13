# Pollination-service apiary (colonies rented out, no honey) - audit (v6)

Prompt: `prompts/scenario-prompts/100-pollination-service-apiary-farmer.md`

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified
farm", horizon 365 days. **Runtime not re-probed** (no dispatcher probe authorized).
Claims are **source-verified** unless marked otherwise.

## Overall verdict

**Partially functional.**

- **Technical support: functional with one Low trap.** `manage_bees` routes
  `offers`/`accept_contract`/`cancel_contract`/`inspect_contracts` to
  `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`
  (`src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool`); colonies reserved by an
  accepted contract are excluded from the honey pool
  (`src/farmbench/engine/bees.ts#activePollinationContractColonyIds`) but credited to
  the contracted field (`#rentedHivesForField`); the fee is the calibrated engine
  price with only a seed-derived bid factor; settlement is once-keyed by Night with
  the correct rent-out direction. The trap: a calendar-fallback offer carries no
  field, so an accepted contract cannot record delivery unless the agent manually
  seams a flowering colony to a field (PS-01).
- **Economic viability: not established.** No fixed-seed pollination-only run exists
  or was executed; rental fee versus honey forgone and colony carrying cost is not
  reconciled anywhere.

## Index

| Document | Contents |
|---|---|
| `01-contract-exposure.md` | Stage 1 - public contract actions and schema |
| `02-colony-reservation.md` | Stage 2 - reservation, seams, release |
| `03-fee-authority.md` | Stage 3 - fee and settlement authority |
| `04-yield-contribution.md` | Stage 4 - pollination yield and booked-field credit |
| `05-recurrence-invariants.md` | Stage 5 - recurrence, once-keys, invariants |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regressions |
| `verification.md` | Fixed setup, verified / not verified, queries, environment |

## Finding counts

Critical 0 - High 0 - Medium 0 - Low 1

## Prior finding IDs re-checked

- F100-01: **resolved** - rent-out settlement posts `cash` debit / `custom_work`
  credit and syncs cash (`src/farmbench/engine/bees.ts` settlement loop); booking
  fee, `settlementDueDay` and `fieldId` on seams are present.
- F100-02: **resolved in current source** - `cancel_contract` IS in the
  `invokeApiaryTool` routing set (`src/farmbench/tools/livestock/apiary.ts`), and
  `manageApiaryContracts` implements it with a once-keyed deposit refund and seam
  release. The prompt's "still open" note is stale.

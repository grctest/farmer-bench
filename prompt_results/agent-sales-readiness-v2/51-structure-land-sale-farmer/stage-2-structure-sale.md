# Stage 2 - Structure sale

Question: search the dispatcher for a dedicated structure sale tool; record whether none exists and what that blocks.

## What works

- A dedicated tool **does exist**: `sell_structure` (`src/farmbench/tools/registry/structures.ts:176-345`), part of `structuresToolEntries` (`structures.ts:172`) spread into the registry (`src/farmbench/tools/registry.ts:100,143`).
- It is functional, not a stub:
  - Requires a structure id, rejects unknown ids (`UNKNOWN_STRUCTURE`).
  - Blocks an in-use structure (`PRECONDITION_FAILED` with `enablingTool: manage_storage`, `structureInUse`, `structures.ts:150-165,205-220`).
  - Blocks pledged collateral (`SALE_REQUIRES_LIEN_RELEASE`, `structures.ts:221-235`).
  - Prices `structureResaleValueAtCondition(structure)` from the stable full-condition basis (`structures.ts:158-170`; `src/farmbench/engine/machinery.ts:554-568`).
  - Settles via `auctionSettlement` (3% commission + `AUCTION_TRANSPORT_CENTS`) and posts a balanced `cash`/`structures`/`other_income`/`losses` entry (`structures.ts:236-300`).
  - Removes the structure and clears dependent seams: herd `housingId`, machine `layUpStructureId`, and protected-structure seams (`structures.ts:300-345`).
- The observation structures slice has a resale value and condition to plan from.

## What is broken or missing

- The sale's `bookValueCents` is set to the same gross quote the sale prices from (`structures.ts:242-246`), so `gainCents` is always zero and `lossCents` is always exactly the commission+transport. A structure that appreciated over its recorded cost never books a gain, and the `structures` ledger account is credited by the quote rather than by its recorded basis. See FB-51-02.

## Fix

See FB-51-02.

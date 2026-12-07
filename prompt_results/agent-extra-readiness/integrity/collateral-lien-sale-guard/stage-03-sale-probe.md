# Stage 3 - Sale probe

Attempt to sell a pledged asset through a market tool: is the sale blocked?

## Evidence matrix

| Outlet | Guard present | Evidence | Class |
| --- | --- | --- | --- |
| Grain spot / futures / contracts | Yes | `src/farmbench/tools/registry/markets.ts:695` | source-verified |
| Elevator / market channels | Yes | `src/farmbench/tools/registry/market-channels.ts:742` | source-verified |
| Machinery | Yes | `src/farmbench/tools/registry/machinery.ts:1471` | source-verified |
| Machinery auction | Yes | `src/farmbench/tools/registry/machinery-auction.ts:177`, `:412` | source-verified |
| Structures | Yes | `src/farmbench/tools/registry/structures.ts:176` | source-verified |
| Leases | Yes | `src/farmbench/tools/registry/leases.ts:1008` | source-verified |
| Manure | Yes | `src/farmbench/tools/registry/manure.ts:86` | source-verified |
| Diversification / energy | Yes | `src/farmbench/tools/registry/diversification.ts:89` | source-verified |
| Marketing contracts | Yes | `src/farmbench/engine/marketing-contracts.ts:1129` | source-verified |
| Speciality markets | Yes | `src/farmbench/tools/registry/markets-specialty.ts:951` | source-verified |
| Spot sale helper | Yes | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:231` | source-verified |

## Per-stage trace

- **Tool/schema**: many sale tools call `lienSaleGuard(applications, id)`.
- **Registration/availability**: normal phase rules.
- **Handler**: on `!allowed` returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'release_lien'` (or `pay_off_lien` for structures/speciality).
- **Engine mutation**: blocked sale returns early; the pledge state is unchanged (except the covenant marker, stage 4).
- **Scheduler/Night caller**: n/a.
- **Persisted state/invariants**: no sale posting on the blocked path.
- **Observation/alert**: error data names the reason and enabling tool.
- **Ledger/NAV**: unchanged on the blocked path.
- **Source symbol**: `src/farmbench/engine/lender.ts#lienSaleGuard`.
- **Evidence class**: source-verified; committed-artifact (`tests/unit/engine/p1-lien-covenants.test.ts:35`, `:76`, `:95`).

## What works

The sale is blocked across every outlet inspected, including machinery, land, elevator grain and market channels. The committed spec asserts the machine, land and elevator cases.

## What is broken or missing

The engine-level sale paths (`src/farmbench/engine/market-system.ts:1425`, `src/farmbench/engine/perennial-blocks.ts:1058`) also check, so the guard is not merely tool-layer for those. No missed outlet was found in the inspected set, but the set is large; see F14-3 for the structural risk.

## Fix

None for this stage.

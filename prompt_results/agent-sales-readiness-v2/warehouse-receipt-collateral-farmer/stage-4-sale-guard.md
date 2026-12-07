# Stage 4 - Sale guard

Question: does `lienSaleGuard` block `sell_spot` and every other outlet on a pledged lot with
an `enablingTool`, and does a forged release argument stay ineffective?

## Evidence matrix

| Outlet | Guard site | Evidence |
| --- | --- | --- |
| `sell_spot` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:231` | source-verified |
| Spot / limit / specialty | `src/farmbench/tools/registry/markets.ts:176`, `:695`, `:929`; `markets-specialty.ts:951` | source-verified |
| Forward contract delivery | `src/farmbench/engine/marketing-contracts.ts:1129` | source-verified |
| Elevator/Night close | `src/farmbench/engine/market-system.ts:1425` | source-verified |
| Elevator logistics | `src/farmbench/tools/registry/logistics.ts:1448` | source-verified |
| Direct/market channels | `src/farmbench/tools/registry/market-channels.ts:742` | source-verified |
| Machinery / auction / leases | `machinery.ts:1471`, `machinery-auction.ts:177`, `:412`, `leases.ts:1008` | source-verified |
| Structures | `src/farmbench/tools/registry/structures.ts:176` | source-verified |
| Manure / perennial / power export | `manure.ts:86`, `diversification.ts:89` | source-verified |
| Guard core | `lienSaleGuard` -> `pledgedSaleAllowed`, adds `enablingTool: 'pay_off_lien'` | `src/farmbench/engine/lender.ts:815` |

## What works

- The guard is a pure function of persisted markers: pledged and not released -> refused with
  `SALE_REQUIRES_LIEN_RELEASE` and an enabling tool. A caller cannot pass a release flag; the
  release is a persisted marker written only by `release_lien` after a payoff.
- Enforcement is broad across grain, equipment, structures and specialty outlets, including the
  Night close and forward delivery paths.

## What is broken or missing

- `LIEN_LOCK_MODE` is still declared `'memo_only'` with `enforced: false`
  (`src/farmbench/engine/transaction-friction.ts:376-389`), which contradicts the now-broad guard
  enforcement. It is a stale descriptor, not a mechanism.
- The guard checks the lot id and the crop name in `sell_spot` (`markets-tool-sell-spot.ts:230`),
  which is a reasonable fail-closed extra, but the `enablingTool` differs by outlet
  (`pay_off_lien` from the core guard vs `release_lien` in most handlers), so guidance is inconsistent.

## Fixes

- Update `LIEN_LOCK_MODE`/`describeLienLock` to reflect enforced sale guards (or delete the status flag).
- Standardise `enablingTool` to the full sequence `pay_off_lien` then `release_lien`.

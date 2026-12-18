# Stage 4 — Sale guard (warehouse receipt)

Verdict: **Partially functional**. Evidence class: **source-verified** (persona seed `1`, `standard`, 365-day horizon; runtime not re-probed).

## Trace

| Step | Current source |
|---|---|
| Guard authority | `src/farmbench/engine/lender.ts#lienSaleGuard` (844–849) → `#lienSaleDecision` (856–871): `pledgedSaleAllowed(isCollateralPledged, hasLienRelease)`; when blocked adds `enablingTool = hasLienPayoff ? 'release_lien' : 'pay_off_lien'`. `#pledgedSaleAllowed` alone omits the hint (945–957) — WR-2026-05. |
| Lot badge | `#lienSaleStatusForLot` (893–914) shares `lienSaleDecision`, returning `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code`, `enablingTool`; an unpledged lot is never blocked. |
| Public grain outlet (spot) | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` guard block 218–248: checks `lienSaleGuard` over `[resolvedLotId, crop]`, refusal code `SALE_REQUIRES_LIEN_RELEASE` with `reason`, `lotId`, `enablingTool: lien.enablingTool`. **Target mismatch:** `resolvedLotId` uses a different inventory filter than the settlement `lot` (404–417) under delivery enforcement — WR-2026-01. |
| Public grain outlets (direct/delivery) | `src/farmbench/tools/registry/market-channels.ts#lienSaleStatusForLot` callers at 715, 766, 818, 1010 feed `pledgedLotRefusal` (helper near 107–120) so badge and refusal agree and carry the enabling tool. |
| Forward contracts | `src/farmbench/engine/marketing-contracts.ts` line 1187 checks `lienSaleGuard` per candidate lot before delivery; blocked bushels are reported in the `CONTRACT_DEFAULT` notice at 1443–1447 with `enablingTool: 'pay_off_lien'`. |
| Other outlets | `structures.ts`, `machinery.ts`, `machinery-auction.ts`, `manure.ts`, `leases.ts`, `diversification.ts`, `markets-specialty.ts`, `market-system.ts`, `perennial-blocks.ts`, `animal-enterprises.ts`/`crop-animal-expansion.ts` (`fishLienSaleGuard`) all call the same guard. Three omit the hint — WR-2026-04. |
| Forged release | `hasLienRelease`/`hasLienPayoff` read only `programsState.applications`; no caller argument can pass the gate. `release_lien` requires a posted payoff (finance-credit.ts 930–940). |
| Persisted state / invariants | Applications markers; `assertStateInvariants → assertProgramsState`; no posting on refusal (dispatcher exposes `stateHashBefore`). |
| Observation / alert | `observe-alerts.ts#SALE_REQUIRES_LIEN_RELEASE → 'release_lien'` (4435); `core/errors.ts` code/message; `LenderObservation#pledgedLots[].lienReleased` / `payoffReady`. |
| Ledger / NAV settlement | A blocked sale returns before `sellSpotLot`/`sellProduct`, so no cash, inventory or NAV movement. |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Guard returns structured code | Pass | `pledgedSaleAllowed` + `lienSaleDecision`. |
| Enabling tool on guard result | Pass | `lienSaleDecision` adds `pay_off_lien` / `release_lien`. |
| All grain outlets enforce the guard | **Fail under delivery enforcement** | WR-2026-01: `sell_spot` guards a differently-resolved lot id than it settles. |
| Every outlet echoes `enablingTool` | Partial | Grain outlets pass; three non-grain outlets drop it — WR-2026-04. |
| Forged release argument | Pass | State-only release/payoff markers. |
| Badge/guard agreement | Pass | Shared `lienSaleDecision` in `lienSaleStatusForLot`. |
| Exact-id-only lookup | Caveat | `isCollateralPledged` checks the exact id; `sell_spot` also checks the crop key, and the documented pending-pledge alias never resolves to a real lot id. |

## Fix / regression

WR-2026-01 (High): guard the same resolved lot id used by settlement. WR-2026-04/05 (Low): propagate `enablingTool` at every outlet and from the public helper. Positive/negative regression pairs are in `findings-and-fixes.md`.

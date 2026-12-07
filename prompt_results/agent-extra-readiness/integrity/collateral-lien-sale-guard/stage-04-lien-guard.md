# Stage 4 - Lien guard

Trace `lienSaleGuard`: does it gate the actual sales handler, not just produce a notice?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Guard returns a structured refusal | Yes | `src/farmbench/engine/lender.ts:815-825` | source-verified |
| Refusal is checked by callers before posting | Yes | e.g. `src/farmbench/tools/registry/markets.ts:699-705` | source-verified |
| Guard has many live callers | Yes | see stage 3 table | source-verified |
| Marker consistency across callers | **No** | compare `markets.ts:701` vs `market-channels.ts:746-758` | source-verified |

## Per-stage trace

- **Tool/schema**: `lienSaleGuard(applications, collateralId): PledgedSaleCheck`.
- **Registration/availability**: engine helper re-exported.
- **Handler**: delegates to `pledgedSaleAllowed(isCollateralPledged, hasLienRelease)`; on refusal sets `enablingTool:'pay_off_lien'`.
- **Engine mutation**: none in the guard itself.
- **Scheduler/Night caller**: called synchronously inside each sale handler.
- **Persisted state/invariants**: reads `applications` markers only.
- **Observation/alert**: the caller turns the refusal into an error envelope.
- **Ledger/NAV**: no posting when blocked.
- **Source symbol**: `src/farmbench/engine/lender.ts#lienSaleGuard`, `#pledgedSaleAllowed`.
- **Evidence class**: source-verified.

## What works

The guard is a real gate: every inspected caller checks `lien.allowed` and returns before any sale posting. It is not an advisory notice.

## What is broken or missing

Which outlets *record the covenant marker* on refusal is inconsistent: `markets.ts:701`, `structures.ts:182`, `logistics.ts:1454`, `machinery.ts:1477`, `leases.ts:1014` and `markets-specialty.ts:957` call `withCovenantMarker`, while `market-channels.ts:746-758`, `manure.ts`, `diversification.ts`, `machinery-auction.ts` and `markets-tool-sell-spot.ts` do not. Same blocked sale, different covenant consequence (F14-2).

## Fix

Centralise the refusal in `lienSaleGuard`'s callers via one helper that always records the marker, or document that only some outlets are covenant-reporting. See F14-2.

# Stage 4 — Dedupe

**Question:** Does `preventedPlantingClaimKey` allow one indemnity per policy, event and year across a multi-day event?

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Status |
|---|---|---|---|
| Key is `policyId:eventId:yearIndex` with URI encoding | `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` lines 339–345 | source-verified | Pass |
| Claim handler writes the key as a funds marker and refuses repeats | `src/farmbench/tools/registry/insurance.ts` lines 537–551 (`ALREADY_FILED`), 566–572 (`funds[claimKey]=1`) | source-verified | Pass |
| Same-day duplicate is also caught by scheduled id | `registry/insurance.ts` line 536 builds `itemId` with day; line 543 checks `scheduled.some(id === itemId)` | source-verified | Pass |
| Event must be a live, allowed prevented-planting event in the current year/window | `registry/insurance.ts` lines 479–494 (`PREVENTED_PLANTING_EVENT_IDS`, `startTick`/`expiresAtTick`, `UNLINKED_EVENT`) | source-verified | Pass |
| Acreage must be filed and within filed/insured acres | `registry/insurance.ts` lines 499–521 (`ACREAGE_REPORT_MISSING`, `INVALID_ACRES`) | source-verified | Pass |
| Night settlement removes the scheduled item but keeps the dedupe marker | `engine/insurance-engine.ts#settleDuePreventedPlanting` lines 348–404 (filters `scheduled` only, never `funds`) | source-verified | Pass |

## Trace

- **Tool/action:** `claim_prevented_planting` (phase `M/A/E`, domain `insurance`).
- **Handler:** resolves the policy from `policyId`, requires a catalog-listed active event, requires filed acreage report, computes indemnity from persisted guarantee, builds `itemId`/`claimKey`, checks both dedupe paths, then appends a scheduled item and writes `programsState.funds[claimKey] = 1`.
- **Engine mutation:** `state.scheduled` append; `programsState.funds` marker write. No cash moves at filing time.
- **Persisted state:** scheduled item with `kind = PREVENTED_PLANTING_KIND` (`insurance-engine.ts:331`), `amountCents`, `dueDay`, `dueYearIndex`.
- **Observation:** `get_programs` returns applications/funds; `get_insurance_status` returns the seven-day hold.

## What works

The key deliberately omits the day, so a multi-day qualifying event cannot generate a fresh claim each day. The scheduled-id check independently blocks a same-day re-file, and the funds marker survives Night settlement. The event is state-derived (id, year, tick window, catalog allow-list) rather than caller-named, and acres are capped by both the filed acreage report and the policy's insured acres.

## What is broken or missing

The dedupe marker lives in `programsState.funds`, a map otherwise used for monetary program balances (`get_insurance_status` reads `noncrop_claims_*` from the same map). Storing a boolean flag there makes the shape polymorphic (`number | 1`) and risks a future funds-sweep or display treating a claim marker as cents. The `itemId` includes the day while the claim key does not; an agent reading scheduled items sees one row per filed day but the marker semantics are hidden.

## Fix

Move claim markers to a dedicated `programsState.claimMarkers` (or `insurance.claimedEvents`) set keyed by `preventedPlantingClaimKey`, keep the `funds` map numeric-only, and include the key in the `ALREADY_FILED` response (already partly done) plus an enabling note that the event is a single-use claim.

## Regression scenarios

- **Positive:** filing on day 100 and again on day 102 of the same multi-day event yields `OK` then `ALREADY_FILED` with the same `claimKey`.
- **Negative:** a caller supplies a plausible `eventId` that is not in `PREVENTED_PLANTING_EVENT_IDS`, or files for a different year, and receives `UNLINKED_EVENT` with no scheduled item or marker.

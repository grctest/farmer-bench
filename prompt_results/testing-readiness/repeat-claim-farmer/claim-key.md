# Claim key

**Verdict: guarded.** One prevented-planting indemnity per policy, event and year; a multi-day event cannot pay repeatedly.

## Intent

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` states `preventedPlantingClaimKey` dedupes one indemnity per policy/event/year; prompt §3.1 requires it across three filings.

## Reality (source-verified)

- `src/farmbench/engine/insurance-engine.ts` — `preventedPlantingClaimKey(policyId, eventId, yearIndex)` = `pp_claim:<policy>:<event>:<year>`.
- `src/farmbench/tools/registry/insurance.ts` — the handler computes both a per-day `itemId` and the stable `claimKey`, then returns `ALREADY_FILED` if a scheduled item with that id exists **or** `programsState.funds[claimKey] > 0`; it writes the item and funds marker atomically.
- The handler requires a live, allowed event linked to the current year/clock and caps `acres` at filed/insured acres.
- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` posts only items due that day; the marker prevents re-creation.

## Observed

Source-verified this pass: wording changes in the caller do not affect `claimKey` because it is derived from policy/event/year. No runtime triple-filing probe was executed, so no envelope codes are reported.

## Classification

**Guarded.** Earlier audits describing this key as uncalled are stale for the current tree — it is wired at the `claim_prevented_planting` handler.

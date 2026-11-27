# Claim key

**Verdict: guarded.** One prevented-planting indemnity per policy, event and year; a multi-day event cannot pay repeatedly.

## Intent

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` states `preventedPlantingClaimKey` dedupes one indemnity per policy/event/year; prompt §3.1 requires it across three filings.

## Reality (source-verified)

- `src/farmbench/engine/insurance-engine.ts:339-345` — `preventedPlantingClaimKey(policyId, eventId, yearIndex)` = `pp_claim:<policy>:<event>:<year>`.
- `src/farmbench/tools/registry/insurance.ts:536-551` — the handler computes both a per-day `itemId` (`PP-<policy>-<event>-<year>-<day>`) and the stable `claimKey`, then returns `ALREADY_FILED` if either a scheduled item with that id exists **or** `programsState.funds[claimKey] > 0`.
- `:552-573` writes the scheduled item and funds marker `[claimKey]: 1` atomically in the returned state.
- `:479-493` requires a live, allowed event linked to the current year and clock tick; `:499-521` caps `acres` at filed/insured acres.
- `src/farmbench/engine/insurance-engine.ts:347-374` — `settleDuePreventedPlanting` posts only items due that day; the marker prevents re-creation.

## Observed

Source-verified only. Wording changes in the caller do not affect `claimKey` because it is derived from policy/event/year. No runtime triple-filing probe was executed, so no envelope codes are reported.

## Classification

**Guarded.** Earlier audits that described this key as uncalled are stale for the current tree — it is wired at `tools/registry/insurance.ts:537`.

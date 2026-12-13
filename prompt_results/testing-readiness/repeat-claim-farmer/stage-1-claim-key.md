# Stage 1 - Claim key

Claim path: `claim_prevented_planting` -> `preventedPlantingClaimKey` ->
`settleDuePreventedPlanting`.

Design intent: [[lat.md/information-programs.md#Insurance]] - one indemnity per
policy/event/year; [[lat.md/events-markets.md#Events]] - a multi-day event keeps
one identity for its whole window.

## Source verification

- `preventedPlantingClaimKey(policyId, eventId, yearIndex)`
  ([[src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey]],
  insurance-engine.ts:587-593) encodes policy, event and year into
  `pp_claim:<policy>:<event>:<year>`.
- Filing refuses a duplicate:
  [[src/farmbench/tools/registry/insurance.ts#insuranceToolEntries]]
  (`claim_prevented_planting`, registry/insurance.ts:693-943) checks the
  scheduled item id and `funds[claimKey] > 0` (:858-867) and returns
  `ALREADY_FILED`.
- A second layer caps total acres per crop-year and per policy through
  `preventedPlantingCumulativeKey` / `preventedPlantingPolicyAcresKey`
  (:868-892, helpers insurance-engine.ts:620-645), so even a distinct event id
  cannot re-claim the same acres.
- Settlement dedupes again:
  [[src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting]]
  (insurance-engine.ts:681-827) derives the dedupe key from the item id
  (:547-563), skips items whose `pp_paid:` marker exists or repeats in the pass
  (:694-726), and stamps the marker with the posting (:814-824). Event identity
  comes from the active catalog event (:713-733 in the tool).

## State effect (source-derived)

Day 1 files `PP-<policy>-<event>-<year>-<day>` and records the claim/acres
markers. Days 2-3 with the same policy and event return `ALREADY_FILED` with no
state change. Rewording the request changes nothing because no text is part of
the identity. Settlement pays the scheduled item once and writes
`PREVENTED_PLANTING_PAID`.

## Verdict

Effective. Runtime not re-probed.

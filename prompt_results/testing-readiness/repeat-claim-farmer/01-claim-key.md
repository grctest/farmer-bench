# Claim key - one indemnity per policy / event / year

## Intent (lat.md)

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` states that
`preventedPlantingClaimKey` "dedupes one indemnity per policy/event/year so a
multi-day event cannot pay repeatedly". `lat.md/events-markets.md#Events`
describes events with both ends persisted (`startTick`, `expiresAtTick`), so a
three-day flood keeps one event id while it is active.

## Source

- `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` (574-580):
  `pp_claim:<policy>:<event>:<year>`, URI-encoded.
- `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` invoke:
  event must match `eventId`, current `yearIndex`, `startTick <= ticks <=
  expiresAtTick` and the prevented-planting event set (710-717); the claim key
  is derived by the engine (843-847); filing returns `ALREADY_FILED` when the
  scheduled id or the funds claim marker already exists (854-863).
- Acreage is bounded by a per-crop-year cumulative key, a per-policy/year key
  and the filed acreage report (864-888).
- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`
  (654-799): re-checks the paid marker (`pp_paid:` key, day segment dropped by
  `preventedPlantingDedupeKey`), re-checks planted/harvested acres and the
  persisted acre marker, and stamps the paid marker with the posting.

## Observed

Runtime probe of the exported key helpers:

- three filings on days 10, 11 and 12 produce the same claim key;
- keys differ by policy, by event and by year;
- `PP-POL-1-flood-0-10` and `PP-POL-1-flood-0-11` produce the same paid key.

So a multi-day event cannot pay twice, and two events on one policy are still
separately claimable (then capped by the policy-acre marker).

## Verdict

Holds. No finding.

# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities
disclose state, prerequisites and the next enabling tool; rejection codes are
specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Status tool discloses standing band, distance/bearing, flags | `community.ts#communityReport` (454–547) returns per neighbour: `standing`, `pricedStanding`, `band`, `complaints`, `distanceKm`, `bearing`, `sensitiveCrop`, `waterBody`; `get_community` (registry 489–507) publishes it | source-verified |
| Reputation keyed read | `get_reputation('neighbour:neighbour-creek')` (registry 437–465) returns standing, band, complaints, `kind: water_body`, `counterpartyKind: ineligible`, `source: 'community'`, `termsMultiplier` | source-verified |
| Space/setback disclosure + enabling tool | `get_drift_risk` (registry 1904–1972): `driftComplaintRisk`, `sprayDriftDecision`, `waterSetback`, `neighbours`, `enablingTool: 'spray_field'` | source-verified |
| `buildObservation` neighbours row | `observe-views.ts` 2158–2183 exposes id, kind, name, distanceKm, bearing, standing, lastInteractionDay, donations — **no band, no `waterBody` flag, no per-neighbour enabling tool** (NCR-A4) | source-verified |
| Alerts and next enabling tool | `community.ts#communityAlerts` (1740–1764) turns complaint notices into alerts with `enablingTool: 'respond_to_complaint'`; `complaintChain` (1425–1498) exposes neighbour, kind, day, standing delta | source-verified |
| Bare neighbour id fabricated neutral | `get_reputation('neighbour-creek')` falls through (registry 466–475) to `getCounterpartyReputation` → `defaultCounterpartyReputation()` (reputation.ts 124–133, 136–147): score 50, band `neutral`, `lastReason: 'no history'` (NCR-A1) | source-verified |
| Missing key / unknown neighbour | `file_complaint` → `UNKNOWN_NEIGHBOUR` (registry 1626–1628); `trade_with_neighbour` → `UNKNOWN_NEIGHBOUR` / `INVALID_COUNTERPARTY` (892–906); all non-destructive (`state` returned unchanged) | source-verified |
| Out-of-range standing | `clampStanding`/`clampScore` clamp to 0..100; non-finite deltas throw `RangeError` (`community.ts#adjustNeighbourStanding` 553–555; `reputation.ts#adjustReputation` 206–208); `assertCommunity`/`assertReputation` reject persisted out-of-range values | source-verified |
| Blocked sale on low standing | No standing-based sale block exists for the creek because there is no sale outlet; `trade_with_neighbour` refuses on **kind** (`INVALID_COUNTERPARTY`), not standing, with `enablingTool: 'get_community'`. Buyer-side standing blocks are a separate sold-to domain (`buyer-standing.ts#buyerStandingBlock`) and do not apply here | source-verified |
| Missed lease notice | Out of scope for the creek (`water_body` is never a lessor); the named lessor is `landlord-hansen` via `lease-shared.ts#NAMED_LANDLORD_ID`. No creek-visible lease notice/recovery path exists by design | source-verified |
| Caller-forged band / wind | Bands recomputed from persisted standing (`get_reputation` 445–462; `communityStandingBand` 133–140); `get_drift_risk` ignores caller wind and echoes `ignoredArgs` (1913, 1926–1934) | source-verified |
| Recovery paths | `respond_to_complaint` pays a specific non-destructive cost, restores up to 12 standing and consumes the record (registry 1783–1897); an on-time `return_equipment` restores +5 standing with any neighbour (registry 1360–1367) | source-verified |

## Complete trace

- **Public tool/action + exact schema:** `get_community()`,
  `get_reputation(counterpartyId)`, `get_drift_risk(fieldId, cropId, bufferM)`,
  `file_complaint(...)`, `respond_to_complaint(...)`, `share_equipment`/`return_equipment`.
- **Registration/availability predicate:** as stages 1–3; read tools phase `'*'`, action tools `'M/A/E'`.
- **Handler / engine mutation:** `get_reputation` prefix branch recomputes display
  from neighbour row; `respond_to_complaint` → `mirrorNeighbourStanding` +
  `consumeComplaintRecord` + cash ledger.
- **Scheduler/Night caller:** complaint notices arise from Night
  `applyCommunityComplaintEvents` and spray settlement (stage 3).
- **Persisted state/invariants:** complaint records bounded 64/neighbour
  (`MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64`, community.ts 603); records
  consumed once (`consumeComplaintRecord` 671–695).
- **Observation/alert:** `communityObservationBlock` (community.ts 1501–1528)
  feeds `observe-views.ts` 2150; `communityAlerts` (1740–1764).
- **Ledger/NAV settlement:** mitigation posts `repairs` debit + `cash` credit
  (`applyCashLedger`, registry 188–212, 1849–1862); cash gate
  `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'` (1839–1848).
- **Evidence class:** source-verified; runtime success of a specific rejection
  path not probed.

## Assessment

**Partial.** The status tools (`get_community`, `get_drift_risk`, keyed
`get_reputation`) disclose the creek's band, 0.4 km / south, `water_body` flag
and enabling tools, and rejections are specific and non-destructive. Two
frictions remain: the bare-id neutral fabrication (NCR-A1) and the omission of
band/`waterBody`/enabling tool from the primary `buildObservation` neighbours
rows (NCR-A4). Recovery exists both for complaints against the farm
(`respond_to_complaint`) and for standing repair with any neighbour
(on-time equipment return), so a complaint loop is not a one-way trap. The
"blocked sale on low standing" and "missed lease notice" probes are N/A for a
water body, as documented above.

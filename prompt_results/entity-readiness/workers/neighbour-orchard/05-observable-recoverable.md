# Gate 5 — Observable and recoverable (observation & reputation consequences)

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose standing band, distance/bearing where relevant and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

**Stakeholder stages 5 (Reputation consequences) and 6 (Observation and alerts)** are covered here.

## Evidence matrix

| Check | Evidence (current source) | Class |
|---|---|---|
| Observation discloses orchard standing/geometry | `observe-views.ts#2158–2184` maps `state.neighbours[]` to `{id, kind, name, distanceKm, bearing, sensitiveCrop, standing, lastInteractionDay, donations, donationHistory}`; `observe.ts#Observation.environmentalQuality.neighbours` (~3233–3250) | source-verified |
| Band and complaint chain on observation | `community.ts#communityObservationBlock` (~1500–1528) publishes `band` and `complaintChain` (id/code/kind/source/neighbourId/day/standingDelta), attached at `observe-views.ts#2150` | source-verified |
| Status tools disclose band and next tool | `get_community` (`communityReport` ~454–547) gives per-neighbour `band`, `pricedStanding`, `donatedPoints`, `complaints`, `distanceKm`, `bearing`, `sensitiveCrop`; `get_reputation` prefixed branch (~437–465) gives `termsMultiplier`, `band`, `complaints`, `source: 'community'`; `get_drift_risk` gives `enablingTool: 'spray_field'` | source-verified |
| Right reputation key is written and read later | `reputation.ts#recordCommunityReputation` (~444–458) writes `neighbour:neighbour-orchard`; `trade_with_neighbour` re-reads `findNeighbour(...).standing` (~891, ~924) so a later interaction uses updated standing; `get_reputation` prefixed reads the same persisted standing | source-verified |
| Bare neighbour id is fabricated — FAIL | `get_reputation` (~437–475) resolves only `neighbour:` ids; bare `neighbour-orchard` falls to `getCounterpartyReputation` (`reputation.ts#135–147`) returning default 50 / 'no history'. **`NO-M3` (Medium)** | source-verified |
| Complaint chain delta misreported — FAIL | `recordDriftComplaintAtMagnitude` (~1121, ~1140) returns the nominal delta; `recordNeighbourComplaint` mirrors the applied delta (~825–838). `complaintChain` (~1495) reports nominal. **`NO-L1` (Low)** | source-verified |
| Chain multiplier mislabeled — FAIL | `recordDriftComplaintAtMagnitude` (~1142) sets `termsMultiplier: communityStandingMultiplier(standing)` (sale-price), not `communityTermsMultiplier` (buy-terms). **`NO-L2` (Low)** | source-verified |
| Specific, non-destructive rejections | Trade: `UNKNOWN_NEIGHBOUR`, `INVALID_COUNTERPARTY`, `INSUFFICIENT_FUNDS`, `INSUFFICIENT_INVENTORY`, safety `saleBlock.code`; complaint: `UNKNOWN_NEIGHBOUR`, `VALIDATION_ERROR` for bad kind, replay guard; donation: `INVALID_COUNTERPARTY`, `NO_AUTHORITY`, `INTAKE_CAPACITY_EXCEEDED`, `DUPLICATE_DONATION` (~274–338, ~1392–1610); respond: `UNKNOWN_NOTICE`, `NEIGHBOUR_MISMATCH`, `INSUFFICIENT_FUNDS` (~1778–1897) | source-verified |
| Recovery paths exist | `respond_to_complaint` restores bounded standing and consumes the notice (~1856–1897); `trade_with_neighbour` raises standing +1/+2; `return_equipment` grants +5 on time; `donate` is farm-ineligible by design | source-verified |
| Hidden standing change is disclosed | Every standing write goes through `mirrorNeighbourStanding` → `recordCommunityReputation`; `assertStateInvariants` runs each tick, so a change is visible next observation — except the bare-id read (`NO-M3`) | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_community`/`get_reputation` (see gate 1); `file_complaint`, `respond_to_complaint`, `get_drift_risk`; `get_observation` with the environmental-quality neighbour slice.
- **Registration/availability:** community entries 83, 84, 88, 90, 91; reads `*`, mutations M/A/E; required alternatives for `get_reputation`, `file_complaint`, `respond_to_complaint` in `registry.ts#598–607`.
- **Handler:** `get_reputation` (~429–486), `file_complaint` (~1622–1681), `respond_to_complaint` (~1778–1899), `get_drift_risk` (~1910–1969); observation assembled by `observe.ts#buildObservation` via `observe-views.ts#2150–2184`.
- **Engine mutation:** complaint debits/restores `state.neighbours[].standing` and mirrors reputation; observation is read-only.
- **Scheduler/Night caller:** spray/Night notices feed the complaint chain that `respond_to_complaint` consumes; no direct scheduler call from the read tools.
- **Persisted state and invariants:** notices, complaint records, standing and reputation; `assertCommunity`, `assertReputation`, `assertNoticeStableIdReemission` (summary gate under `FARMBENCH_VALIDATE_SUMMARY`).
- **Observation/alert:** as tabled; enabling tools named on alerts/notices (`noticeEnablingTool` normalization in `observe-alerts.ts`).
- **Ledger/NAV settlement:** `respond_to_complaint` posts a priced mitigation to `repairs` (~1849–1855); standing moves NAV via `scoring.ts#629–653`.
- **Exact source symbols:** as cited; **source-verified**.

## Assessment

**Partial.** Observation is live and rich (standing, band, distance/bearing/sensitive crop, complaint chain, enabling tools) and rejection/recovery codes are specific and non-destructive. Three reporting defects remain: a bare catalog id yields a fabricated neutral score (`NO-M3`), the complaint chain reports the nominal rather than applied delta (`NO-L1`), and it labels the sale-price multiplier as a terms multiplier (`NO-L2`). Reputation consequences for the canonical `neighbour:neighbour-orchard` key are correctly written and read by later interactions. No runtime probe was performed.

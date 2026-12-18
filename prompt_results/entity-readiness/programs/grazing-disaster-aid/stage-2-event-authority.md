# Stage 2: Event authority

Verdict: **Partial** · Evidence class: **source-verified**

Question: do `FORAGE_DISASTER_EVENTS` and `evaluateDisasterAid` require an active qualifying event on the loss day?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol |
|---|---|---|---|
| Reachable — qualifying events exist in catalog | Pass | `drought` (0.12), `flood` (0.08), `heat_wave` (0.15), `cold_snap` (0.16), `forage_failure` (0.09), `winter_storm` (0.12) all carry non-zero annual probability | `src/farmbench/catalog/data/events/events.json:5-12, :41-57, :158-183, :221-237` |
| Reachable — allowlist matches catalog ids | Pass | All six `FORAGE_DISASTER_EVENTS` ids exist verbatim in the catalog, so the claim is reachable in a 365-day run | `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS:13-20` |
| Exposed — active events observable | Pass | `get_events` (phase `*`, read-only) returns every event with its `stage`, so a qualifying active event is discoverable before filing | `src/farmbench/tools/registry/events.ts#eventsToolEntries:45-98` |
| Executed — allowlist enforced on claim path | Pass | `eventCoversLossDay` rejects any `eventId` not in `FORAGE_DISASTER_EVENTS`, and checks `startTick`/`expiresAtTick` against the reconstructed loss-day start | `src/farmbench/engine/disaster-aid.ts#eventCoversLossDay:143-166`, called by `#disasterEventActiveOnDay:168-175` and `#evaluateDisasterAid:401-409` |
| Executed — allowlist enforced at filing | Pass | `file_disaster_aid_documents` refuses `UNLINKED_EVENT` when no qualifying event covers the loss day | `src/farmbench/tools/registry/logistics.ts:2216-2226` |
| Effective — event-day and state bound, not caller label | Pass | The event is located by `eventId + yearIndex` in `state.events`; the caller cannot pass a start tick or a "covered" boolean | `disaster-aid.ts:149-152`; ignored caller days at `registry/disaster-aid.ts:147-153` |
| Allowlist completeness | **Fail** | `severe_drought` (0.10, high), `heat_dome` (0.1667, high) and `blizzard` (0.25, high) are weather hazards with equal-or-greater forage relevance but are absent from the allowlist | `events.json:167-183, :275-282, :311-318` vs `disaster-aid.ts:13-20` |

## Complete trace

- **Public tool:** `get_events` (discovery, `events.ts:49`), `file_disaster_aid_documents` (`logistics.ts:2170`), `get_disaster_aid_status` (`quotes.ts:915`), `claim_disaster_aid` (`registry/disaster-aid.ts:85`).
- **Handler:** `file_disaster_aid_documents` validates `eventId` and `lossDay`, then calls `disasterEventActiveOnDay` (`logistics.ts:2216`); `claim_disaster_aid` passes the filing's authoritative `lossDay` into `evaluateDisasterAid`, which repeats the active-event check (`registry/disaster-aid.ts:166-180`; `disaster-aid.ts:392-409`).
- **Mutation:** no state is written until both gates pass; the filing is stored by `recordAidFiling` and the claim writes the application/pool/scheduled seams described in stage 1.
- **Night caller:** none at this stage; event generation is a weather/season concern, not a Night finance sweep (`lat.md/environmental-systems.md#Weather, physics and reachability`).
- **Observation:** `get_events` exposes raw events + stage; `get_disaster_aid_status` exposes only events that already have a filing (see GD-L2 in [findings-and-fixes.md](findings-and-fixes.md)).
- **Ledger effect:** none on a `UNLINKED_EVENT` refusal.
- **Evidence class:** source-verified; reachability by arithmetic over catalog probabilities, not by a runtime draw.

## Notes

- **Resolved since prior audit (historical → source-verified):** "event-kind membership is enforced on the claim path" is true in current source — `eventCoversLossDay` gates both filing and claim. "Hidden active events" is only partly true: `get_disaster_aid_status` hides unfiled events, but `get_events` is a live public read that discloses them. Downgrade the old GD-06 to the observation gap GD-L2.
- **Open:** GD-M2 — the allowlist omits the three most severe heat/cold/drought hazards, so a `severe_drought`, `heat_dome` or `blizzard` forage loss cannot produce aid even though `drought`, `heat_wave` and `cold_snap` can. `apply_grant`'s extended-program path does not check any event allowlist, but that route is closed for `grazing_disaster` (`programs.ts:545-560`), so it does not create a positive-payment bypass.

Findings: GD-M2, GD-L2.

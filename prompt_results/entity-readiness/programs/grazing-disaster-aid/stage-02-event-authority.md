# Stage 2 - Event authority (`grazing_disaster`)

Whether `FORAGE_DISASTER_EVENTS` and `evaluateDisasterAid` require an active
qualifying event on the loss day. Evidence setup: seed 42, ruleset `standard`,
opening scenario "standard diversified farm", horizon 365 days; **no runtime
probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Qualifying event ids | drought, flood, winter_storm, forage_failure, heat_wave, cold_snap | `disaster-aid.ts#FORAGE_DISASTER_EVENTS` (`:12-19`) | source-verified |
| Event catalog ids | includes all of those plus `severe_drought` | `src/farmbench/catalog/data/events/events.json` | committed-artifact |
| Active-on-day check | event for the year, id in the list, tick range covers the loss day | `disaster-aid.ts#eventCoversLossDay` (`:127-150`), `#disasterEventActiveOnDay` (`:152-159`) | source-verified |
| Loss day authority | persisted filing loss day | `disaster-aid.ts:373-384` | source-verified |
| Unlinked event rejection | `UNLINKED_EVENT` | `disaster-aid.ts:385-393` | source-verified |
| Farm acreage | summed from fields and pasture | `disaster-aid.ts#farmAcreageForAid` (`:116-125`) | source-verified |
| Filing-time event check | event active on loss day, loss day <= today | `registry/logistics.ts:2160-2182` | source-verified |
| `severe_drought` as an aid trigger | not included | `disaster-aid.ts:12-19` | source-verified |

## Trace

A grazing claim requires a real event in `state.events` for the current year whose id is one of the six listed forage events and whose tick range covers the persisted loss day. The check is by event id string, not by the event's effect on pasture, so any listed event qualifies, and a catalog event such as `severe_drought` does not (GD-08, Low).

The loss day comes from the filing, and the filing tool already required the event to be active on that day and not in the future. Farm acreage is state-derived.

## Gate classification

- **Reachable: pass with a state prerequisite** - an active forage event must occur.
- **Effective: pass** - event linkage is enforced from persisted state, not a caller label.

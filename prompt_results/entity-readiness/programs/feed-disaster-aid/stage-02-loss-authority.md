# Stage 2 - Loss authority (`feed_disaster`)

Whether `evaluateDisasterAid` requires a qualifying event and farm acreage from state rather than a self-attested loss. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| State-backed filing | `AidFiling{eventId, yearIndex, lossDay, filedDay, acres, documents}` in `extendedSystems.aidFilings`, bounded to 24 | `disaster-aid.ts#AidFiling` (`:61-69`), `#recordAidFiling` (`:89-114`) | source-verified |
| Filing writer | `file_disaster_aid_documents` validates event active on loss day, loss day <= today, acres <= farm acreage, documents known and complete | `registry/logistics.ts:2148-2246` | source-verified |
| Filing reader | `aidFilingFor(state, eventId, yearIndex)` | `disaster-aid.ts:77-87` | source-verified |
| Qualifying event | event must exist in `state.events` for the year and be in `FORAGE_DISASTER_EVENTS`, covering the loss day by tick range | `disaster-aid.ts:12-19`, `:127-159` | source-verified |
| Loss day authority | the filing's `lossDay` wins over the caller's | `disaster-aid.ts:373-384` | source-verified |
| Farm acreage authority | `farmAcreageForAid` sums field and pasture acres from state | `disaster-aid.ts#farmAcreageForAid` (`:116-125`), checked `:438-465` |
| Acres authority | caller acres clamped by filing and field, then required to equal the filing | `registry/disaster-aid.ts:141-145`; `disaster-aid.ts:438-450` | source-verified |
| No filing | `NO_FILING`, surfaced as `NO_LOSS_RECORD` | `disaster-aid.ts:466-474`; `registry/disaster-aid.ts:190-204` | source-verified |
| Caller loss fields | `lossDay`, `acres`, `reportedDay`, `filedDocuments` echoed as ignored when they differ | `registry/disaster-aid.ts:149-155` | source-verified |

## Trace

A claim cannot invent a loss. The filing must exist for the event and year, the
event must be a real active forage disaster covering the filed loss day, the
loss day cannot be in the future, and the acres cannot exceed the farm's field
acreage. The caller's loss day, acres and documents are treated as hints: the
engine reads the persisted filing and rejects a mismatch (`INVALID_LOSS`,
`UNVERIFIED_DOCUMENT`).

The one soft spot is that the filing is itself agent-authored and can be
rewritten: `recordAidFiling` removes any prior filing for the same event and
year and appends the new one, so the "state-backed" record can be changed after
the fact (stage 3).

## Gate classification

- **Reachable: pass with a state prerequisite** - a qualifying event must be active.
- **Executed: pass** - real event linkage and acreage checks.
- **Effective: pass** - the event, loss day and acres come from persisted state.

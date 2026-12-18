# Stage 7 — Failure modes and recovery (`deer`)

**Verdict: Fully functional** (source-verified; rejection paths are specific, non-destructive and recoverable).

## Evidence matrix

| Failure | Source behaviour (exact symbol) | Class | Verdict |
|---|---|---|---|
| Out-of-season / non-host sighting | `wildlifePressure:217-226` returns 0 for non-host crop or outside the triangular band; `wildlifeObservation:242-244` keeps an all-zero draw exactly zero; `scout_wildlife` returns `NO_WILDLIFE_OBSERVATION`, `costCents: 0`, `damageModelActivated: false` (`registry/wildlife.ts:78-93`) | source-verified | safe (not an error) |
| Stale observation | `freshWildlifeObservation:532-548` and `observedWildlifePressureStatus:586-622` return `pressure: null`, `stale: true`, `confidencePct: 0` at/after 30 d; damage still follows hidden pressure once the seam exists (`wildlife.ts:500-503`) | source-verified | disclosed (status caveat = WLD-DEER-01) |
| Four-control cap | `installWildlifeControl:681-683` returns `RECORD_CAP_EXCEEDED` before cash/ledger; `state/invariants-extra.ts:568-572` re-checks ≤ 4 | source-verified | recoverable (expired controls drop out of the active filter at `wildlife.ts:675-677`) |
| Insufficient cash | `scout_wildlife:49-59` returns `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`, `requiredCents`, `cashCents`; `installWildlifeControl:688-690` returns `INSUFFICIENT_FUNDS` before posting | source-verified | recoverable (borrow, then retry) |
| Habituation / expiry | `controlEfficacy:272-291` — `efficacy − elapsed × habituationPerDay`, floored at 0, and 0 past `persistenceDays`; `deer_fence` habituation 0 / 365 d, `repellent` 0.009/day / 30 d | source-verified | recoverable (renew/replace; expired controls no longer occupy the cap) |
| Duplicate control | `installWildlifeControl:675-680` filters active controls and returns `DUPLICATE_CONTROL` if the same `controlId` is already active, before cash/ledger | source-verified | recoverable (wait for expiry or choose another id) |
| Unknown inputs | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT` for unknown field/species/control ids (`wildlife.ts:672-674,785-787`; `registry/wildlife.ts:151-152`), `UNKNOWN_FIELD` in status (`registry/wildlife.ts:194-196`) | source-verified | specific, non-destructive |
| Day-limit validation | `runTick` invariants (`tick.ts#runTick:105-118`) and `state/invariants-extra.ts:584-595` reject out-of-range days/values rather than silently corrupting state | source-verified | fail-closed |

## Complete trace

- **Public tool/action & schema:** `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status` (orders 91.1/91.2/91.3); rejection codes are returned in `code` with `state` unchanged on failure (`registry/wildlife.ts` handler returns `{ state, code, data }` for each guard).
- **Registration & availability predicate:** `registry.ts:155` single registration of `wildlifeToolEntries`; `TOOL_BY_NAME` duplicate throw; `toolStatusForCode` maps these codes to `rejected` rather than dispatcher `HARNESS_ERROR` (per `tool-domains.md#Result codes`), so an agent mistake is not scored as a harness fault.
- **Handler:** guards execute before any ledger write in both `scout_wildlife.invoke` and `installWildlifeControl`; the all-zero scout branch explicitly returns the unmodified `recorded.state`.
- **Engine mutation:** none on rejection; on success, only the bounded seam and (for paid actions) a balanced ledger posting.
- **Scheduler/Night caller:** none; `runTick` invariants catch any post-tick corruption of caps/day/value bounds.
- **Persisted state & invariants:** `state/invariants-extra.ts:566-595`; `uniquePrefixedId` for `WS-*`/`WC-*` ids.
- **Observation/alert:** `stale`, `observationAgeDays`, `confidencePct`, `NO_WILDLIFE_OBSERVATION` and enabling tools disclose why an action was refused and what to do next (`borrow_operating_line`, `plant_field`, `install_wildlife_control`, `scout_wildlife`).
- **Ledger/NAV settlement:** no posting on any rejection path; cash is checked before posting, so no overdraft mint.

All enumerated failures are non-destructive and recoverable in source. The only related quality issue is the stale-sighting *display* caveat (WLD-DEER-01), already reported at stages 4 and 6; it is not a destructive failure. No new defect recorded at this stage.

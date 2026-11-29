# Stage 1 — Orientation

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `registry/sprayer-hygiene.ts#manage_sprayer(status)`; `observability.ts#get_field_status`; `observe.ts#get_spray_stop_status`, `#get_notices` | one entry each | source-verified |
| Reachable | `registry.ts#availableToolsForState`; M/A/E + `*` reads | no hidden prerequisite | source-verified |
| Executed | `dispatcher.ts:1291` → handlers | read-only status | source-verified |
| Effective | `sprayer-hygiene.ts#sprayerHygieneAlerts:644`; `application-constraints.ts` REI/PHI | state visible | source-verified |
| Observable | `buildObservation` | notices/alerts visible | source-verified |
| Settled | read-only | n/a | source-verified |
| Repeatable | read-only | n/a | source-verified |

## Complete trace

Status exposes registered machines, residue, storage expiry, notices and hygiene alerts; `get_spray_stop_status`/`get_notices` disclose REI/PHI and work windows. Finding: **L-36-8** (dead `residueTestFromLot` preview helper, definition-only).

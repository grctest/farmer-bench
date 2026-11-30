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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`. Historical stage analysis above is retained; no runtime probe was run.

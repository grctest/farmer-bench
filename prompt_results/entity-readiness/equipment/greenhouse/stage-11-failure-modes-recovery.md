# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Several distinct failures have specific non-destructive rejection codes and recovery paths: duplicate enable (`ALREADY_CONTAINED`), out-of-range setpoint (`VALIDATION_ERROR`), scout cooldown (`PREREQUISITE`), in-use sale (`PRECONDITION_FAILED`), storm damage (`STRUCTURE_STORM_DAMAGE` notice → `repair_structure`), and invalid work orders handled by the dispatcher. But the controller-fault failure does not exist (GH-02), there is no disable/re-enable recovery (GH-01), and an invalid beneficial id is coerced rather than rejected (GH-03). Invariants prevent selling the seam as a structure only because no such tool exists, not by an explicit guard.

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol / code | Evidence | Gate |
|---|---|---|---|
| Duplicate enable | `ALREADY_CONTAINED` (`greenhouse-climate.ts:72-74`) | source-verified | Recoverable |
| Out-of-range setpoint | `VALIDATION_ERROR` (`greenhouse-climate.ts:102-114`) | source-verified | Recoverable |
| Missing/unknown seam | `NOT_FOUND` (`greenhouse-climate.ts:101,284,326`) | source-verified | Recoverable |
| Scout too soon | `PREREQUISITE` (`greenhouse-climate.ts:289-291`) | source-verified | Recoverable |
| Invalid beneficial id | silently defaults to `lady_beetle` (`greenhouse.ts:97-99`) | source-verified | Recoverable (GH-03) |
| Flood-damaged structure | `applyFloodAssetExposure` (`infrastructure-assets.ts:466`), protection tool (`infrastructure.ts:556`) | source-verified | Recoverable |
| Double sale of structure | `UNKNOWN_STRUCTURE` on second sale (`structures.ts:83-89`); removal at `:164` | source-verified | Settled |
| Climate controller fault | absent (`greenhouse.ts:48`, `field-state.ts:47-57`) | source-verified — **absent** | Recoverable (GH-02) |
| Disable/re-enable | no `disable` action | source-verified — **absent** | Recoverable (GH-01) |
| Invariants: seam not sold as structure | no `sell_greenhouse` tool; `assertGreenhouseState` bounds only (`invariants-extra.ts:849-876`); no cross-check GH-01 | source-verified | Settled |
| Invariants: crop/energy consistent across tick | `assertStateInvariants` at `tick.ts:103`, `facade.ts:309`; ledger balanced (`ledger.ts:155`) | source-verified | Settled |
| Rejection non-destructive / rollback | rejected handlers return original `state` (`greenhouse-climate.ts:68,70,73,101,103,106,113,284,290,326`); `invokeBatch` rollback | source-verified | Recoverable |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse` actions enable/climate/scout/beneficials/status (`greenhouse.ts:48-157`); `repair_structure`, `sell_structure`, `protect_assets`, `raise_transplants`/`plant_transplants` with their fallback schemas.
- **Registration / availability predicate:** single `manage_greenhouse` entry (`registry.ts:118,432-441`), M/A/E; dispatcher phase lock (`dispatcher.ts:1014-1035`), prerequisite (`:1073`), availability (`:1106`), validation (`:1156,1169`).
- **Handler:** `greenhouse.ts:48-157` switch; each failing case returns `{ state, code, data }` without mutating. `structures.ts:69-191` and `machinery-repair.ts:306-393` similarly return original state on rejection.
- **Engine mutation:** only success paths call `withClimate`/`postLedgerEntry`; failure paths return the input state object unchanged.
- **Scheduler/Night caller:** failures at night cannot be injected (no fault roll); night pass continues nominal progression (`labor-system.ts:602`).
- **Persisted state + invariants:** bounds validated on every tick (`tick.ts:103`); `assertGreenhouseState` (`invariants-extra.ts:849-876`); no invariant ties a climate seam to a living structure (GH-01).
- **Observation/alert:** rejection codes are surfaced through tool envelopes; humidity/scout alerts via `greenhouseAlerts` (`greenhouse-climate.ts:338-375`); storm/flood notices name recovery tools (`infrastructure-assets.ts:421-422`); no fault alert (GH-02).
- **Ledger/NAV settlement:** failing paths post nothing; `sell_structure` double-sale rejected before ledger; `repair_structure` full-condition guard posts nothing on second claim.

## Seven gates

Exposed **pass**. Reachable **pass**. Executed **pass**. Effective **pass** for existing guard paths. Observable **partial** (no fault alert; observation omits disease). Recoverable **partial** (no disable, no fault service, invalid id coerced). Settled **pass** (non-destructive codes; no double posting). Repeatable **partial** (GH-01, GH-02, GH-03).

Top findings: **GH-01 (Critical)**, **GH-02 (High)**, **GH-03 (High)**, **GH-06 (Medium)**.

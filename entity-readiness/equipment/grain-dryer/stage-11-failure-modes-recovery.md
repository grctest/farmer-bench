# Stage 11 — Failure modes and recovery

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional**.
- Technical support: three of the six named failures have specific non-destructive codes/paths (no cash → `INSUFFICIENT_FUNDS`, full bin → `UNSAFE_STORAGE`/`CAPACITY_EXCEEDED`, overheat → caller `dryingTempC` at/above 60), but recovery is incomplete: heat damage re-applies on a no-op re-dry, no fuel-inventory burn exists to run out, "broken dryer" and "out-of-band calibration" have no dryer state to reject against, and double-claim relies only on dispatcher idempotency.
- Economic result: guard paths fail safely for cash/capacity; dryer-specific failures **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Fuel running out mid-batch → refuel | source-verified | `dryBatch` checks only `cashCents` `storage.ts:450-459,521-530`; no fuel inventory deduction anywhere | **fail** (DRYER-003) |
| Overheat above 60 °C → cool | source-verified | `heatDamageShare` returns 0 at <=60 `drying.ts:767-779`; caller sets `dryingTempC` `storage.ts:439-440`; re-applies on no-op re-dry (DRYER-006) | partial |
| Out-of-band calibration → recalibrate | source-verified | no calibration state/action; band accessor unused (DRYER-003) | **fail** |
| Full destination bin → move grain | source-verified | `store_grain` `UNSAFE_STORAGE` `storage.ts:1197-1209`; `dryBatch` ignores capacity (DRYER-008) | partial |
| Broken burner → repair | source-verified | no dryer condition/fault; `service_automation` only for controller (DRYER-005) | **fail** |
| Double claim on one batch | source-verified | `idempotencyKey` content-hash `dispatcher.ts:774-793`; `dryGrainLot` no-op when already dry `drying.ts:92-95`; heat haircut still applies (DRYER-006) | partial |
| `assertStateInvariants` conserves bushels/moisture and prevents double fuel/grade | source-verified | safe-integer and wet-clock checks `invariants.ts:380-420,892-902`; no dryer/fuel/batch invariant | partial |

## Full trace

- **Public tool/action + exact schema** — `manage_storage dry_batch` keys `dryingTempC`/`exposureHours`/`availableHours`/`targetMoisturePct`; `store_grain` keys `structureId`; `service_automation` key `assetId` (`tools/input-schema-fallbacks.json`) [source-verified].
- **Registration / availability predicate** — single registrations assembled by `TOOL_REGISTRY` `tools/registry.ts:380-429`; no dryer state predicate [source-verified].
- **Handler** — `dryBatch` cash check `:450-459`; `store_grain` capacity `:1128-1209`; `enter_bin` confined-space gate `infrastructure.ts:42-56` + `bin-entry.ts:77-84`; no fuel-inventory consume [source-verified].
- **Engine mutation** — on failure handlers return unchanged/partially-updated state without posting extra ledger entries; dispatcher idempotency caches result envelopes (`dispatcher.ts:838-867`) [source-verified].
- **Scheduler / Night caller** — not applicable to synchronous dry_batch; controller idles on `AUTOMATION_NO_CASH` (`automation-effects.ts:393-403`) [source-verified].
- **Persisted state + invariants** — lot state only; no batch/fuel/dryer fault record to assert; `assertStateInvariants` `invariants.ts:795-975` [source-verified].
- **Observation / alert** — rejection codes `INSUFFICIENT_FUNDS`, `CAPACITY_EXCEEDED`, `UNSAFE_STORAGE`, `BIN_MOISTURE_SPREAD`, `ENTRY_DENIED` from handlers; enabling tools in notices (`observe-alerts.ts:1505,1530`) [source-verified].
- **Ledger / NAV settlement** — no ledger post on rejection paths; fee posts once on success (`storage.ts:460-474`) [source-verified].
- **Exact source symbols** — `dryBatch` (`tools/registry/storage.ts:377-595`); `heatDamageShare` (`engine/drying.ts:767-779`); `store_grain` capacity path (`storage.ts:1128-1209`); `performBinEntry` (`engine/bin-entry.ts:62-121`); `dryingHeatShare` (`infrastructure.ts:58-69`); `idempotencyKey` (`runner/dispatcher.ts:774-793`); `assertStateInvariants` (`engine/state/invariants.ts:795-975`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | guard tools exposed [source-verified] |
| Reachable | Partially | cash/capacity guards reachable; fuel/calibration/broken-dryer guards absent |
| Executed | Pass | rejection paths return coded results [source-verified] |
| Effective | Partially | heat re-application and no fuel burn (DRYER-003/006) |
| Observable + recoverable | Partially | specific codes for some failures; others absent |
| Settled + durable | Partially | no post on rejection [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-003 (High), DRYER-006 (High), DRYER-008 (Medium), DRYER-010 (Medium). See `findings-and-fixes.md`.

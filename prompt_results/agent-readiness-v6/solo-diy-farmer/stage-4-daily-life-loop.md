# Stage 4 — Daily life loop — solo do-it-yourself farmer

**Verdict: Partially functional. Evidence: source-verified.**

Owner fatigue, sustainable hours, rest days, hero-schedule/injury risk, `blockedCapabilities` and owner exposure must behave as operational constraints with a no-hire recovery path.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `rest_until_fit`, `get_owner_status`, observation alerts | `tools/registry/labor.ts#laborToolEntries`, `engine/wellbeing-system.ts` | source-verified |
| Night wellbeing | `engine/wellbeing-system.ts#advanceOwnerWellbeing`, `#ownerInjuryProbability`, `#isOwnerUnavailable`, `#ownerStatusPayload` | live Night callers in `engine/labor-system.ts` | source-verified |
| Injury constants | `OWNER_RECOVERY_DAYS` | `:368`; recovery guidance at `:494–511` | source-verified (SOLO-02 resolved) |
| Exposure map | `engine/owner-exposure.ts#OWNER_CAPABILITY_TOOLS` | `:137`, `#appendOwnerExposure`, `#consumeOwnerExposure` | static tool-name table, no integrity check (SOLO-03) |
| Critical wake / clamp | dispatcher + phase controller | critical-alert wake, horizon clamp | source-verified |

## Trace

- **Exposed / reachable:** fatigue and blocked capabilities are published; `rest_until_fit` is reachable without hiring.
- **Executed / effective:** hazardous-call attribution and injury recovery mutate persisted owner state; recovery guidance is honest.
- **Observable / recoverable:** alerts name `rest_until_fit`/`end_day`; owner status predicts recovery length.
- **Settled / durable:** wellbeing state survives Night; invariants hold.
- **Repeatable:** guard paths fail safely.
- **Integrity gap:** a newly registered hazardous tool without an `OWNER_CAPABILITY_TOOLS` entry is silently un-attributed, and a renamed tool is silently unblocked (SOLO-03).

## What works
Owner recovery disclosure is fixed;Night wellbeing passes and critical wake are live.

## What is broken or missing
SOLO-03 (Medium) — static capability map without registry-name validation.

## How to fix
Add a registry-name integrity check at tool-registry install time using the pattern in `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`/`registeredToolNames`, failing closed on unknown or renamed hazardous tools.

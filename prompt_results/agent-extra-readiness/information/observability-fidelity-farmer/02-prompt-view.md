# Stage 2 — Prompt view

Question: does `applyObservability` change only the prompt view and leave canonical state untouched?

## What works

- **Live caller chain for the prompt:** `src/farmbench/providers/session.ts#runProviderDay` → `src/farmbench/providers/prompt.ts#buildDayPrompt` → `cachedObservation(session.run.state, {...})` (lines 523–539) → `applyObservability(rawObservation, { level, seed })` (lines 540–543). The observation passed in is a *cached projection of state*, not state itself; `cachedObservation` (`src/farmbench/engine/observe.ts#cachedObservation`, lines 822–841) returns a `WeakMap`-keyed `Observation` object.
- **The transform is a pure copy.** `applyObservability` (`src/farmbench/runner/observability.ts` lines 185–275) builds new arrays/objects with spreads and `filter` (`transformFields` 97–116, `transformHerds` 119–149, `ambiguousAlerts` 162–177, `withoutRecord` 151–159). It never assigns into `observation` or into `FarmState`. `full` returns the input by reference (line 190).
- **Critical-alert disclosure is prompt-only and level-aware.** `buildDayPrompt` computes `unobservableCriticalAlerts` from `rawObservation.alerts` minus the visible ids (prompt.ts lines 544–561) and attaches them to the prompt window (lines 937–939), so a dropped critical alert still carries its id, severity, enabling tool and deadline in the prompt.
- **Noise/drop scheduling is seed-addressed and deterministic.** `unitDraw` hashes `{observability: key}` with `canonicalHash` (observability.ts lines 72–75); `baseKey` includes level, date, tick and seed (lines 86–94, 193).

## What is broken or missing

- **The prompt view is not the only view that is transformed.** The same fidelity projection is also applied to read-tool payloads by the dispatcher (stage 4 / finding F1). If the lens requires tool payloads to remain fidelity-free, this is a contract violation, not a prompt-only effect.
- **`noisy` injects a fabricated alert into the prompt view** (`observability:ambiguous-alert`, lines 168–174) with no `enablingTool` — unlike engine alerts, which are normalized through `noticeEnablingTool`. Recorded as finding F7.
- **`delayed` keeps the current-day transcript in this path** (lines 213–240 leave `activity.transcript` intact) while the generic read path strips `transcript`/`activity` as current-day keys (lines 292–298, 440–442). Inconsistent delayed contract — finding F5.

## Evidence

- `src/farmbench/providers/prompt.ts#buildDayPrompt` lines 523–561, 937–939 (live caller of `applyObservability`).
- `src/farmbench/runner/observability.ts#applyObservability` lines 185–275; `#transformFields` 97–116; `#transformHerds` 119–149; `#ambiguousAlerts` 162–177.
- `src/farmbench/engine/observe.ts#cachedObservation` lines 822–841.
- `lat.md/providers.md#Fidelity and perturbation` lines 59–64; `lat.md/providers.md#Agent observability` lines 73–82.

## Fix

- Reconcile the "prompt-view-only" claim with the dispatcher's read-tool projection (see `findings-and-fixes.md#F1`).
- Add an enabling tool to the ambiguous alert and align the delayed transcript policy (`#F7`, `#F5`).

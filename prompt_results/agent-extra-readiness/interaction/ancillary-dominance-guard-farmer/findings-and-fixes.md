# Findings and fixes — ancillary dominance guard

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain. No runtime probe was run (bun unavailable); see [README.md](README.md).

## F1 — Medium: cap headroom and strike status are invisible; `capCents` mislabels booked income

**File/symbol:** `src/farmbench/engine/observe-views.ts#customHire:1093-1109` sets `capCents: state.extendedSystems?.ancillary?.incomeCents ?? null` (`:1106`). That value is the season income already booked (`finance.ts:2336`), not `phaseAncillaryCapCents` nor `remainingPhaseCapCents`/`remainingSeasonCapCents`. `buildObservation` has no failure/strike field; `dispatcher.ts#ToolSession.failureCounts/lockedCalls:284-285` are internal.

**Live-caller chain:** `observe-views.ts#customHire` feeds `buildObservation`, which feeds every provider prompt and `get_observation`. The true headroom is computed only inside `record_ancillary_income` (`finance.ts:2136-2147`) and returned after a call (`:2365-2369`).

**Impact:** an agent cannot plan repeated ancillary calls against remaining headroom, and the one field that sounds like a cap actually reports earnings. A provider can accidentally spam capped calls without knowing why income stopped.

**Fix:** rename the field to `bookedSeasonIncomeCents` and add `phaseCapCents`, `remainingPhaseCapCents`, `seasonCapCents`, `remainingSeasonCapCents`, `capPhase` and `capDay` to `customHire`, derived from `phaseAncillaryCapCents(state.clock.phase)`, `seasonAncillaryRemainingCents` and `extendedSystems.ancillary`. Expose `strikes`/`lockedCalls` for the session in `Observation`.

## F2 — Medium: fully capped calls return `OK` with zero income and no posting

**File/symbol:** `tools/registry/finance.ts#record_ancillary_income:2207-2227` returns `code:'OK'` with `recordedCents: 0` when `recordedCents === 0 && costCents === 0 && liabilityCents === 0`; the normal branch also returns `OK` with `recordedCents: 0` when cap/season headroom is exhausted (`:2143-2147`, `:2354-2373`). No `postLedgerEntry` runs in the early branch.

**Impact:** a call that earns nothing is indistinguishable by code from a settled call. The agent must parse `recordedCents`/`dominanceBlocked` to notice, which conflicts with the error-model contract that a no-op should be explicit.

**Fix:** return a distinct code such as `ANCILLARY_CAP_EXHAUSTED` with `{recordedCents: 0, remainingPhaseCapCents: 0, ...}` when `recordedCents === 0`, and ensure that code is classified as a non-failure so it still does not increment strikes.

## F3 — Low: dominance guard is only the fixed cap; night cap is unreachable via the tool

**File/symbol:** `engine/ancillary-income.ts#ancillaryDominanceGuard:190-200` returns true only when `grossCents >= phaseAncillaryCapCents(phase)` or season income ≥ `SEASON_ANCILLARY_CAP_CENTS`; `PHASE_CAP_CENTS.night = 3000` (`:26`) is never used by the tool because `finance.ts:2118-2120` remaps night to `evening` (4,500).

**Impact:** the published night cap is dead for tool-driven play, and "dominance" has no dynamic measure beyond hitting a static ceiling, so a farm that earns the cap every phase is never flagged as dominant until the ceiling is reached.

**Fix:** pass the true clock phase into `phaseAncillaryCapCents` if night work is meant to use 3,000 cents, or delete the `night` entry and document the evening mapping; add a `dominanceRatio` field (`seasonIncomeCents / seasonCap`) to observation so the agent sees pressure before exhaustion.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `customHire.capCents` is booked income; no headroom or strike view |
| F2 | Medium | Fully capped call returns `OK` with zero posted cash |
| F3 | Low | Dominance = fixed cap only; `night` cap unreachable via tool |

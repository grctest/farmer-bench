# Findings and fixes — ancillary dominance guard

Re-audited against current `src/` on 2026-11-28. Every finding cites a current file/symbol pair with a live-caller chain or a recorded seed-1 probe.

## F1 — Medium: cap headroom and strike status are invisible; `capCents` mislabels booked income

`src/farmbench/engine/observe-views.ts#customHire:1093-1118` sets `capCents: state.extendedSystems?.ancillary?.incomeCents ?? null` (`:1106`), i.e. season income already booked (`finance.ts:2347`), not `phaseAncillaryCapCents` nor remaining headroom. `buildObservation` has no failure/strike field; `dispatcher.ts#ToolSession.failureCounts/lockedCalls:284-285` are internal. **[source-verified]**

**Live-caller chain:** `observe-views.ts#customHire` → `buildObservation` → every provider prompt and `get_observation`. The true headroom is computed only inside `finance.ts#record_ancillary_income:2149-2155` and returned after a call (`:2370-2378`).

**Impact:** an agent cannot plan repeated ancillary calls against remaining headroom, and the one field that sounds like a cap actually reports earnings.

**Fix:** rename the field to `bookedSeasonIncomeCents`; add `phaseCapCents`, `remainingPhaseCapCents`, `seasonCapCents`, `remainingSeasonCapCents`, `capPhase`, `capDay` derived from `phaseAncillaryCapCents(state.clock.phase)`, `seasonAncillaryRemainingCents` and `extendedSystems.ancillary`; expose session `strikes`/`lockedCalls` in `Observation`.

## F2 — Medium: fully capped calls return `OK` with zero income and no posting

`tools/registry/finance.ts#record_ancillary_income:2210-2227` returns `code:'OK'` with `recordedCents: 0` when `recordedCents === 0 && costCents === 0 && liabilityCents === 0`; the normal branch also returns `OK` with `recordedCents: 0` when cap/season headroom is exhausted (`:2149-2159`, `:2363-2378`). No `postLedgerEntry` runs in the zero branch. **[source-verified]**

**Impact:** a call that earns nothing is indistinguishable by code from a settled call; the agent must parse `recordedCents`/`dominanceBlocked`, conflicting with the error-model contract that a no-op be explicit. Importantly it does **not** increment strikes (code is `OK`), so the suspected lockout trap is absent.

**Fix:** return a distinct non-failure code such as `ANCILLARY_CAP_EXHAUSTED` with `{recordedCents: 0, remainingPhaseCapCents: 0, ...}` and ensure the error-model classifies it as a non-failure so strikes stay untouched.

## F3 — Low: dominance guard is only the fixed cap; night cap is unreachable via the tool

`engine/ancillary-income.ts#ancillaryDominanceGuard:190-200` returns true only when `grossCents >= phaseAncillaryCapCents(phase)` or season income ≥ `SEASON_ANCILLARY_CAP_CENTS`; `PHASE_CAP_CENTS.night = 3000` (`:26`) is never used by the tool because `finance.ts:2118-2120` remaps night to evening (4,500¢). **[source-verified] [runtime-probed]**

**Impact:** the published night cap is dead for tool-driven play, and "dominance" has no dynamic measure beyond a static ceiling.

**Fix:** pass the true clock phase into `phaseAncillaryCapCents` if night work should use 3,000¢, or delete the `night` entry and document the evening mapping; add a `dominanceRatio` field (`seasonIncomeCents / seasonCap`) to observation.

## Now fixed (removed from open findings)

- **Cap clipped calls classified as rejections causing three-strike lockout** — current tool returns `code:'OK'` for capped/exhausted calls (`finance.ts:2210-2227`, `:2363`), so no strike is added. **[source-verified]**
- **Capped calls posting zero cash** — a call clipped by the cap still posts `recordedCents` (the clipped amount); only fully exhausted calls post nothing. **[source-verified] [runtime-probed]**

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | `customHire.capCents` is booked income; no headroom or strike view |
| F2 | Medium | Fully capped call returns `OK` with zero posted cash |
| F3 | Low | Dominance = fixed cap only; `night` cap unreachable via tool |

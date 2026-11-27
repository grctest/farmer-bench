# Stage 3 — Dominance guard

`ancillaryDominanceGuard` must block income from dominating a season at a live boundary.

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income` says a dominance guard keeps ancillary work a buffer, not a strategy.

## Source-verified chain

- `engine/ancillary-income.ts#ancillaryDominanceGuard:190-200` returns true when `grossCents >= phaseAncillaryCapCents(phase)` **or** `seasonIncomeCents >= seasonCapCents` (default `SEASON_ANCILLARY_CAP_CENTS = 4_000_000`, `:34`).
- Live caller: `tools/registry/finance.ts#record_ancillary_income:2124-2127` passes current phase, `seasonIncomeCents` (from the persisted `ancillary` record at `:2121-2123`) and the default season cap.
- The guard result is used at `:2140-2141` to compute `dominanceBlocked = dominanceTripped && (remainingCap === 0 || remainingSeasonCap === 0)`, and at `:2316-2332` to emit a high-severity `ANCILLARY_DOMINANCE` notice when tripped but not yet blocked and nothing was recorded earlier in the phase.
- The actual money ceiling is `recordedCents = min(capped.incomeCents, remainingCap, remainingSeasonCap)` (`:2143-2147`), so income cannot exceed the phase or season cap even if the guard boolean were false.

## Verdict

**Functional but thin.** The guard is live and drives a notice, while the hard ceiling comes from the cap arithmetic; "dominance" is defined purely as hitting a fixed cap (F3).

# 03 — Dominance guard

Stage: trace `ancillaryDominanceGuard`; does it actually block income from dominating a season at a live boundary?

## Contract

`lat.md/enterprise-economics.md#Ancillary income` says `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard` "stops ancillary income from dominating the score" and that `phaseAncillaryCapCents` caps income per phase. The season ceiling is `SEASON_ANCILLARY_CAP_CENTS = 4_000_000`.

## Live caller chain

| Caller | Symbol | Effect |
|---|---|---|
| `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income`) | `ancillaryDominanceGuard(grossCents, phase, seasonIncomeCents)` | sets `dominanceTripped` / `dominanceBlocked` and emits the `ANCILLARY_DOMINANCE` notice |
| `src/farmbench/engine/diversified-enterprises.ts` (`hostAgritourism`) | `ancillaryDominanceGuard(grossRevenueCents, phase, seasonIncomeCents)` | reports `dominanceTripped` in the tool data |

The helper is therefore **not dead**; it is live on both public settlement paths. It is also imported by `src/farmbench/public/engine.ts` and `engine-misc.ts` and covered by unit tests.

## What works

- The guard's predicate matches its contract: true when `grossCents >= phaseAncillaryCapCents(phase)` **or** `seasonIncomeCents >= seasonCapCents` (`source-verified`: `ancillary-income.ts#ancillaryDominanceGuard`).
- The actual truncation is implemented by `Math.min(capped.incomeCents, remainingCap, remainingSeasonCap)` in `record_ancillary_income` (and the equivalent `Math.min` in `acceptCustomJob` and `hostAgritourism`), so no path can record income above the phase cap or season ceiling.
- At the season boundary the guard/model blocks: with `ancillary.incomeCents = 3_999_000`, a morning call records `1000` (`seasonIncomeCents: 4000000`, `remainingSeasonCapCents: 0`), and all later calls record `0` with `dominanceBlocked: true` (`runtime-probed`).
- Persisted state is re-checked: `src/farmbench/engine/state/invariants-extra.ts#assertAncillaryAndLabourSeams` rejects `incomeCents > SEASON_ANCILLARY_CAP_CENTS` and `recordedThisPhaseCents > phaseAncillaryCapCents(phase)` (source-verified).

## What is broken or missing

1. **The guard itself is advisory, not a blocker.** In `record_ancillary_income`, `dominanceBlocked = dominanceTripped && (remainingCap === 0 || remainingSeasonCap === 0)`; the posting decision never consults the guard directly. A reader expecting `ancillaryDominanceGuard` to be the stop-gate finds that the real gate is the cap arithmetic. This is acceptable behaviour but makes the published helper's name misleading and hides where the invariant lives.
2. **The dominance notice fires on the cap-consuming call, not the first blocked call.** `record_ancillary_income` only adds `NOTICE-ANCILLARY-DOMINANCE-*` when `dominanceTripped && !dominanceBlocked && alreadyRecorded === 0`, i.e. on the first call that earns the cap. Subsequent calls that earn nothing have `dominanceBlocked: true` and add no notice (`runtime-probed`: notice present after call 1; calls 2–4 recorded 0 and added nothing).
3. **No season-projection read.** The guard compares a fixed 4,000,000-cent ceiling to booked season income; it does not compare ancillary income to farm earnings/NAV. "Dominance" is therefore an absolute annual ceiling, not a ratio tested at scoring time (design observation; not a functional bug under the current contract).

## Fix

- Either rename/document `ancillaryDominanceGuard` as a threshold predicate (e.g. `ancillaryCapReached`) and keep the capped-amount logic as the sole gate, or have it return a structured verdict (`{blocked: boolean, reason: 'phase' | 'season'}`) and make the handler branch on it.
- Emit the dominance notice when a call is actually blocked (`dominanceBlocked` true) in addition to (or instead of) the cap-consuming call, so an agent sees the consequence at the moment it earns zero.
- Add a season-cap check to scoring/validity if "dominance" is meant as a comparative guard rather than a fixed ceiling.

## Evidence

- `source-verified`: two live callers as listed above; no other production caller.
- `runtime-probed`: call 1 `dominanceTripped: true, dominanceBlocked: false`, cash +6000; calls 2–4 `dominanceBlocked: true`, `recordedCents: 0`, cash unchanged.
- `runtime-probed`: season boundary call records `1000`, then `0`, `dominanceBlocked: true`.

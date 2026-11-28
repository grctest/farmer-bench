# Stage 3 — Introductions (seasonal predation)

## Intent

`lat.md/events-markets.md` intends fox raids and wildlife introductions to drive disease and losses, with the flags visible to the agent.

## Verified implementation

- `livestock.ts:357-368` resolves `wildlife`, `foxRaid` and `diseaseOutbreak` event flags via `isEventActive` and feeds them into herd pressure. `source-verified`.
- `predationIntroductionMultiplier(herd)` (`predation.ts:718`) is consumed by the nightly tick for disease (`livestock-tick.ts:906`). `source-verified`.

## Verdict

**Partial.** The flags are wired into simulation but **absent from observation**: grep finds no `activeFoxRaid` / `activeWildlife` in `observe.ts`, `observe-views.ts` or `foundation.ts`. Finding **F4** (LOW) — the agent cannot see an active raid before losses.

## Fix

Add `activeFoxRaid` / `activeWildlife` to the herd view from the same event flags resolved in `livestock.ts:357-368`.

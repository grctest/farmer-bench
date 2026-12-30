# 01 — Standing contract

## Documented contract

- `lat.md/information-programs.md#Advice and rumours`: advice sources differ in accuracy and bias, published advice omits hidden truth, rumours carry explicit reliability.
- `lat.md/community-welfare.md#Counterparty reputation`: reputation adjusts prices and terms *per counterparty* and is earned through sale behaviour; scores are bounded and banded.

The prompt lens reads these together as "advisor standing is a live trust signal that changes advice weighting".

## What the code does

- `src/farmbench/engine/advisories.ts#standingRating` (line 57) computes a band from the farm's own finance snapshot:
  - `poor` when `cashCents < -200_000` or `debtCents > operatingLineCents`
  - `watch` when `cashCents < 0` or `debtCents > 0`
  - `good` otherwise
- `STANDING_WEIGHT` (`advisories.ts:72`) maps `good → 1`, `watch → 1.25`, `poor → 1.5`.
- Live callers:
  - `get_standing` → `src/farmbench/tools/registry/observe.ts:1519` (invoke at ~1525)
  - `get_advice` → `src/farmbench/tools/registry/info-advice.ts:411`
  - dashboard turn context → `src/_elysia/app/src/sessions/observation.ts:6108`
- `get_standing` payload publishes `standing`, `cashCents`, `debtCents`, `operatingLineCents`, plus `reputation` (per-counterparty scores via `reputationReport`) and `community`.
- Tool registration is live: `src/farmbench/tools/registry.ts:135` (`observeToolEntries`) and `:145` (`infoAdviceToolEntries`).

## Finding

The published band is **not an advisor standing**. It is the farm's own instant credit posture; it does not come from an advice source's accuracy, behaviour, or `reputation` score. `get_standing` does publish per-counterparty `reputation` records, but no advice path reads them (see [06](06-reputation-link.md)). A source's accuracy and bias are fixed constants in `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:51`) and are never weighted by a standing.

`runtime-probed` (seed 1, `probes/probe-standing-advice.seed1.ts`): a cold seed-1 farm reports `standing: "good"` with `cashCents: 10000000`, `debtCents: 0`, `operatingLineCents: 5000000`. Editing only `debtCents` while keeping cash constant moves the band `good → watch → poor` (`good`/`watch`/`poor` arms all reproduce `appliedWeighting` 1 / 1.25 / 1.5).

## Fix

Either (a) rename the concept in docs/payloads to a "credit standing" that is explicitly farm-level and not an advisor trust signal, or (b) wire the band to counterparty reputation per advice source and re-document `standingRating` as an advisor-standing resolver. See `findings-and-fixes.md` F2.

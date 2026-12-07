# Stage 6 — NAV haircut

Does structure damage actually lower asset value and NAV, or is it cosmetic?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `resaleValueCents` on structures |
| Reachable | Yes | `applyStructureConditionWrite` (`src/farmbench/engine/machinery.ts:521`) |
| Executed | Yes | Storm, flood, fire, wear all route through it |
| Effective | Yes | Resale recomputed from stable basis × condition (`machinery.ts:525-531`) |
| Observable | Yes | `observe-views.ts:1862` |
| Settled | Yes | NAV sums structure resale (`scoring.ts:282-288`) |
| Repeatable | Yes | Deterministic |

## Per-stage trace

- `applyStructureConditionWrite` stamps condition and recomputes
  `resaleValueCents = basis * condition / 100`, keeping `fullResaleValueCents`
  so a damaged-basis repair cannot mint NAV (`machinery.ts:515-533`).
- Storm damage reports `writeDownCents` = old minus new resale
  (`infrastructure-assets.ts:1276-1279`).
- NAV reads structure resale (`src/farmbench/engine/scoring.ts:282-288`).
- Repair restores condition and resale (`infrastructure-assets.ts:1479-1508`).

## What works

Damage is not cosmetic: it reduces resale value and therefore NAV, and repair is
a priced, condition-aware path. Fully functional.

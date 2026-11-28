# Stage 6 — Observation (seasonal predation)

## Intent

`lat.md/tool-domains.md` intends risk bands, introductions and hygiene alerts to surface before losses, through one consistent projection.

## Verified implementation

- `predationRiskBand` (forward) is published by `observe-views.ts:2249-2256`; `observe.ts:927-929` declares the fields. `source-verified`.
- `manage_predation action=risk` emits a forward view (`tools/registry/predation.ts:119-127` → `predationRiskView`). `source-verified`.

## Verdict

**Partial.** Two gaps:

- **F2 (MEDIUM):** `get_herd_status` still emits `predationRiskBand` from event counts (`foundation.ts:525-530`) while `buildObservation` uses `nightlyRiskPct` and `manage_predation risk` uses the full forward view. The same farm can read `low` in one tool and `high` in another. `source-verified`.
- **F4 (LOW):** `fox_raid`/`wildlife` event flags are absent from observation (stage 3). `source-verified`.

## Fix

Centralize the band in one helper consumed by `observe-views.ts`, `foundation.ts` and `registry/predation.ts`; add the active event flags to the herd view.

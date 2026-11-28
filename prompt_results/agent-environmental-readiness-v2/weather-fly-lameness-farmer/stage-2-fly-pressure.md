# Stage 2 — Fly pressure (weather–fly–lameness)

## Intent

`lat.md/livestock-systems.md` states fly strike begins in hot months and is not opt-in; `programmePenalties` should apply a strike penalty whenever a fly season is active.

## Verified implementation

- `herdDiscipline` (`engine/livestock-husbandry.ts:156`) computes `flySeason: isFlySeason(weather.tMaxC)` and `currentFlyWindowId: flyWindowId(yearIndex, weather.tMaxC)` from live daily weather (`:395,410`). `source-verified`.
- `programmePenalties` (`:783-842`) adds a fly-control penalty when `flySeason && flyWindowId !== currentFlyWindowId && !flyControlFresh`, with species-specific strike bands and mortality (`:806-817`), eased for shorn sheep (`:813-820`). `source-verified`.
- `herdDiscipline` invokes penalties in the nightly tick (`livestock-tick.ts:722`), so the hot gate is live and consequential. `source-verified`.

## Verdict

**Partial.** Two gaps:

- **F1 (HIGH):** a beef/dairy herd with no programme takes *no* strike penalty. The unmanaged worst-case branch is gated on `sheepFlySeason` (`livestock-husbandry.ts:416`), so non-sheep ruminants escape the hot-month penalty entirely — contradicting "never opt-in". `source-verified`.
- The warning notice for the unmanaged branch is emitted (`livestock-tick.ts` notice `'fly season with no parasite programme: call manage_livestock action=fly_control'`, `livestock-husbandry.ts:441`), so the enabling tool exists; widen the branch, keep the notice.

## Fix

Widen the `else if (sheepFlySeason)` branch (`:416`) to all ruminants, keep species-specific strike/mortality bands, and preserve the `manage_livestock action=fly_control` enabling notice.

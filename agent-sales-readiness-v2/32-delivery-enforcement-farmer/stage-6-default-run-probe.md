# Stage 6 — Default-run probe

The agent runs a plain default season and checks whether `sell_spot` silently settles direct. **Source-verified yes; runtime evidence unavailable.** The engine predicate says `standard` is enforced, but the sale tool's `hasDeliveryOptIn` check omits `standard`, so a run with no elevator state, no delivery flag and no haul work order opts itself out and settles direct.

## What works

- `sell_spot` rejects caller prices (`:132-144`) and uses the engine quote (`:151-155`) regardless of enforcement, so the direct settlement is at least honestly priced.
- `deliveryEnforcementEnabled` is exposed in `haul_load`/`settle_elevator` results through `effectiveDeliveryEnforcement` (`logistics.ts:692-695,1292-1295`), so a producer can see the engine-side value.

## What is broken or missing for an AI agent

- `hasDeliveryOptIn` (`markets-tool-sell-spot.ts:63-94`) requires `state.elevator`, a `...delivery...` config id or extended flags; none is seeded in a plain run, so `noHaulInfrastructure` is true and `enforceDelivery` is forced false (`:173-184`). The `DELIVERY_REQUIRED` branch is therefore never evaluated in a default season.
- An explicit `enforceDelivery:false` also reaches the engine raw override and returns false (`market-system.ts:76`), so a future run mandate could still be defeated by a caller.
- The runtime probe could not confirm the transcript (F-08): three `--seed 1` attempts failed with injected I/O errors.

## How to fix

1. Replace the local opt-out with a stored run-level flag and read it in both engine and tool.
2. Use escalate-only enforcement in `sell_spot` so `false` cannot disable a mandate.
3. Re-run the fixed-seed probe on a stable mount and commit a two-run transcript (default vs enforced) showing cash with and without a booking. [[lat.md/validity-evidence#Baselines]]

## Evidence

Source-verified: `markets-tool-sell-spot.ts:50-62,63-94,132-144,151-155,169-184`; `market-system.ts:69-102`; `logistics.ts:692-695,1292-1295`. Probe attempts and errors recorded in [findings-and-fixes.md](findings-and-fixes.md#F-08). [[lat.md/agent-readiness#Sales and valuation prompts]]

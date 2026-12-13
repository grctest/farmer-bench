# Stage 6 - Default-run probe

**Question:** in the default run, does `sell_spot` silently settle direct and skip delivery entirely?

**Answer:** yes, at the opening of a plain standard run - even though the engine's enforcement function returns true. This is the confirmed seam.

## What the source says (source-verified)

1. `buildStartingState` stamps `configId: 'standard'` and creates no `elevator` seam (`src/farmbench/engine/scenario.ts:764`).
2. `deliveryEnforcementEnabled` returns true for `configId === 'standard'` (`src/farmbench/engine/market-system.ts:282`).
3. `sell_spot` first computes `hasDeliveryInfrastructure` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:85-105`), which does not know the `standard` rule and is false without an `elevator` seam, then forces `enforceDelivery = false` (`:288-293`).
4. With enforcement false, the sale skips the `DELIVERY_REQUIRED`, ranking and queue branches and settles the lot directly (`:342-380`, `:732-744`, `:750-779`).
5. `scheduleHaul: true` is only read inside the skipped branch (`:343-346`), so it is silently dropped and not echoed as ignored (`CALLER_SPOT_OVERRIDE_ARGS`, `:108-121`).

## What this means for the agent

- A fresh `--seed 1` run can sell grain for cash immediately, with no booking and no haul, which is what the prompt's persona is supposed to test against.
- Passing `enforceDelivery: true` switches the gate on even without infrastructure (`:288-293` -> `effectiveDeliveryEnforcement`), and once any haul has created `state.elevator`, later sales enforce by default.
- The setting cannot be observed before acting (M32-04).
- The Night missed-window pass does not consult the flag at all (`market-system.ts:552-555` on the Night tick): if the agent books a delivery in a direct-settlement run and fails to haul it, the 8 c/bu penalty and standing drop still apply even though `sell_spot` would not have required delivery.

## What a two-run probe would compare (not run here)

- Default run: `sell_spot` returns `OK`, cash rises, no `DELIVERY_REQUIRED`, no booking, no standing change from delivery.
- Enforced run (`enforceDelivery: true`): `sell_spot` without a delivered lot returns `DELIVERY_REQUIRED`; booking and hauling then produce freight/handling cash out and a settlement cash in; a missed window lowers standing.
- The two runs should have the same seed and differ only in the flag.

This batch forbids running the two seasons, so the comparison is stated, not measured.

## Evidence

- Source symbols: `hasDeliveryInfrastructure`, `deliveryEnforcementEnabled`, `effectiveDeliveryEnforcement`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:134`) -> `hasDeliveryInfrastructure` (`:288-290`) -> `enforceDelivery` (`:291-293`).
- Checked-in tests read as evidence (not run): `tests/unit/sales-tails-delivery.test.ts:66-105` (elevator present), `tests/unit/engine/physical-delivery-hauling.test.ts:50-105` (elevator present for the refusal).
- No dispatcher probe was run.

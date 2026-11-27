# Stage 5 — Rotation

**Question:** do `checkRotation` / `paddockWaterShare` actually rest frozen paddocks?

## Source-verified mechanics

- `checkRotation(paddock, { tMinC })` (`src/farmbench/engine/grazing.ts:361-398`) refuses a paddock when the fence is down, when `waterFreezeFraction(tMinC, paddock.waterHeated) >= 0.5` (code `WATER_FROZEN`), or when rest days < 21.
- `paddockWaterShare({ tMinC, waterHeated })` (`:401-409`) returns `1 - frozen*0.9`, so a heated paddock holds full share.
- Tool wiring: `src/farmbench/tools/registry/housing.ts:476-480` and `:555-556` call `checkRotation` with a caller-supplied `tMinC`, and publish `drinkableWaterShare` via `paddockWaterShare` (`:535,566`).

## Gaps / broken — high severity

- **Default `tMinC = 10` disables the freeze gate.** `housing.ts:476-479` and `:555` use `numberArg(input, 'tMinC', 10)`. A `move_herd` call without an explicit `tMinC` sees `waterFreezeFraction(10)=0`, so a paddock frozen solid is accepted and the herd rotates onto locked water. The engine gate is real but the tool surface defaults it away.
- `intercropping.ts:293` calls `checkRotation` with its own tMin source; audit that path separately if cover-grazing is in scope (out of scope for this persona).

**Verdict:** broken by default at the tool boundary — the agent must manually pass `tMinC` on every move for the freeze refusal to fire. **Runtime-probed: none.**

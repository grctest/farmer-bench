# Stage 5 — Cross-season persistence

**Result: fully functional** for the *settled* resistance / seedbank state
(source-verified; no runtime probe). Cross-season **projection** is not part of
this stage — see stage 3.

Resistance persists across tick, phase and year boundaries because it is
rebuilt from persisted completed work orders rather than a transient scalar.
The same-mode streak resets at a year boundary by design; the accumulated
per-mode factor does not.

## Evidence matrix

| Claim | Source symbol / evidence | Evidence class |
|---|---|---|
| Persists across tick | `runTick` advances clock then runs systems; `assertStateInvariants` validates every tick (`tick.ts:83–119`) | source-verified |
| Persists across phase | work orders carry `lastProgressTick`; `clockAtTick` derives `yearIndex`/`day`, so completion history survives phase changes | source-verified |
| Persists across year boundary | `agronomy.ts#priorYearSpraysByMode` (531–567) selects all orders with `yearIndex < currentYear`; `fieldMoaResistance:627–675` folds those into the `resistance` map before current-year orders | source-verified |
| Same-mode streak resets at boundary | `fieldMoaResistance:640–643`: `if (year !== priorYear) { priorYear = year; lastPriorMode = undefined; priorStreak = 0; }` | source-verified |
| Mechanical relief persists | `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` applied to every mode on each completed `weed` order (`:645–657`, `:692–704`) | source-verified |
| Seedbank/carryover persistence | night writers update `field.weedSeedbank`/`field.herbicideCarryover` incrementally (`agronomy.ts:1481–1497`); no year reset | source-verified |
| Second-season consequence is state-derived | same-mode carry + mechanical relief are deterministic functions of prior orders; a second-season season path from the same seed reproduces them | source-derived (not runtime-probed) |
| Advisory prior-year readout | `agronomy.ts#priorYearResistanceAdvisory` (582–612) reports per-mode uses/flags/advisory when label metadata is missing | source-verified |

## Complete trace

- **Exposed:** the state is exposed through `scout_field` (`resistance`) and
  `get_field_status` (`weedRisk`) in any phase; a second season is reached by
  the normal clock (`advancePhase` / day 365 rollover) — no special tool.
- **Reachable:** an agent can act in season 1, advance to season 2 and read the
  carried state; no hidden unlock.
- **Executed:** `fieldMoaResistance` is invoked by the spray gate, observation
  and invariants on every read; the nightly writers run on every tick.
- **Effective:** repeated full-rate same-mode sprays build resistance from the
  second consecutive use (`resistanceFactorAfterSpray` streak ≥ 2); under-dose
  and tank-mix conflict add their increments; completed mechanical weed passes
  reduce each mode's factor by `0.1` per pass.
- **Observable:** `observe-alerts.ts:4010–4049` publishes `sameModeResistance`
  and the last spray with `modeOfAction` and year/day; `priorYearResistanceAdvisory`
  names missing historical metadata.
- **Settled / durable:** resistance is not a stored scalar that can drift from
  its source orders — it is recomputed. The mechanical `weedResistance` stamp
  persists as a field seam with `yearIndex`/`day` and is idempotent by order id
  (`crop-operations.ts:194–195`).
- **Repeatable / economical:** a second season from the fixed seed is
  deterministic; technical repeatability is supported, economic profitability
  is **not** runtime-probed (stage 8).

## Notes

- Because `fieldMoaResistance` returns the **peak** across modes, rotating to a
  fresh mode does not lower an already-high peak; the documented recovery is a
  mechanical weed pass (`0.1`/pass) — see WR-05 in `findings-and-fixes.md`.
- No finding in this stage. The earlier "resistance is not carried across
  seasons" premise is resolved in current source.

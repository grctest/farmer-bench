# Consequence audit — farm structures, fuel and energy

Prompt: `prompts/consequences/equipment/12-farm-structures-fuel-and-energy.md`.
Re-derived directly from current `src/` and `lat.md/` on 2026-12-28. Source-first; no runtime
probe was authorized.

## Run identity

| Knob | Value |
|---|---|
| Seed | `1` (repeat `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | `standard` (canonical) |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days (730 days used for year-boundary claims) |
| Realism | `realism_v1` only where its extra seams matter (not required here) |
| Runtime probe | **not performed** (no operator authorization) |

## Evidence classes

- **source-verified** — every claim in this report was traced to a live symbol, caller and
  persisted-state write in current `src/`.
- **committed-artifact** — not used as proof.
- **runtime-probed** — none. No fixed-seed dispatcher probe, test, lint, typecheck or provider was run.
- **historical** — the prior report in this folder (shallow `src` symbol-presence check) is treated
  as a historical lead only; see `findings-and-fixes.md#resolved-since-prior-audit`.

## Verdict

**Partially functional** (source-verified).

- **Technical:** the core chains are implemented and wired: opening structures and condition/resale
  basis, monthly wear, storm and flood damage with protection, structure repair via the construct
  work-order gate, grain-bin spoilage factor and store refusal, yard-tank leak settlement, generator
  and grid-outage gating, protected-cultivation climate/disease loop, digester/solar/wind contracts.
  Specific chains are broken or partial: the opening `perimeter_fence` structure is never read by
  any caller; no live writer ever creates a contaminated fuel lot (only the opening clean lot), so
  the `FUEL_CONTAMINATED` exit gate is unreachable; the `water_system` structure only gates supply at
  condition 0 instead of derating progressively; and a `fire` event both burns one structure (25 pts)
  and re-applies it through the storm-damage path, double-charging that structure.
- **Economic:** not re-probed. Source pricing paths (condition-scaled resale, repair cost, sandbag
  cost, leak containment/cleanup, generator fuel, greenhouse energy/service/residual, energy
  contracts) reconcile to single ledger/money authorities on inspection, but no NAV was recomputed
  at runtime.

## Scope and per-asset coverage

The six opening `scenario.ts#STRUCTURES` rows (`barn`, `machine_shed`, `grain_bin_hopper`,
`fuel_tank`, `water_system`, `perimeter_fence`), the four `PROTECTED_STRUCTURES` kinds
(`greenhouse`, `high_tunnel`, `nursery`, `cold_frame`), the energy assets (`solar`, `wind`,
`ENERGY_TECHNOLOGIES`, digester, generator) and the power seam are covered. Crops, livestock,
finance and weather appear only as coupling paths.

Per-asset condition decay, weather/fire/flood damage, shelter loss, repair cost, insurance/refusal
and year-boundary persistence are covered in `causal-chain-matrix.md`.

## Files

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Caveats

- No runtime probe was authorized, so ordering/eq/idempotency claims are read from source, not
  measured. Replay and year-boundary claims are inferred from the clock/rollover code paths.
- `solar`/`wind` and the grid-export meter were traced at the settlement seam only; they are not
  shower/damage assets.
- The contract for the yard fuel tank is `capacity 2,000 L` in `scenario.ts` and
  `YARD_TANK_CAPACITY_L = 2000` in `machinery.ts`; they agree today, but the tool reads the constant,
  not the structure row (`findings-and-fixes.md#F-09`).
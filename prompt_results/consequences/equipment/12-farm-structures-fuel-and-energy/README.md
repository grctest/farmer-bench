# Consequence audit - farm structures, fuel and energy

Source-first audit of decayed, storm-damaged, flooded, leaking, unfueled or
powerless fixed farm assets: barn, machine shed, hopper bin, fuel tank, water
system, perimeter fence, protected cultivation and the solar/wind/digester/
generator energy seams, followed from public action through shelter loss,
spoiled contents, contamination, outage, repair, refusal, ledger and NAV.

## Scope

Opening `src/farmbench/engine/scenario.ts#STRUCTURES` (source-verified):
`barn` (2,000 sq_ft, condition 70, 2,500,000c), `machine_shed` (3,000 sq_ft, 70,
2,000,000c), `grain_bin_hopper` (1,000 bu, 70, 800,000c), `fuel_tank`
(2,000 L, 80, 300,000c), `water_system` (1 farmstead, 70, 500,000c),
`perimeter_fence` (40 ac, 60, 400,000c). Opening infrastructure assets
`src/farmbench/engine/scenario.ts#OPENING_INFRASTRUCTURE`: `grain_bin`,
`silo` (condition 70). Opening diesel lot `L-001`: 1,000 L, summer grade,
0% contamination, `clean` (`scenario.ts#OPENING_DIESEL_LOT`). Protected
cultivation kinds `greenhouse`/`high_tunnel`/`nursery`/`cold_frame`
(`src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES`); energy
sites `solar`/`wind` (`#ENERGY_TECHNOLOGIES`), digester and generator.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeat seeds `2`, `3` specified by the prompt, not executed (no probe authorized) |
| Ruleset | `standard` difficulty label; `resolveRunConfig` returns `rulesetId: 'realism_v1'` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, source-verified) |
| Opening scenario | canonical `standard` via `scenario.ts#buildStartingState`, clock `yearIndex 0, day 1, morning, ticks 0` (`clock.ts#initialClock`) |
| Observability / detail | observability `full`; livestock detail declared default `herd`, resolved `individual` by `realism_v1` (`run-config.ts#resolveRunConfig`) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary claims |
| Opening NAV | Not recomputed: full NAV needs live appraisal/land/inventory pricing and no runtime probe is authorized. Source-derived floor from opening cash (10,000,000c) plus structure resale (6,500,000c) = 16,500,000c before inventory, machinery, land, receivables and obligations. |

## Evidence classes

- **source-verified** - read directly in current `src/farmbench/**` (all
  technical claims below unless marked otherwise).
- **committed-artifact** - catalog data or committed docs (`catalog/data/
  equipment.json`, `lat.md/*`).
- **runtime-probed** - none. Runtime behaviour was NOT re-probed; no probe was
  authorized. No tests, lint, typecheck, `lat check`, full checks or providers
  were run.
- **historical** - prior `prompt_results/` text, used only as leads.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** All six opening structures
  persist with condition/resale and weather/flood stamps; storm and flood
  damage are capped and once per event; monthly wear, barn capacity loss,
  machine-shed lay-up cover, water/pump gating, grid outage with generator
  backup and load shedding, greenhouse fault/residual/service and metered
  energy settlement are live. But the opening hopper bin is not linked to the
  opening `grain_bin` asset, the opening `perimeter_fence` structure has no
  live consumer at all, and protected-cultivation yield/frost/climate
  benefits survive destruction of the structure.
- **Economic result: partially functional.** Repair/sale/insurance/energy
  paths are engine-priced and once-keyed, but yard-tank leak cash is settled
  from a different litre formula than the physical draw and the documented
  cleanup restore is never applied, so cash leaves without fuel returning.

## Highest-severity findings

1. **High** - `machinery.ts#fuelTankLeakLitres` (draw) and
   `fuel-pricing.ts#tankLeakLossLitres` (bill) disagree; `restoredLitres` has
   no consumer. Condition 20 draws ~2 L but bills 82,000c for 40 L.
2. **High** - opening `grain_bin_hopper` has no `infrastructureAssetId`, so
   `failedStorageSpoilageFactor` never prices the opening `grain_bin` failure
   and `store_grain` accepts into the hopper while that asset is failed.
3. **High** - `perimeter_fence` is written only by `scenario.ts`; no escape,
   predation, theft or compliance path reads it.
4. **High** - `protectedYieldFactor`/`frostBufferC`/greenhouse climate read
   only the structure kind, never the `structures[]` condition, so a destroyed
   greenhouse still yields 1.35x with a +4 C frost buffer.
5. **Medium** - incident playbook asset effects are farm-wide and largely
   permanent: `sandbag` protects every structure, `move_machinery` protects
   every machine, and `check_cold_chain` stamps `coldStore: true` on every
   structure forever, halving all future flood damage.
6. **Medium** - fuel contamination is not reachable: no writer stamps a
   contaminated diesel lot or machine fuel quality (`stampMachineFuelQuality`
   has no caller), and `refuel`/`consumeDiesel` never consults
   `fuelLotExitGate` for the burn outlet.
7. **Medium** - a grid outage does not reach bulk-tank or flower-cooler
   cooling; `coolerFailure` is driven only by the `cooler_failure` event.

## Coverage caveats

- No runtime probe: every verdict is source-derived; reachable probabilities,
  exact opening NAV and second-season hashes are not re-measured.
- The fuel contamination and winter-grade lot paths are helper-only in
  current source, so N3/N8 are verified as gates but not as live-producing
  chains.
- `repair_structure` needs a completed construct work order bound to a
  construct-capable loader; the opening fleet has no loader
  (`catalog/data/equipment.json#starting_fleet`, committed-artifact), so
  recovery first requires a capital purchase.

## Files

`gate-01` ... `gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`,
`verification.md`.

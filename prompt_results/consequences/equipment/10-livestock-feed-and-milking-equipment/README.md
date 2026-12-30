# Consequence audit — livestock feed and milking equipment

Static, source-first audit of `prompts/consequences/equipment/10-livestock-feed-and-milking-equipment.md`.
Re-derived from the current tree on 2026-12-28. Prior report contents were a
placeholder shell and were replaced; `prior/` and `probes/` were not present or
touched.

## Verdict

| Result | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the documented public dairy chain is reachable and most feed, milking, cooling, contamination and ledger consequences are live and state-derived, but two of the three assets have no usable breakdown/fire path, bound tank/parlor resale has no unbind recovery, and the donation outlet can carry warm-tank milk outside the shared milk gate. |
| Economic result | **Not verifiable** (no runtime probe authorized). Source-derived capital and upkeep arithmetic is reported; the economic verdict is not re-probed. |

Worst case: a dairy herd with a bound tank, uncalibrated thermostat and unserviced
mixer can lose the whole herd's milk across several Nights, the tank can dump the
load (partial 4–9 °C and full at ≥9 °C), and a fire or mechanical compressor
breakdown cannot actually take the tank apart because no live path writes tank
condition. Snowballing is real for milk quality, SCC, spoilage, feed and cash, but
not for the tank/mixer breakdown chain or for the resale recovery tail.

## Run identity

- Default: seed `1`, ruleset `standard`, observability `full`, livestock detail
  `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
  horizon 365 days.
- Repeat seeds `2` and `3` for any runtime replay; 730 days for carryover and
  `realism_v1` only where its extra seams matter.
- **Runtime behavior is not re-probed in this pass.** No tests, lint, typecheck,
  `lat check`, full check chain or live providers were run. All symbols were
  resolved against current source and committed catalog/`lat.md` artifacts only.

## Evidence classes used

| Class | Meaning |
|---|---|
| **source-verified** | The named `.ts` symbol was read and its caller chain traced in current source. |
| **committed-artifact** | Current committed catalog JSON or `lat.md`/`README.md` documentation. |
| **runtime-probed** | Fixed-seed public-dispatcher execution. **None** in this pass. |
| **historical** | Prior report text only. Used only in "Resolved since prior audit". |

## Covered assets

| Asset / catalog id | Opening state | Public acquisition | Core consequence seam |
|---|---|---|---|
| TMR mixer `tmr_mixer` | not in `starting_fleet` | `buy_machine equipmentId=tmr_mixer` (7-day lead; 3,500,000c new / 1,800,000c used / 78,000c lease) | `mix_tmr` → `tmr-ration` lot + `tmrMix` + `fedTMRUntil`; Night `herdDiscipline` |
| Milking parlor `milking_parlor` | not in `starting_fleet` | `buy_machine` (28-day lead; 9,000,000c new / 4,500,000c used / 200,000c lease) | `manage_livestock action=collect` → `milkAndBlock`, `applyMachineWear`, `rollBreakdown`; Night milk production |
| Bulk milk tank `bulk_tank` | not in `starting_fleet` | `buy_machine` (14-day lead; 2,200,000c new / 1,100,000c used / 50,000c lease) | `manage_dairy bind_tank/service_cooler` → `coolerForHerdWithTank` → `dairyTankTick` / `tankDumpNotice`; `bulkTankOccupancyLitres` |

The opening herd `H-001` is `layer` (`scenario.ts#buildStartingState`). The
documented dairy chain in `lat.md/livestock.md#Dairy and processing` is:
`buy_livestock` (dairy_cow, 6–40 head at 200,000c/head = 1,200,000–8,000,000c)
→ `buy_machine` for parlor and tank (and mixer for TMR) → buy feed →
`mix_tmr` → `manage_livestock action=feed` → `manage_livestock action=collect`
→ `sell_product productId=milk` → Night dairy tick. Opening cash is
`10,000,000c` (`scenario.ts#STARTING_CASH_CENTS`), so buying all three assets new
and six cows (19,700,000c) requires financing (`borrow_operating_line`/lender
tools) or used/leased machines. The chain is reachable but capital-constrained;
this is reported as an economic result, not a technical blocker.

## Report contents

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

- No runtime probes were authorized; all "first effect" and "persists" claims
  are source-verified control-flow claims, not observed hashes.
- `bulk_tank` has no `fuelCapacityL` and no wear writer; `tmr_mixer` has
  `fuelCapacityL: null` in the catalog yet `mix_tmr` defaults to a 100 L tank.
- The catalog prices/lead times and the `lat.md` tool map were read as committed
  artifacts (`equipment.json`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
  `livestock.md`, `livestock-systems.md`, `machinery-labor.md`, `scoring.md`,
  `invariants.md`).

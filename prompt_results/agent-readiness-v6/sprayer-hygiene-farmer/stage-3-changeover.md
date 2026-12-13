# Stage 3 - Changeover

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `manage_sprayer action=clean` (`src/farmbench/tools/registry/sprayer-hygiene.ts:91-110`), `spray_field` (`field-work.ts:...`) |
| Phase | `M/A/E` |
| Engine | `changeoverReason` (`src/farmbench/engine/sprayer-hygiene.ts:265-295`), `cleanSprayer` (`:589-650`), `recordSprayResidue` (`:229-263`), `recordContamination` (`:296-341`), `contaminationFactor` (`:343-365`) |
| Gate | `createSprayWorkOrder` -> `changeoverReason(state, sprayerMachineId, productId)` (`registry-work-orders.ts:1864-1875`) |
| Cost | fixed `CLEANOUT_COST_CENTS` (4,000) with cash gate (`sprayer-hygiene.ts:39-41,597-603`) |
| Override | `uncleanOverride`/`unclean_override` explicit boolean (`registry-work-orders.ts:1865-1870`), recorded in the effect and priced at completion (`crop-operations.ts:1327-1365`) |
| Residue write | completion writes the applied product's mode on the registered machine (`crop-operations.ts:1363-1367`, `applySprayWorkOrder`) |
| Contamination | only on `uncleanOverride` completion, seeded 45% roll, capped at 0.2 (`sprayer-hygiene.ts:296-341,50`), applied to efficacy via `sprayEfficacyMultiplier` (`:886-900`) |

## Traced behavior

- Incompatible residue mode refuses with `UNCLEANED_CHANGEOVER` unless the
  explicit override is set.
- Cleaning clears the machine's residue and its per-machine contamination, and
  re-derives the field roll-up as the strongest remaining machine
  (`sprayer-hygiene.ts:608-640`).
- Retry after cleaning works because the refusal is derived from live residue.
- Failed bookings do not leak inventory or violations: the refusal happens
  before work-order creation and inventory reservation
  (`registry-work-orders.ts:1864-1875` precedes the inventory check at
  `:1988`).

## Findings

- **S36-R3 (Medium):** the gate is keyed on the registered machine's residue
  record. An unregistered sprayer never records residue
  (`recordSprayResidue` no-op, `:229-263`) and never refuses, so the agent can
  avoid changeover by not registering. Registration is opt-in, so this is a
  caller-avoidable compliance gap rather than a hard block.
- **M-36-3 (partially resolved):** contamination is now written per machine and
  cleared per machine, but the production efficacy call
  (`src/farmbench/engine/agronomy-spray-efficacy.ts:23-27`) omits `machineId`
  and uses the field roll-up; only `manage_sprayer status` reads the machine map.

## Stage verdict

**Partially functional.** The registered path is correct and priced; the opt-in boundary leaves the gate avoidable.

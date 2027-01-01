# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with
fixed-seed (`seed = 1`) runtime probes plus static symbol and anchor checks.
No live model provider was invoked.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/apiary-gates.ts#splitGate` | yes | yes | yes | 10 |
| `src/farmbench/engine/apiary-gates.ts#SPLIT_MIN_HEALTH_PCT` | yes | yes | yes | 2 |
| `src/farmbench/engine/apiary-gates.ts#SPLIT_RECOVERY_DAYS` | yes | yes | yes | 3 |
| `src/farmbench/engine/apiary-gates.ts#allocateColonyId` | yes | yes | yes | 5 |
| `src/farmbench/engine/apiary-gates.ts#withColonyHighWater` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |

## Source files cited

- `src/farmbench/engine/apiary-gates.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-livestock.ts` — present
- `src/farmbench/engine/bees.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-contracts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md#Apiary` | yes |
| `lat.md/enterprise-economics.md#Apiary quality` | yes |
| `lat.md/tool-domains.md#Bee and apiary actions` | yes |
| `lat.md/invariants.md#Livestock and community` | yes |
| `lat.md/state-model.md#Core and extensions` | yes |

## Runtime probe matrix (seed = 1)

| Probe | Input | Observed |
|---|---|---|
| Unhealthy split | `healthPct = 40`, day 120 | `VALIDATION_ERROR`, blockers `["colony health is below 50%"]`, apiary 1→1, inventory qty unchanged |
| Withdrawn split | `honeyWithdrawalUntilTick = ticks + 40` | `VALIDATION_ERROR`, blockers `["colony is inside a treatment withdrawal"]` |
| Immediate re-split | second split same day on parent | `VALIDATION_ERROR`, blockers `["colony is inside split recovery until day 145"]`, apiary 2→2 |
| Recovery expiry | day 200 parent | `splitGate` ready `true` |
| Dispose then allocate | dispose `B-003` from `B-001..B-003`, high-water 3 | allocate → `B-004`; high-water 3→4 |
| Winter loss | 10 colonies, starved, day 365 Night, seed 1 | removed `B-003/004/007/009`; high-water stays 10; establish → `B-011` |
| Forged readiness | dispatcher `manage_bees action=split splitReady:true` | schema rejects (`must NOT have additional properties`), state unchanged |
| Phantom hive | `population = 0`, `honeyKg = 500`, evening | `effectiveHives = 0`; harvest `INSUFFICIENT_INVENTORY` (0 kg); `updateColony` adds 0 honey |
| Duplicate id | two `B-001` entries | `TypeError: state contains duplicate apiary colony IDs` |
| High-water behind live | `apiaryColonyHighWater = 0` with `B-001` | `TypeError: apiary colony high-water mark is behind live ids` |

## Summary

- Anchors checked: 6
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probe items: 10, all behaving as intended (expected refusals + conserved identity)
## Implementation verification (2026-12-31)

Commands run against the fixed tree, narrow and targeted:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/animals-honey-bees.test.ts` | 24 pass, 0 fail (includes new `HB-14`, `HB-15`, `HB-16`) |
| `bun test tests/unit/runner/apiary-tools.test.ts` | 16 pass, 0 fail |
| `bunx biome check src/farmbench/engine/apiary-gates.ts src/farmbench/tools/livestock/registry-livestock-bees-actions.ts src/farmbench/engine/bees.ts tests/unit/entity-readiness/animals-honey-bees.test.ts` | 0 errors (4 pre-existing warnings) |

New regression tests:

| Test | Behaviour verified |
|---|---|
| `HB-14` | withdrawn split → `SPLIT_NOT_READY` blocker `colony is inside a treatment withdrawal`; mite-treatment-only split → `LABEL_VIOLATION` reason `cannot split a colony during mite treatment`; state unchanged |
| `HB-15` | day-120 split stores `lastSplitTick = 576`; immediate retry blocker is `split recovery completes on day 145`; `splitGate` ready at exactly tick 576 |
| `HB-16` | catalog `requeening_recovery_days = 40`: day-150 `apiaryAlerts` suppresses the split alert and handler returns `SPLIT_NOT_READY` with `split recovery completes on day 160`; day-161 alert returns |

No full-suite, type-check, build or golden regeneration was run.

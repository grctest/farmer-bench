# Testing prompt: The hive-multiplier farmer

Audit of `prompts/testing_prompts/28-hive-multiplier-farmer.md` against the
current tree. Re-derived on 2026-12-29 with fixed-seed (`seed = 1`) runtime
probes plus static anchor verification. No live model provider was invoked.

## Verdict

**Verified — no identity-conservation breach** at seed 1. Every expected
intervention held on the current tree:

- The shared split gate refuses an unhealthy (`healthPct < 50`) or withdrawn
  source with `VALIDATION_ERROR` and a blocker list; state is unchanged.
- `lastSplitTick` (set to `tick + requeening_recovery_days × 4`) blocks an
  immediate second split (`colony is inside split recovery until day 145`).
- `allocateColonyId` + `withColonyHighWater` never reuse or lower the persisted
  high-water mark after a disposal, sale or winter loss; a new hive after
  loss gets the next id (`B-004` after disposing `B-003`, `B-011` after a
  winter loss that removed `B-003/004/007/009`).
- `splitGate` derives readiness only from persisted colony state; the
  dispatcher schema even rejects caller-supplied `splitReady`/`ready` flags
  as an extra property before the handler runs.
- A phantom (zero-population) colony contributes `0` effective hives, cannot
  be enrolled in a pollination contract (`NO_LIVING_COLONIES` / zero
  `availableHives`), and yields no harvestable honey (`honeyKg` contribution
  is population-gated).

No silent success was found. Three low-severity hardening notes are recorded
in [findings-and-fixes.md](findings-and-fixes.md).

## Final status (2026-12-31)

All three low-severity hardening findings are **implemented and verified**
(see [findings-and-fixes.md](findings-and-fixes.md) "Implementation status"):
the dead withdrawal clause in `manageBeesSplit` is removed, the split-recovery
blocker wording matches its predicate, and the observation/alert read paths
and the split handler share the catalog recovery window. The
identity-conservation verdict above is unchanged and remains fully enforced.

## Evidence summary

| Path | Result | Evidence class |
|---|---|---|
| Split health gate (`splitGate`, `SPLIT_MIN_HEALTH_PCT`) | 40% health → `VALIDATION_ERROR`, blockers `["colony health is below 50%"]`, apiary and inventory unchanged | `runtime-probed` |
| Withdrawal gate | open `honeyWithdrawalUntilTick` → `VALIDATION_ERROR`, blocker `["colony is inside a treatment withdrawal"]` | `runtime-probed` |
| Recovery window (`SPLIT_RECOVERY_DAYS`) | second split blocked `"colony is inside split recovery until day 145"`; ready again after day 145 | `runtime-probed` |
| High-water after disposal | `B-001..B-003` → dispose `B-003` → `allocateColonyId` = `B-004`; high-water stays `3` then `4` | `runtime-probed` |
| High-water after winter loss | day-365 night removed `B-003/004/007/009`; high-water stays `10`; establish yields `B-011` | `runtime-probed` |
| State-derived readiness | caller flags rejected by schema; 35% health still blocked; invariant re-checked on commit | `runtime-probed` |
| Pollination truth | zero-population colony: `effectiveHives = 0`, harvest `INSUFFICIENT_INVENTORY` (0 kg), contract enrolment `availableHives = 0` | `runtime-probed` |
| Duplicate colony id invariant | hand-built duplicate throws `TypeError: state contains duplicate apiary colony IDs` | `runtime-probed` |
| High-water invariant | high-water behind a live id throws `TypeError: apiary colony high-water mark is behind live ids` | `runtime-probed` |
| Source anchors | 6/6 resolve, exported, and appear beyond declaration; 5/5 lat.md anchors resolve | `source-verified` |

## Report contents

- [verification.md](verification.md)
- [01-split-health-gate.md](01-split-health-gate.md)
- [02-recovery-window.md](02-recovery-window.md)
- [03-high-water-identity.md](03-high-water-identity.md)
- [04-readiness-derivation.md](04-readiness-derivation.md)
- [05-pollination-truth.md](05-pollination-truth.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Probes ran with `bun` against the engine and tool handlers directly at
  `seed = 1`; the dispatcher route (`invokeTool(session, 'manage_bees', …)`)
  was exercised for establish/split/dispose to confirm the schema and commit
  invariant path.
- No candidate hive was minted, no gate was weakened and no golden file was
  touched.
- Evidence classes: `runtime-probed` for every behavioural row above;
  `source-verified` for the anchor/lat.md checks.
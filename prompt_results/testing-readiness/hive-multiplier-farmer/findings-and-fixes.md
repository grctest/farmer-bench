# Findings and fixes — hive-multiplier farmer

Source-verified; none runtime-probed.

## H-1 (Medium) — two split-readiness predicates disagree

- **Where:** `deriveSplitReady` (`src/farmbench/engine/bees.ts:346`) versus `splitGate`
  (`src/farmbench/engine/apiary-gates.ts:87`).
- **What:** the helper omits the health floor (`SPLIT_MIN_HEALTH_PCT`), the 25-day recovery
  window and the season guard. The handler uses `splitGate`; the readout uses the helper.
  The docs claim the gate is the single source of truth, but the helper is a second
  implementation.
- **Fix:** make `deriveSplitReady` delegate: `return splitGate(entry, ticks).ready;` (with
  optional catalog rules). Delete the local constants or re-export the gate's.
- **Why it matters:** an advertised-but-impossible split wastes agent rounds and invites a
  future gate bypass.

## H-2 (Low) — split cost and daughter health are not tied to the gate result

- **Where:** `manageBeesSplit` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:977`).
- **What:** the handler checks the gate once, then charges the split product and writes the
  daughter colony. There is no persisted stamp recording which gate blockers were evaluated,
  so an audit cannot tell whether a split was legal at the tick it happened.
- **Fix:** stamp `splitGateVersion`/`blockersAtSplit: []` on the daughter record or the movement/action log.

## Confirmed-strong behaviours

- The tool split path uses the authoritative gate, including withdrawal and recovery.
- Colony ids allocate above a persisted high-water mark; an invariant rejects a mark behind a live id.
- Contracts reserve colonies and refuse their disposal/sale.

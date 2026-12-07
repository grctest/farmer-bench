# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

---

## F1 (High) Split recovery window is not enforced

- Id: F1
- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/apiary-gates.ts#splitGate` (113-115),
  `#splitRecoveryUntilTick` (126-131), `#SPLIT_RECOVERY_DAYS` (22);
  `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit`
  (1144-1156).
- Why: The gate only blocks when `lastSplitTick > ticks`, i.e. a future stamp,
  and no writer ever sets `lastSplitTick` (grep finds only the declaration and
  the read). The helper that computes the end of the window,
  `splitRecoveryUntilTick`, is never called. A colony can therefore be split
  again immediately, halving population repeatedly, which is exactly the
  hive-multiplier tactic. `SPLIT_RECOVERY_DAYS` is effectively dead.
- Exact fix: in `manageBeesSplit`, stamp the parent with
  `lastSplitTick: splitRecoveryUntilTick(state.clock.ticks, recoveryDays)`
  (store the window end, not the split instant). In `splitGate`, keep the
  `lastSplitTick > ticks` test once the stamp is a window end, or switch to
  `ticks < (entry.lastSplitTick ?? 0) + recoveryDays * PHASES_PER_DAY` if the
  stamp remains the instant. Use the same `rules?.requeening_recovery_days ??
  SPLIT_RECOVERY_DAYS` in both writer and gate.
- Positive regression: split a healthy colony, then attempt a second split in
  the same phase → rejected with "colony is inside split recovery".
  Negative regression: after 25 days, the split is allowed again.

---

## F2 (Medium) Duplicate live colony ids are not rejected by the invariant hub

- Id: F2
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`
  (347-419).
- Why: The prompt expects duplicate colony ids to fail closed. The only identity
  check is `apiaryColonyHighWater >= highestId` (407-419). Two entries with the
  same `B-n` id and a matching high-water pass. `assertApiaryContracts` builds a
  `Set` of colony ids (525-528), so the duplicate silently collapses instead of
  being reported. Apiary contract selection, pollination counting and any
  id-keyed lookup can then be ambiguous.
- Exact fix: before the high-water check, build
  `const colonyIds = new Set<string>()` and throw when
  `apiary.colony.id` is empty or already present. Mirror the existing
  "colony <id> has invalid condition" error style.
- Positive regression: state with two `B-003` entries throws at the phase
  boundary. Negative regression: unique ids with a high-water equal to the
  maximum validate.

---

## F3 (Low) `deriveSplitReady` is unused and disagrees with `splitGate`

- Id: F3
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/bees.ts#deriveSplitReady` (336-344).
- Why: It derives readiness from state (good) but omits the
  `SPLIT_MIN_HEALTH_PCT` check that `splitGate` enforces, and it has no caller
  anywhere in `src/farmbench`. It is dead code that could later be wired in and
  advertise a split the handler rejects.
- Exact fix: delete it, or make it `return splitGate(entry, ticks).ready;` so a
  single authority governs readiness.
- Positive regression: a colony at 40% health → `deriveSplitReady` false.
  Negative regression: healthy colony → true.

---

## Summary

Critical 0 · High 1 · Medium 1 · Low 1.

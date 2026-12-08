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
- Negative regression: after 25 days, the split is allowed again.
- Re-verified: `apiary-gates.ts:113-115` reads `entry.lastSplitTick` and
  `:126-131` defines `splitRecoveryUntilTick`; `manageBeesSplit` calls
  `splitGate` at `registry-livestock-bees-actions.ts:1025` and the parent update
  at `:1145-1156` never stamps `lastSplitTick` (source-verified). Observation
  also calls `splitGate` (`bees.ts:956`, `observe-views.ts:2798-2799`), so the
  gate's readiness claim is the one advertised to the agent.
- Fix assessment: **Valid as written.** The fix touches only the split writer
  and the gate; no other consumer of `splitGate` (observation, contract
  readiness) is regressed because stamping only ever makes the gate stricter
  after a split.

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
- Re-verified: `invariants-livestock.ts:347-419` validates per-colony condition
  and the high-water bound only; `:526` builds `new Set(state.apiary.map(...))`
  for contract validation (source-verified).
- Fix assessment: **Valid as written.** A duplicate-id throw at the phase
  boundary is fail-closed and cannot regress a well-formed state.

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
- Negative regression: healthy colony → true.
- Re-verified: `bees.ts:336-344` has no health check and no caller; the only
  matches are its definition, and observation readiness comes from `splitGate`
  (`observe-views.ts:2798-2799`) (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (Low) High-water invariant is skipped when the mark is absent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`
  (407-419); `src/farmbench/engine/apiary-gates.ts#allocateColonyId` (48-59).
- **Why:** The entire high-water check sits inside `if (highWater !== undefined)`.
  A persisted state that carries colonies but lost the mark (legacy store,
  hand-built fixture, or a restore that dropped `extendedSystems`) validates
  cleanly. The next `allocateColonyId` then falls back to live `B-n` ids only,
  so after a winter loss removes the highest colony its id can be reused - the
  exact failure the mark exists to prevent. The standard opening starts with an
  empty apiary (`scenario.ts:785`), so this is an edge case rather than the
  common path, hence Low.
- **Exact fix:** backfill the mark when absent at run creation/restore
  (`withColonyHighWater(state, maxLiveColonyId)`) and make the invariant
  unconditional once the apiary is non-empty, or have `assertLivestock` derive
  and require the mark whenever the apiary is non-empty with a migration for
  legacy stores.
- **Positive regression:** a state with one `B-003` colony and no mark is
  rejected (or backfilled to 3 before validation) instead of passing silently.
- **Negative regression:** unique ids with a matching mark still validate, and
  selling/disposing a colony never lowers the mark.
- **Fix collision:** shares the apiary-identity area with F2; both fixes should
  land in the same invariant block so the duplicate check and the high-water
  check cannot disagree.

## Enhancement pass summary

- Re-verified against current source: F1 (`apiary-gates.ts:22,48-73,87-131`,
  `registry-livestock-bees-actions.ts:1025,1097,1145-1156,1194-1202`),
  F2 (`invariants-livestock.ts:347-419,523-528`), F3 (`bees.ts:336-344`,
  `observe-views.ts:2798-2799`).
- Dispositions: F1 **confirmed**; F2 **confirmed**; F3 **confirmed**; NEW-01
  added.
- Invalidated: 0.
- Counts: confirmed 3 / corrected 0 / invalidated 0 / new 1.
- Runtime not re-probed; all evidence remains source-verified.

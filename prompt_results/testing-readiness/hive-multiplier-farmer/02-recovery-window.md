# 02 — Recovery window

A split must not be repeatable the same day or within the requeening recovery
window; otherwise one healthy colony could be repeatedly halved into many
daughter ids on a single phase.

## Design intent

- `lat.md/livestock.md#Apiary` (Shared apiary gates): recovery defaults to
  `SPLIT_RECOVERY_DAYS` (`25` days) and the catalog carries
  `requeening_recovery_days = 25`.
- `lat.md/livestock.md#Apiary`: a split is "ready only when … the day leaves
  enough season for recovery", and the gate is shared between readouts and the
  handler.

## Source check (source-verified)

- `src/farmbench/engine/apiary-gates.ts#SPLIT_RECOVERY_DAYS` = `25` (line 23).
- `src/farmbench/engine/apiary-gates.ts#splitRecoveryUntilTick` (line 134)
  returns `ticks + recoveryDays * PHASES_PER_DAY`.
- `src/farmbench/engine/apiary-gates.ts#splitGate` (line 93) blocks when
  `entry.lastSplitTick > ticks`, with message
  `"colony is inside split recovery until day <clockAtTick(lastSplitTick).day>"`.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit`
  sets `lastSplitTick` on **both** the parent (line 1156) and the daughter
  (line 1170), and returns `splitRecoveryUntilTick` / `splitRecoveryUntilDay`.
- `src/farmbench/catalog/data/apiary/apiary.json` pins
  `requeening_recovery_days: 25`, matching the fallback constant.

## Runtime probe (seed = 1, runtime-probed)

Clock at day 120 (`ticks = 476`), colony `B-001` healthy (90%, population
20,000, syrup 10 kg), split lot qty 3.

1. First split:
   - `code: OK`, `parentColonyId: B-001`, `daughterColonyId: B-002`,
     `apiaryColonyHighWater: 2`, `parentPopulation: 10000`,
     `daughterPopulation: 10000`, `daughterQueenStatus: "queenless"`,
     `splitRecoveryUntilTick: 576` (`splitRecoveryUntilDay: 145`),
     `splitCostCents: 6000`.
   - Ledger posts debit `veterinary` 6,000c / credit `inventory` 6,000c.
     Inventory `split-lot` quantity drops 3 → 2.
2. Immediate second split on the same parent:
   - `splitGate` → `{ ready: false, blockers: ["colony is inside split recovery until day 145"] }`.
   - Handler → `code: VALIDATION_ERROR`, `data.splitBlockers` contains the same
     message, `apiary.length` stays `2`, inventory qty stays `2`.
3. Daughter readout at the same tick:
   - `splitGate` → blockers `["colony is not queenright", "colony is inside split recovery until day 145"]`.
4. After recovery (day 200): parent `splitGate` → `{ ready: true, blockers: [] }`.
   The window is therefore real and time-bound; neither phase nor caller
   argument shortens it.

## Boundary observation

`lastSplitTick` stores the *until* tick (`576` for day 145 start). At `ticks =
576` the `>` comparison is false, so the gate re-opens on day 145 while the
message says "until day 145". This is a strict-boundary wording nit, not an
early re-open. Recorded as Low in findings.

## Verdict for this path

Recovery window blocks an immediate second split and expires only after
~25 days. Expected refusal observed.
## Implementation note (2026-12-31)

The strict-boundary wording nit above was fixed: `splitGate` now blocks with
`split recovery completes on day <lastSplitTick day>` while keeping
`lastSplitTick > ticks`. At `ticks = 576` (day 145) the gate is `ready: true`
as before, and the message no longer implies the window is still open on that
day. Verified by `HB-15` and `HB-16` in
`tests/unit/entity-readiness/animals-honey-bees.test.ts`.

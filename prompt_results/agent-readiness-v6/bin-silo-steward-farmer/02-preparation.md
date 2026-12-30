# 02 — Preparation (`manage_storage action=prep_bin`)

Persona step: sweep, bait and check aeration on an empty-ish bushel bin before
fill, so Night shrink is priced at the prepared (or baited) multiplier rather
than the unprepped 1.0.

## Tool and schema

| Field | Value | Evidence |
|---|---|---|
| Tool | `manage_storage` | source-verified |
| Action | `prep_bin` (one of `MANAGE_STORAGE_ACTIONS`) | `src/farmbench/tools/registry/storage.ts#MANAGE_STORAGE_ACTIONS` |
| Schema | generated closed schema; `action` + fallback keys incl. `structureId`, `baited`, `lotId` | `input-schema-fallbacks.json` `tools.manage_storage` |
| Required args | none at boundary (handler validates) | `registry.ts#REQUIRED_TOOL_ARGS` has no `manage_storage` entry |
| Domain/phase | `storage` / `M/A/E` (not callable at Night) | `storage.ts` order 25 |
| Availability predicate | none — always offered in interactive phases | `availableToolsForState` |
| Handler | `src/farmbench/tools/registry/storage.ts#prepBin` | source-verified |
| Constants | `BIN_PREP_COST_CENTS = 2500`, `BIN_PREP_OWNER_HOURS = 2`, `BIN_PREP_FRESH_DAYS = 180`, `BIN_PREP_EMPTY_FRACTION = 0.02`, `BIN_PREP_MULTIPLIER_PREPPED = 0.6`, `BIN_PREP_MULTIPLIER_BAITED = 0.45`, `BIN_PREP_MULTIPLIER_UNPREPPED = 1.0` | `src/farmbench/engine/storage-logistics.ts` |
| Observation | `manage_storage action=bin_prep_status`, `grainStorageView.prepFreshDaysRemaining` | source-verified |
| Night consumer | `market-system.ts` Night shrink calls `binPrepSpoilageMultiplier(structure, clock, storedQuantity)` | `src/farmbench/engine/market-system.ts` ~L640 |

## Trace

1. **Gates (handler order):**
   - structure must exist → `VALIDATION_ERROR`.
   - `capacityUnit === 'bu'` only → `VALIDATION_ERROR` ("bin prep applies to
     bushel-capacity bins only").
   - **idempotency (F-03):** if `structure.lastBinPrepYearIndex ===
     clock.yearIndex` the handler returns `OK, alreadyPrepped: true,
     costCents: 0` — it compares **yearIndex only**, not the full year+day.
   - empty-ish gate: `occupiedBu > max(1, capacity × 0.02)` →
     `VALIDATION_ERROR` with `occupiedBu`/`emptyThresholdBu`.
   - `baited` must be boolean (default `true`).
   - cash gate: `cashCents < 2500` → `INSUFFICIENT_FUNDS` with
     `enablingTool: 'borrow_operating_line'`.
   - owner-hour gate: only when the `wellbeing` seam exists;
     `workedHoursToday + 2 > 16` → `NO_OPERATOR`.
2. **Mutation** — posts one balanced ledger entry `storage` debit / `cash`
   credit for 2,500c (via `postLedgerEntry`), stamps
   `lastBinPrepYearIndex`, `lastBinPrepDay`, `binBaited`, increments
   `wellbeing.workedHoursToday` when present; returns `costCents=2500`,
   `ownerHours=2`, `prepStamp: "<year>:<day>"`.
3. **Invariant** — `assertBinPrepRecord` (in
   `engine/state/invariants.ts`, reached through `assertStorageAssignments`)
   requires the year/day pair to be complete and bounded and `binBaited` to be
   a boolean. `dispatcher.ts#invokeTool` → `assertStateInvariants(nextState)`
   runs before commit.
4. **Night consumption** — in `market-system.ts` the Night pass builds
   `binQuantities` from pre-shrink inventory and calls
   `binPrepSpoilageMultiplier(structure, clock, storedQuantity)` per lot, then
   multiplies by `failedStorageSpoilageFactor`. `binPrepSpoilageMultiplier`
   returns 1.0 when (a) the stored quantity is at/below the empty threshold,
   (b) `binPrepStampMatchesYear` is false, else 0.45 (baited) or 0.6.
   The multiplier feeds `grainNightShrinkLoss`, the heating loss and the
   bin-mixing share.
5. **Observability** — `binPrepStatus` reports `lastBinPrep*`, `binBaited`,
   `prepStamp`, `stampMatchesYear`; `grainStorageView` adds
   `prepFreshDaysRemaining`. A `prepFreshDaysRemaining<=0` flips the desk status
   to `watch`.

## Findings on this stage

- **F-03 (Medium)** — `prepBin`'s idempotent branch keys on `yearIndex` alone.
  Once a bin is prepped on any day of a year, every later `prep_bin` call that
  year returns `alreadyPrepped` at zero cost: the agent cannot upgrade
  `baited: false → true` (0.6 → 0.45) and cannot refresh a stamp that has gone
  stale past 180 days. `binPrepSpoilageMultiplier` then keeps charging the stale
  stamp as unprepped for the rest of the year with no recovery path.
- **F-04 (Medium, carry-forward of M-42-3)** — `binPrepStampMatchesYear`
  returns false whenever `lastBinPrepYearIndex !== clock.yearIndex`, even
  though `BIN_PREP_FRESH_DAYS = 180`. A bin prepped in Nov/Dec loses its
  multiplier on 1 Jan of the next year, and because prep is refused when the
  bin is occupied, grain carried over the year boundary cannot regain the
  boost. The empty-bin fraction *is* now enforced on both the tool and the
  Night caller (`storedQuantity` is passed), so that half of M-42-3 is fixed.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Exactly one registry entry | yes (`manage_storage`) | source-verified |
| Schema admits `structureId`, `baited` | yes (generated fallback) | source-verified |
| Bushel-bin-only gate | yes | source-verified |
| Empty-bin threshold enforced in handler | yes | source-verified |
| Empty-bin fraction enforced at Night | yes (`storedQuantity` passed) | source-verified |
| Cash gate + enabling tool | 2,500c; `borrow_operating_line` | source-verified |
| Owner-hour gate | only when wellbeing seam present | source-verified |
| Ledger posting once, balanced | `storage`/`cash` 2,500c | source-verified |
| Prepped / baited multipliers live | 0.6 / 0.45 / 1.0 through `grainNightShrinkLoss` | source-verified |
| Prep freshness (180 d) | `BIN_PREP_FRESH_DAYS` in `binPrepFreshDaysRemaining` | source-verified |
| Freshness survives year boundary | **no** — yearIndex equality | source-verified (F-04) |
| Re-prep / upgrade in same year | **no** — year-only idempotency | source-verified (F-03) |

## Gate verdict for this stage

| Gate | Verdict |
|---|---|
| Exposed | pass |
| Reachable | pass (cash + empty bin + M/A/E) |
| Executed | pass (single balanced posting) |
| Effective | partial — multipliers live, but cannot be re-armed (F-03, F-04) |
| Observable/recoverable | partial — status is published; recovery path blocked a year at a time |
| Settled/durable | pass (invariant-guarded, survives tick) |
| Repeatable | **no** for a same-year re-prep; yes across years |

**Stage verdict: partially functional.**

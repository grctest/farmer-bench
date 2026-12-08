# Findings and fixes (ranked)

Counts: Critical 0, High 0, Medium 2, Low 3.

## INV-01 (Medium) Coverage overlap check only compares adjacent runs

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (lines 1396-1427).
- Why: runs are assumed sorted by `(r0,c0)` and each run is compared only with the immediately previous run. A narrow run contained inside a wide earlier run becomes the new previous, so a later run that overlaps the wide run is never compared with it. Example accepted today: A `(0,0,5,10)`, B `(1,15,2,16)`, C `(2,5,3,6)`; C overlaps A.
- Exact fix: track all prior runs for the rows they cover, e.g. a per-row interval list or a sweep line keyed by `r0`, and reject when any `[c0,c1)` of a run intersects a previous run whose row range contains `r0`. The run cap (512) bounds an O(n²) check, so a simple nested loop over prior runs is acceptable.
- Regression: positive - the three-run example above must throw `RangeError`; negative - a sorted, disjoint set such as `(0,0,1,10),(1,0,2,10),(2,0,3,10)` must pass.
- Re-verified: `src/farmbench/engine/scheduler/work-orders.ts:1396-1427` still tracks only `prevR0/prevC0/prevR1/prevC1`; the A/B/C example is still accepted by inspection of the comparisons at `:1414-1423` (source-verified).
- Fix assessment: **Valid as written.** The nested loop is bounded by the run list, and the positive/negative scenarios are correct. Add one more regression: a run contained in an earlier run followed by a run overlapping the earlier one must throw (the exact hiding case), and runs that merely touch at an edge (`c0 === prevC1`) must still pass.

## INV-02 (Medium) Coverage cell cap is not enforced on run area or rows

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (lines 1400-1413), cap at line 875.
- Why: only `c1` is compared with `WORK_ORDER_MASK_CELL_CAP`; `r1` is unbounded and `(r1-r0)*(c1-c0)` is never checked, so `(0,1000,0,999)` (~1e6 cells) passes. The comment at lines 880-881 claims run validation applies the cell cap directly, which is false.
- Exact fix: for each run require `r1 <= cap` and `(r1-r0)*(c1-c0) <= cap`; accumulate total cells across runs and reject above `WORK_ORDER_MASK_CELL_CAP`.
- Regression: positive - a run with area above the cap throws `RangeError`; negative - a run exactly at the cap and a multi-run set summing at the cap pass.
- Re-verified: `WORK_ORDER_MASK_CELL_CAP = 100_000` at `work-orders.ts:875`; `assertCoverageInvariants` checks only `run.c1 > WORK_ORDER_MASK_CELL_CAP` at `:1410`; the doc comment "Run validation applies the cell cap directly" is at `:878-882` (source-verified).
- Fix assessment: **Valid as written, with a compatibility note.** Legitimate runs are produced by `encodeMaskRuns` from grids already bounded by the same cap and by permille bands (`r1 = zone index + 1`, `c1 <= 100`), so the stricter check should pass current in-memory states. A snapshot written under an older/larger grid configuration could now be rejected at restore; that is fail-closed but should ship with a note or a migration. `WORK_ORDER_MASK_RUN_CAP` is likewise unenforced by the validator - see `NEW-01`.

## INV-03 (Low) Domain capability failure throws an untyped Error

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/active-domains.ts#assertDomainCapabilities` (lines 110-117); classifier `src/farmbench/tools/tool-codes.ts#classifyToolError` (942-955).
- Why: `throw new Error(...)` is classified as `HARNESS_ERROR` with `harness: true`, attributing a state/domain misconfiguration to the harness. `lat.md/error-model.md:15` defines the throw-kind taxonomy.
- Exact fix: throw `TypeError` (shape) or a `FarmBenchError` with a stable code such as `DOMAIN_NOT_CONFIGURED` registered in `ERROR_CODES`; alternatively fold the check into `assertStateInvariants` so it shares the hub attribution.
- Regression: positive - an enabled domain with absent state yields a non-harness typed rejection; negative - a consistently configured state passes.
- Re-verified: `src/farmbench/engine/active-domains.ts:110-117` still throws a bare `Error` at `:113`; `classifyToolError` still maps an unexpected `Error` to `HARNESS_ERROR`/`harness: true` (`src/farmbench/tools/tool-codes.ts:942-955`) (source-verified).
- Corrected (reachability): `domainCapabilityMap` derives `enabled` and `present` from the same state fields for every row (`active-domains.ts:50-107`) - e.g. `livestock` is enabled only when `state.livestock.length > 0` and is present when it is an array - so `enabled && !present` is unreachable for well-typed state. The bare `Error` is a latent taxonomy defect, not a live misattribution; only hand-corrupted persisted state (e.g. `machinery.machines` a non-array with `length > 0`) could fire it, and that is arguably a real harness/persistence fault.
- Fix assessment: **Needs improvement.** The `TypeError` alternative does not change the outcome: `classifyToolError` maps *unexpected* `TypeError`/`RangeError` to `HARNESS_ERROR` with `harness: true` (`tool-codes.ts:953-955`). A non-harness code requires a `FarmBenchError` with a registered code, and `DOMAIN_NOT_CONFIGURED` is not in `ERROR_CODES` (`src/farmbench/core/errors.ts:18-58`, 39 codes) - it must be added there *and* to `ERROR_MESSAGES`, otherwise `requireToolResultCode`/`isKnownToolCode` turns it back into a harness error. If the intent is genuinely "harness/config fault", keep the bare throw but say so; if it is a domain refusal, use a typed code.

## INV-04 (Low) `assertLedgerBalanced` is weaker than the ledger writer

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (377-407) vs `#validateEntries` (552-571).
- Why: the invariant checks only sums. A corrupted persisted posting with negative or zero amounts, duplicate accounts, or unknown accounts that still sums to zero passes, although `postLedgerEntry` would reject it.
- Exact fix: run the same per-posting validation as `validateEntries` inside `assertLedgerBalanced` (extract it to a shared exported function), and assert entry amounts are positive safe integers with known, unique accounts.
- Regression: positive - a balanced posting with a negative entry throws; negative - a normal balanced posting passes.
- Re-verified: `assertLedgerBalanced` (`src/farmbench/engine/ledger.ts:377-407`) checks only global account totals and per-posting debit/credit sums; `validateEntries` (`:552-571`) still enforces known accounts, uniqueness, and positive safe-integer amounts; `postLedgerEntry` calls `validateEntries` at `:165` and `assertLedgerBalanced(next)` at `:255`; the hub calls it at `src/farmbench/engine/state/invariants.ts:1130` (source-verified).
- Improved fix: extract the per-posting checks into an exported `validatePostingEntries` and call it from `assertLedgerBalanced` **only on the invariant-hub path** (or accept the duplicate work - `postLedgerEntry` would otherwise validate twice per posting). Also close a second gap not named above: the invariant never reconciles `ledger.accounts` against the sum of `ledger.postings`, so a hand-corrupted ledger with self-consistent account totals that do not match its journal passes. Recompute account balances from postings and compare. Regression additions: positive - account total disagreeing with posting sum throws; negative - a legacy snapshot whose posting repeats an account (accepted by older writers) would now fail at restore, so decide whether to migrate or grandfather persisted ledgers.

## INV-05 (Low) Handler invariant violation attributed to agent validation

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/dispatcher.ts` (1519-1534).
- Why: a handler producing invalid state is a programming fault, but the envelope is `VALIDATION_ERROR` with `harness: false`, which the error model reserves for agent mistakes (`lat.md/error-model.md:15`; `tool-codes.ts:938-955`).
- Exact fix: return `HARNESS_ERROR` with `harness: true` for post-handler invariant violations (still a recoverable envelope so the session stays usable), or split the check into agent-argument validation versus post-handler state validation.
- Regression: positive - a handler returning corrupt state yields a harness-flagged code; negative - a malformed argument still yields `VALIDATION_ERROR`.
- Re-verified: `src/farmbench/runner/dispatcher.ts:1518-1534` catches `assertStateInvariants` failures and returns `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'`, charging the round (`chargeRound: countRound`) (source-verified).
- Correction (wording): the envelope has no `harness` field; the thrown-error path adds `harness: true` to the data only when `classifyToolError` says so (`dispatcher.ts:1458-1471`). The invariant path adds neither the marker nor a harness fault (`pushHarnessError`, `:988-994`), so the agent pays a round for a handler bug.
- Fix assessment: **Needs improvement.** Flipping the code to `HARNESS_ERROR` while keeping the current no-fault behaviour would contradict `lat.md/error-model.md:15` ("HARNESS_ERROR ... fails the attempt"). If the intent is a true harness fault, also call `pushHarnessError`, and accept that `src/farmbench/providers/session.ts:1134-1136` classifies the day as `agent_failure`/`harness_error` (the envelope stays recoverable, but the attempt is scored as failed). If the intent is to keep the attempt scoreable, do not reuse `HARNESS_ERROR`: add an explicit attribution field or a dedicated canonical code and leave the session usable. Regression additions: positive - the corrupt-state path records exactly one harness fault and no state is committed; negative - a malformed argument still charges a round but records no harness fault.

## New findings (enhancement pass)

## NEW-01 (Low) Coverage run-count cap is not enforced by the invariant

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (`:1379-1434`), `WORK_ORDER_MASK_RUN_CAP` (`:877`).
- Why: the encoder caps merged runs at `WORK_ORDER_MASK_RUN_CAP = 512` (`:1257-1262`), but the validator iterates `doneRuns` without any length bound. A corrupted or hand-written persisted order with arbitrarily many valid, sorted, disjoint runs passes the invariant, defeating the cap the encoder exists to enforce.
- Exact fix: reject `doneRuns.length > WORK_ORDER_MASK_RUN_CAP` with a `RangeError`, and add the total-cell accumulation from `INV-02` in the same loop.
- Regression: positive - 513 runs throw `RangeError`; negative - exactly 512 runs and a legacy permille-band list pass.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| INV-01 | Confirmed | overlap check still adjacent-only; fix valid |
| INV-02 | Confirmed | cell cap still unenforced; fix valid with a compatibility note |
| INV-03 | Corrected | latent (unreachable for well-typed state); `TypeError` alternative ineffective |
| INV-04 | Confirmed | scope extended: accounts-vs-postings reconciliation missing; fix refined |
| INV-05 | Confirmed | wording corrected; fix needs a harness-fault decision |
| NEW-01 | New | run-count cap not validated |

Counts: confirmed 4, corrected 1, invalidated 0, new 1. No runtime probe was authorized; all dispositions are source-verified.

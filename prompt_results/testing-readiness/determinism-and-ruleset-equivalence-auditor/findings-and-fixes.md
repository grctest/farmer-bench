# Findings and fixes (determinism and ruleset equivalence)

Ranked by severity. Evidence labels; no runtime probe was performed.

---

## F-12-01 - Medium - Stale ruleset symbols; the equivalence premise no longer applies

- **Evidence class:** source-verified (stale reference).
- **File/symbol:** cited `src/farmbench/engine/run-config.ts#parseRulesetId`,
  `#STANDARD_SPATIAL`, `#REALISM_SPATIAL` - none exist. Current owners:
  `src/farmbench/engine/run-config.ts#resolveRunConfig` (`:210`),
  `#SPATIAL_DEFAULTS` (`:89`), `src/farmbench/engine/systems.ts#catalogSystemOptions`
  (`:77`, ruleset id ignored).
- **Why:** the repository now runs a single ruleset (`realism_v1`,
  `run-config.ts:241`); there is no `standard` tier or `--ruleset` flag, so a
  `standard` vs `realism_v1` equivalence test cannot be written against the
  cited symbols. The audit prompt is stale, not the code.
- **Exact fix:** update the audit/test reference to the single-ruleset model:
  assert `resolveRunConfig(...).rulesetId === 'realism_v1'` and that
  `SPATIAL_DEFAULTS` is `{cellM:1, zonesEnabled:true, gridEnabled:true}`;
  drop the two-ruleset comparison. Optionally delete the inert `_rulesetId`
  parameter in `catalogSystemOptions`.
- **Positive regression:** a test asserting the single pinned config passes.
- **Negative regression:** state hashes for a fixed seed are unchanged.

---

## F-12-02 - Medium - Batch rollback breaks call-pattern invariance on a failed batch

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolBatch`
  (`:1698-1740`), `restoreSessionMutable` (`runner/session-snapshot.ts`).
- **Why:** the invariance claim is that batching and `callId` choices do not
  change final state. In a multi-call batch, when a later call fails, the
  dispatcher restores the pre-batch snapshot (`dispatcher.ts:1728`), undoing
  the effects of earlier successful calls in the same batch. Calling the same
  tools one at a time would persist those earlier effects. So final state
  depends on grouping whenever a batch contains a failure.
- **Exact fix:** either (a) commit each call's state incrementally and roll
  back only the failing call (per-call savepoints), or (b) document the
  contract as "invariance for all-successful batches" and have the invariance
  test assert that, plus that guard counters remain monotonic across a failed
  batch (already handled in `session-snapshot.ts:122`).
- **Positive regression:** a batch `[successfulCall, failingCall]` leaves the
  same state as calling the successful tool alone then the failing one.
- **Negative regression:** an all-successful batch still equals the
  individual calls, and a single failing call still rolls back itself.

---

## F-12-03 - Low - `catalogSystemOptions` silently ignores its ruleset id

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/systems.ts#catalogSystemOptions`
  (`:77 _rulesetId`).
- **Why:** the parameter is accepted but unused, so a caller passing a
  different ruleset id gets no error and no effect - a silent-ignore seam
  that could hide a future ruleset bug.
- **Exact fix:** remove the parameter, or throw when it is not `realism_v1`.
- **Positive regression:** passing `'realism_v1'` still builds the standard
  set; passing anything else throws.
- **Negative regression:** the standard system set is unchanged.

---

## F-12-04 - Low - Raw-callId idempotency entries are written but never read

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#rememberRawCallId`
  (`:881-887`), `rawCallIdKey` (`:877-879`).
- **Why:** results are stored under `raw-call-id:<callId>` but no code ever
  looks that key up (the live dedupe uses the content-addressed
  `idempotencyKey`), so the entries only grow the session map.
- **Exact fix:** delete `rememberRawCallId`/`rawCallIdKey` and their call
  sites, or add the intended lookup if raw-callId replay was meant to be
  served.
- **Positive regression:** replay of the same `callId` still returns the
  content-addressed cached result.
- **Negative regression:** final state and hashes are unchanged.

---

No Critical or High findings. Stream isolation, canonical hashing, system
order rejection and the season seed set are correctly implemented.

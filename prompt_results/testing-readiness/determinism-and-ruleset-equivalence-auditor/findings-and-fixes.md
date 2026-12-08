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
- **Re-verified:** no `parseRulesetId`, `STANDARD_SPATIAL` or `REALISM_SPATIAL` in
  `src/farmbench/engine/run-config.ts`; `resolveRunConfig` at `:210`, `SPATIAL_DEFAULTS` at
  `:89`, `rulesetId: 'realism_v1'` at `:241`; `RunConfigSelection` (`:23-53`) has no ruleset
  switch; `catalogSystemOptions` at `systems.ts:75-77`; no `--ruleset` flag under
  `src/farmbench/cli` (source-verified). `lat.md/architecture.md:29` states the same
  single-ruleset contract.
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
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch`
  (`:1698-1740`), `restoreSessionMutable` (`runner/session-snapshot.ts`).
- **Why:** the invariance claim is that batching and `callId` choices do not
  change final state. In a multi-call batch, when a later call fails, the
  dispatcher restores the pre-batch snapshot (`dispatcher.ts:1728`), undoing
  the effects of earlier successful calls in the same batch. Calling the same
  tools one at a time would persist those earlier effects. So final state
  depends on grouping whenever a batch contains a failure.
- **Re-verified:** `invokeBatch` at `src/farmbench/runner/dispatcher.ts:1655`; mutable
  snapshot at `:1698`; restore on first failure at `:1728`; rollback metadata at
  `:1784-1795`; guard counters/locks kept monotonic at
  `src/farmbench/runner/session-snapshot.ts:116-135` (source-verified).
- **Collision:** the same rollback block is `DPF-02` in
  `prompt_results/testing-readiness/dispatcher-phase-stress-farmer/findings-and-fixes.md`.
  A per-call savepoint fix (option a) changes the rolled-back-call relabeling that DPF-02
  describes, so the two fixes must land together; option (b) leaves DPF-02 untouched.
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
- **Correction (incomplete scope):** the adjacent `_runConfig` parameter
  (`systems.ts:78`) is also accepted and unused. `lat.md/architecture.md:23` already
  documents that the ruleset id is not a key input, so this is doc-aligned but still a
  silent-ignore seam. Fix assessment: valid; extend it to remove or assert on both
  parameters.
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
- **Re-verified:** `rawCallIdKey` at `dispatcher.ts:877-879`, `rememberRawCallId` at
  `:881-887` with 26 write call sites and no reader anywhere in `src` (source-verified).
- **Exact fix:** delete `rememberRawCallId`/`rawCallIdKey` and their call
  sites, or add the intended lookup if raw-callId replay was meant to be
  served.
- **Positive regression:** replay of the same `callId` still returns the
  content-addressed cached result.
- **Negative regression:** final state and hashes are unchanged.

---

No Critical or High findings. Stream isolation, canonical hashing, system
order rejection and the season seed set are correctly implemented.

---

## New findings (enhancement pass)

## NEW-01 - Low - Idempotency-key documentation describes a different composition than the code

- **Evidence class:** source-verified.
- **File/symbol:** `lat.md/tools.md:21`; `src/farmbench/runner/dispatcher.ts#idempotencyKey`
  (`:890-908`).
- **Why:** the doc says the key combines `callId` with "a content hash of tool name,
  arguments, phase and round". The digest hashes name, arguments, phase, day and
  yearIndex; the round appears only as the prefix of native (no-`callId`) keys
  (`native:${roundsUsed}:${digest}`), and `callId` keys (`content:<callId>:<digest>`) omit
  it. The safety property (changed arguments cannot replay) holds; the published
  composition is wrong.
- **Exact fix:** update the doc to "tool name, arguments, phase, day and year (plus the round
  for native keys)", or add the round to the digest if round-scoped replay is intended.
- **Positive regression:** the doc line matches the key fields asserted in a unit test.
- **Negative regression:** replaying the same `callId` and args in the same phase still
  returns the cached result, and changed args still miss.

## Enhancement pass summary

| Finding | Disposition | Evidence |
| --- | --- | --- |
| F-12-01 | Confirmed | `run-config.ts:89,210,241`; `systems.ts:75-77` |
| F-12-02 | Confirmed | `dispatcher.ts:1655,1698,1728,1784-1795`; `session-snapshot.ts:116-135` |
| F-12-03 | Corrected (scope: `_runConfig` also unused) | `systems.ts:78` |
| F-12-04 | Confirmed | `dispatcher.ts:877-887`, 26 write sites, no reader |
| NEW-01 | New (Low) | `lat.md/tools.md:21`; `dispatcher.ts:890-908` |

Counts: confirmed 3, corrected 1, invalidated 0, new 1. Evidence class: source-verified;
runtime not re-probed.

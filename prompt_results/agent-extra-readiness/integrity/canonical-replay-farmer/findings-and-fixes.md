# Findings and fixes - canonical replay farmer (re-run)

Fresh audit of current source. Ranked Critical/High/Medium/Low. Evidence class: source-verified
(file:line) unless noted. No runtime probe was authorized by the re-run rules.

Summary: Critical 0, High 0, Medium 1, Low 5.

---

## CR-01 - Replay frame diff uses holding NAV for bankrupt terminal frames

- **Severity:** Medium
- **File/symbol:** `src/farmbench/runner/replay-cursor.ts#diffFrames`, `#FrameDiff`
- **Live-caller chain:** `openReplayCursor` (`replay-cursor.ts:75-102`) builds frames from
  `RunStore.readSnapshotStates` (`run-store.ts:592-617`) -> `parseSnapshotRow`
  (`snapshot-storage.ts:321-350`); `diffFramesWithToolCalls` (`replay-cursor.ts:258-276`) and
  the replay CLI (`cli/commands/replay.ts:19,69,135`) consume the diff.
- **Why:** `navDeltaCents` is always `computeNav(to.state).total - computeNav(from.state).total`
  (`replay-cursor.ts:184-188`). Terminal snapshots and scoring use the forced-liquidation basis
  when bankrupt (`src/farmbench/engine/scoring.ts:1326-1351`;
  `src/farmbench/engine/facade.ts:399-406`), and `FrameDiff` carries no basis label
  (`replay-cursor.ts:54-71`), so a bankrupt frame's NAV move is attributed on the wrong basis.
- **Exact fix:** select the basis per state (`isBankrupt(s) ? forcedLiquidationNav(s) :
  computeNav(s).total`), use it for both frames, and add `navBasis: 'holding' | 'forced'` to
  `FrameDiff`.
- **Positive regression scenario:** a bankrupt terminal frame reports a forced-basis delta equal
  to the difference of the snapshot NAVs, labelled `forced`.
- **Negative regression scenario:** a solvent frame keeps its current holding delta bit-for-bit.

---

## CR-02 - `canonicalHashCached` has no production caller and a doc claims otherwise

- **Severity:** Low
- **File/symbol:** `src/farmbench/core/canonical.ts#canonicalHashCached`;
  `src/farmbench/engine/facade.ts#stateHash`; `lat.md/persistence.md:31`
- **Why:** grep over `src/farmbench` finds only the definition (`canonical.ts:72-77`); its only
  consumer is `tests/unit/zz-todo-v3-contracts.test.ts:1060-1084`. `stateHash` calls uncached
  `canonicalHash` (`facade.ts:447-449`), while `lat.md/persistence.md:31` says the "identity-keyed
  subtree cache stays valid". A published helper with no caller is a defect under this lens.
- **Exact fix:** either wire `stateHash` to `canonicalHashCached` (if the immutability contract
  is intended) or delete it and correct the doc.
- **Positive regression scenario:** a test asserts `stateHash(state) === canonicalHash(state)`
  and that every exported canonical helper has a caller.
- **Negative regression scenario:** `canonicalStringifyCached` keeps its live caller
  (`runner/reflection.ts:59`), and cached/uncached bytes stay identical under
  `FARMBENCH_VERIFY_CACHE=1`.

---

## CR-03 - Envelope state hash duplicates the canonical hash formula

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/dispatcher.ts#envelopeStateHash`
- **Why:** it rebuilds `farmbench-canonical-json-v${CANONICAL_VERSION}\0${canonicalStringify(state)}`
  and hashes it (`dispatcher.ts:648-652`) instead of calling `canonicalHash`/`stateHash`. It is
  byte-identical today (`canonical.ts:56-64`, `sha256HexUtf8` at `:79-81`) but two copies of the
  domain string must change together.
- **Exact fix:** `return canonicalHash(state);` keeping the comment about avoiding the cached
  stringifier.
- **Positive regression scenario:** a test asserts
  `envelopeStateHash(state) === canonicalHash(state)`.
- **Negative regression scenario:** envelope hashes on existing runs are unchanged.

---

## CR-04 - Manifest bytes are not reproducible because of `createdAt`

- **Severity:** Low
- **File/symbol:** `src/farmbench/persistence/run-manifest.ts#writeRunManifest`, `#RunManifest`
- **Why:** `createdAt: new Date().toISOString()` (`run-manifest.ts:64`) makes two deterministic
  runs of one seed produce different `manifest.json` bytes. Every sealed field is reproducible;
  the file is not, and the stage-6 lens asks for a byte-for-byte comparison.
- **Exact fix:** derive the timestamp from the run (opening clock or a committed season
  timestamp) or move `createdAt` to a sidecar so the sealed manifest is byte-reproducible.
- **Positive regression scenario:** writing the manifest twice for one state yields identical
  bytes.
- **Negative regression scenario:** `verifyRunManifest` still accepts existing manifests with a
  wall-clock `createdAt`.

---

## CR-05 - Domain-validity branch is not isolated by a test

- **Severity:** Low
- **Evidence class:** committed-artifact
- **File/symbol:** `tests/unit/persistence/run-manifest.test.ts:30-36`;
  `src/farmbench/persistence/run-manifest.ts:77-94`
- **Why:** the tampered state sets `finance.cashCents = 0`, which both breaks invariants and
  changes the canonical hash; removing the `assertStateInvariants` call would keep the test
  green through the hash check.
- **Exact fix:** write a manifest for an invalid state with a matching `stateHash` (or stub the
  hash), then assert `verifyRunManifest` returns `false` for the invariant reason.
- **Positive regression scenario:** the new test fails if the invariant call is removed.
- **Negative regression scenario:** the untampered state still verifies `true`.

---

## CR-06 - Tool calls are attributed to two adjacent replay frame diffs at a shared tick

- **Severity:** Low
- **File/symbol:** `src/farmbench/runner/replay-cursor.ts#diffFramesWithToolCalls`
- **Why:** the filter is `ref.tick >= from.tick && ref.tick <= to.tick` (`replay-cursor.ts:262-264`).
  Adjacent diffs share a boundary tick (`to.tick` of one equals `from.tick` of the next), so a
  provider turn stamped at that tick is listed in both `intervalToolCalls` arrays.
- **Exact fix:** attribute a turn to the interval that ended at its tick:
  `ref.tick > from.tick && ref.tick <= to.tick` (with the opening frame handled explicitly).
- **Positive regression scenario:** a turn at a shared tick appears exactly once across adjacent diffs.
- **Negative regression scenario:** all other interval attributions are unchanged.

---

## Confirmed good (do not re-report)

- `stateHash` delegates directly to `canonicalHash` (`facade.ts:447-449`) - no divergent path.
- `verifyRunManifest` checks domain validity before the hash (`run-manifest.ts:77-94`).
- Replay frames are hash- and invariant-verified on read (`snapshot-storage.ts:321-350`).
- `buildFullReplayTimeline` is deterministic, read-only and has a live caller
  (`replay-cursor.ts:319-343`; `cli/commands/timeline.ts:83`).
- Archive manifests are verified by rebuild (`persistence/archive.ts:250-257`).

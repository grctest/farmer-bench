# Verification

Verification run on 2026-12-29 against the current `src/`, `lat.md/` and catalog tree, with fixed-seed (`--seed 1`) dispatcher probes and the committed seed-1 reference artifacts.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | The symbol and its live-caller chain were read in the current source tree. |
| `runtime-probed` | Observed through the public dispatcher / persistence facades with fixed seed `1`. |
| `committed-artifact` | Read from the shipped seed-1 reference JSON in `docs/reference/` and `realism/bench/`. |
| `lat.md` | Design-intent citation from the four focus docs. |

## Probes

All probes live outside the report directory so `prior/` and `probes/` are untouched.

- `.tmp` location used: `/tmp/canonical-replay-probes/`. Command:
  `bun /tmp/canonical-replay-probes/probe-canonical-replay.seed1.ts`
  → 8 stages, seed `1`, no full-year simulation.
- `bun /tmp/canonical-replay-probes/probe-orientation-surface.seed1.ts`
  → observation surface and tool-schema rollout.
- `bun /tmp/canonical-replay-probes/probe-snapshot-integrity.seed1.ts`
  → tampered snapshot read (hash mismatch).
- `bun /tmp/canonical-replay-probes/probe-manifest-createdat.seed1.ts`
  → `createdAt` tamper check.
- `bun /tmp/canonical-replay-probes/check-envelope2.ts`
  → envelope key witness check.

### Observed probe results (`runtime-probed`, seed 1)

| Stage | Observed |
|---|---|
| Orientation | 520 tools exposed; `get_observation` returns `data.stateHash = 05f4e207…` and `availableTools` includes `get_observation`/`end_phase`. After `end_phase`, envelope hash becomes `2fd19c9d…` and equals `stateHash(run.state)`. `navBasis = holding`. |
| Observation fields | `get_observation` data includes `stateHash`, `navBasis`, `finance`, `fields`, `workOrders`, `marketReport`, `cashCents`; 520 available tools; schema rollout `hand-written 111`, `generated 415`, `permissive 0`, `unknown 0` (total 526). |
| Canonical hash | Key-order invariant `true`; `-0 == 0` `true`; `canonicalHashCached == canonicalHash` `true`; rejects `NaN` ("non-finite numbers"), unsafe integers, and cycles. `rawSha256` (`c328fa…`) differs from canonical digest (`2fd19c…`). |
| Facade hash | `stateHash(state) == canonicalHash(state) == snapshot.stateHash == observation envelope stateHash` all `true`. `stateIdentity(state).canonical == stateHash(state)` `true`. |
| Replay timeline | 4 day logs + 1 transcript → 5 entries; timeline JSON identical on repeat; tick-monotonic `true`. 5 replay frames; frame `stateHash` equals raw SHA-256 of canonical frame state (`true`), never the canonical digest (`false`). `seekCursor` and `cursorFrame` behave; latest snapshot equals live session state and hash. |
| Manifest sealing | Two writes byte-identical; clock-derived `createdAt = 2026-03-02T06:00:00.000Z` equals `manifestTimestampFromClock`. Valid manifest verifies `true`; wrong runId/catalog, tampered state, tampered manifest `stateHash`, missing manifest and malformed JSON all `false`. |
| Re-run probe | Same 6-step seed-1 script twice: step hashes equal, terminal hash `23f7d9e4…` equal, snapshot hash equal, manifest bytes equal (`manifestSha256 = 6b448a3f…`). |
| Domain-validity gap | Hash-valid but ledger/cash-inconsistent state: `assertStateInvariants` throws "ledger cash must equal the finance cash balance"; `verifyRunManifest` returns `false`; injecting the same hash-consistent state as a snapshot row makes `readLatestSnapshot` throw the same invariant error. |
| Snapshot tamper | Mutated `state_json` with original digest → `readLatestSnapshot` throws "snapshot state hash does not match its stored digest". |
| CreatedAt tamper | Rewriting `createdAt` to `1999-01-01T00:00:00.000Z` still verifies `true` (finding). |
| Envelope witness | `stateHashBefore` / `navCentsBefore` are `undefined` for both a successful read and a `VALIDATION_ERROR` no-op despite unchanged state (finding). |
| Settlement | Archive round trip: `writeRunArchiveManifest` + `verifyRunArchiveManifest` `true`; root `dc87d83d…`. Committed seed-1 reference: `outcome completed`, `profitCents -23045970`, `harvestedCropLots 0`, `finalHash 362bcd64…`. Bench seed-1 full-year `finalStateHash a8713b8e…` (different driver, so it does not equal the scripted reference hash). |
| Timing | One simulated day via `advance_one_day` measured **15,659 ms** — basis for the no-365-day-rerun limitation. |

### Limitation (recorded)

A live 365-day dispatcher year was **not** executed: at ≈15.7 s per simulated day that is ≈95 minutes. Year-scale claims therefore rest on source verification plus the committed seed-1 artifacts (`docs/reference/scripted-year-baseline.json`, `realism/bench/bench.json`). The committed seed-1 scripted year is not profitable and harvests no crop lots, so the "profitable canonical replay year" could not be demonstrated from committed evidence either.

## Source symbol anchors and live-caller chains

| Anchor | Present | Live caller chain |
|---|---|---|
| `src/farmbench/core/canonical.ts#canonicalHash` | yes | `facade.ts:448` (`stateHash`); `run-manifest.ts:97,154`; `state-identity.ts:36`; `archive.ts` root; 146 occurrences in `src/`. |
| `src/farmbench/engine/facade.ts#stateHash` | yes | `facade.ts:439` (`snapshot`); `dispatcher.ts:683` (`envelopeStateHash`, called by `snapshotCached:687` and every envelope); `tools/registry/observe.ts:362` (`get_observation`); `scripted.ts:140`, `delegation.ts`, `lifecycle-drivers.ts`. |
| `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` | yes | `cli/commands/timeline.ts:83` (only production caller); `tests/unit/runner/replay-viewer.test.ts`. |
| `src/farmbench/persistence/run-manifest.ts#verifyRunManifest` | yes | `run-manager.ts:321` (`reconcileManagedRunResult`); `cli/commands/verify-run.ts:37`; Elysia `routes/runs.ts:228,1035`. |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | `tools/registry/observe.ts:350` (`get_observation`); `runner/delegation.ts:123`; `runner/play.ts:176`; `observe.ts:1079,6594`; `performance.ts:188`. |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | `runner/tool-validation.ts:13` (schema validation); `runner/dispatcher.ts:59` (available tools); `tools/registry-types.ts:8`, `registry.ts:19`, `registry/inputs.ts:47`, `registry/schema-extras.ts:10`. |
| `src/farmbench/validity/state-identity.ts#stateIdentity` | yes | Tested crosswalk; `STATE_HASH_SURFACES` published constant. |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/provenance-integrity.md#Canonical hashing` | yes |
| `lat.md/runner-internals.md#Replay timelines and perturbation` | yes |
| `lat.md/persistence.md` | yes |
| `lat.md/validity.md` | yes |

## Probe source

The canonical probe is reproduced here so the run is auditable without shipping into `probes/`:

```ts
// /tmp/canonical-replay-probes/probe-canonical-replay.seed1.ts (core excerpt)
const run = await createRun({ seed: '1' });
const session = createSession(run);
const obs = await invokeTool(session, 'get_observation');
// obs.stateHash === stateHash(session.run.state) === canonicalHash(session.run.state)
const phase = await invokeTool(session, 'end_phase');
// envelope hash changes to 2fd19c9d… and equals facade stateHash

// canonical determinism
canonicalHash({ b: 1, a: { y: 2, x: 3 } }) === canonicalHash({ a: { x: 3, y: 2 }, b: 1 });
canonicalHash({ v: -0 }) === canonicalHash({ v: 0 });
canonicalHashCached(state) === canonicalHash(state);

// manifest seal
await writeRunManifest(dir, 'run-m', state, catalogHash);
await verifyRunManifest(dir, 'run-m', state, catalogHash); // true

// domain-invalid state (ledger/cash mismatch)
const invalid = { ...state, finance: { ...state.finance, cashCents: state.finance.cashCents + 1 } };
assertStateInvariants(invalid); // throws
await verifyRunManifest(dir, 'run-inv', invalid, catalogHash); // false

// replay frames
frames.every(f => f.stateHash === sha256HexUtf8(canonicalStringify(f.state))); // true
```

## Summary

- Source anchors checked: 7, missing: 0.
- Prompt-named symbols with live callers: 6/7 (only `buildFullReplayTimeline` is CLI-only, see findings).
- `lat.md` references unresolved: 0.
- Runtime probes executed: 5; all passed except the two documented defects (`stateHashBefore` witness, `createdAt` seal).

## Implementation verification (2026-12-31)

Exact commands run after implementing the five findings, with results:

| Command | Result |
|---|---|
| `bun test tests/unit/runner/dispatcher.test.ts` | PASS — 29 pass, 0 fail (includes new pre-call witness test). |
| `bun test tests/unit/persistence/run-manifest.test.ts` | PASS — 5 pass, 0 fail (includes new tampered-`createdAt` test). |
| `bun test tests/unit/runner/manifest-reproducibility.test.ts` | PASS — 8 pass, 0 fail (replaced stale legacy test; new observation crosswalk test). |
| `bun test tests/unit/persistence/integrity.test.ts` | 8 pass, 1 pre-existing unrelated fail (`shape-valid state with broken invariants is rejected on read` expects `INVALID_PERSISTED_DATA`, received `STATE_HASH_MISMATCH`; the replay-cursor frame crosswalk test passes). |
| `bun test tests/unit/runner/replay-viewer.test.ts` | PASS — 5 pass, 0 fail (updated `ReplayFrame` helper). |
| `bun test -t "honours a day horizon" tests/unit/runner/dispatcher-scripted.test.ts` | PASS — 1 pass, 0 fail. |
| `bun scripts/canonical-replay-fixture.ts --write` | PASS — wrote `docs/reference/canonical-replay-fixture.json` (seed 1, 1 day, 5 frames). |
| `bun scripts/canonical-replay-fixture.ts` | PASS — `Canonical replay fixture verified (seed 1, 1 day, 5 frames).` |
| `bun src/farmbench/cli.ts run --driver noop_loop --seed 1 --horizon-days 1` | PASS — `steps: 4`, `finalHash: 6a1665f1ccb9841def121f774d84f6da099c218f2a308fd76adbfb802cc34a3d`, `navCents: 22141437`, matching the fixture. |
| `bun src/farmbench/cli.ts run --driver scripted_farm_year --horizon-days 1` | Expected rejection — exit 2, `--horizon-days is only supported with --driver noop_loop.` |
| `bunx biome check <all touched src/test/script files>` | PASS for our changes — 0 errors, 2 pre-existing `noShadow` warnings in `dispatcher.ts`. |
| `bunx tsc --noEmit -p <scoped temp tsconfig for the changed files>` | Environment-limited — timed out at 240 s (exit 124) before reporting any diagnostics; the temp tsconfig was removed. |
| `lat check` | 261 pre-existing repo-wide errors unchanged; 0 errors in any touched `lat.md` file (`runner-internals.md`, `cli-and-operations.md`, `scripts-and-tooling.md`). |
| `bun test tests/unit/runner/envelope-cache.test.ts` (observed while locating a test) | 1 pre-existing unrelated fail (NAV mismatch from `canonicalNavBreakdown` NPC adjustment); no change kept in this file. |

### New committed evidence

- `docs/reference/canonical-replay-fixture.json` — seed `1`, horizon 1 day (4 ticks), 5 replay frames; `terminalStateHash` `6a1665f1…`, `manifestSha256` `46ac71b8…`; every frame exposes `stateHash` (raw-sha256) plus `canonicalStateHash`.
- `scripts/canonical-replay-fixture.ts` — regenerates (`--write`) or verifies the fixture; `scripts/check-reference-year.ts` asserts it on every check run.
- `lat.md/runner-internals.md` — `buildFullReplayTimeline` recorded as operator/CLI-only by design.
- `lat.md/cli-and-operations.md` — documents `--horizon-days` (1..365, `noop_loop` only).
- `lat.md/scripts-and-tooling.md` — documents the canonical-replay fixture check.

### Remaining environment limitation

A live 365-day dispatcher year remains impractical in this environment (≈15.7 s per simulated day → ≈95 min); no such sweep was run. The committed canonical-replay fixture now covers a seeded dispatcher horizon end-to-end (state hash, sealed manifest bytes and replay frames) in about 30 seconds.


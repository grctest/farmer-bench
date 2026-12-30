# 08 — Evidence and settlement

**Stage question:** does a fixed-seed 365-day year prove the persisted codec round-trips, or was only the other codec tested?

**Outcome: neither codec has year-scale persisted evidence.** The committed seed-1 reference year is an economic/`finalHash` artifact only — it carries no grid checksum, delta stats, or run store. The only persisted-codec round-trip evidence is the unit test plus the short fixed-seed probes in this report (a few phases / days). The `smoke` command named in the prompt is a no-op clock check and cannot take a mid-season grid snapshot.

## Evidence

### Probe 05 — `bun run farmbench smoke --seed 1` (`runtime-probed`)

```
{"kind":"m0_noop_clock_smoke","seed":"1","phasesAdvanced":4,
 "finalClock":{"yearIndex":0,"day":2,"phase":"morning","ticks":4},
 "notice":"This smoke test does not run farm mechanics and is not a scored benchmark run.",
 "stateHash":"e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a"}
```

`src/farmbench/cli/commands/smoke.ts#runSmokeCommand` advances the clock four phases and returns a hash of the constant result — it never loads a run, allocates a grid, opens a store, or writes a snapshot. The prompt's "take mid-season snapshots under `bun run farmbench smoke --seed 1`" is not possible with this command.

### Year-scale reference artifact (`year-scale-reference`)

`docs/reference/scripted-year-baseline.json` (kind `reference-year-baseline`, schema 2, `days: 365`):

```
attempts:
  seed 1 -> completed, profitCents -23045970, harvestedCropLots 0, finalHash 362bcd64b316...
  seed 2 -> completed, profitCents -27508202, harvestedCropLots 0, finalHash 381dffcf99a9...
  seed 3 -> completed, profitCents -16597981, harvestedCropLots 0, finalHash 69d35cfb6795...
```

- The artifact has **no** `grid`, `checksum`, `delta`, or snapshot field (confirmed by scanning the JSON).
- `scripts/reference-year-common.ts#computeReferenceAttempts` calls `runScriptedFarmYears(seed, years, 'dispatcher', ...)`; the reference driver does not create a managed run or persist a run store, so no grid record is produced at year scale.
- The seed-1 reference year is net-negative and harvests 0 crop lots, so it does not exercise the agronomic paths that would make grid deltas consequential even if a store had been written.

### What actually proves the codec (`runtime-probed` + `source-verified`)

- `tests/unit/engine/grid-tick-wiring.test.ts` `mid-season persisted replay equals uninterrupted season` (8 phases, pass) and `moisture delta round-trips the dirty-chunk slices` (pass).
- `tests/unit/engine/p1-spatial-realism.test.ts` `P1 persisted chunk deltas restore in replay` (status exposes snapshot/layer/dirty chunks and restores).
- Probes 02–04 in this report: full-dirty delta replay at tick 1, empty-dirty Night snapshots, and a two-day persisted checksum match.

## Works / broken / fix

- **Works:** the codec is proven on short fixed-seed horizons through the dispatcher and through the committed unit tests.
- **Broken (F-07):** `smoke` is a no-op that cannot produce the mid-season snapshot the prompt asks for; the prompt's named probe path is unusable for this lens.
- **Broken (F-08):** no year-scale persisted-codec evidence exists; the reference artifact omits grid checksum/delta telemetry.
- **Fix:** extend `scripts/reference-year-common.ts` to write a managed run store for at least seed 1 and include `gridLiveChecksum`/`gridSnapshotStatus` in each attempt; alternatively add a dedicated year-scale replay test. Either add mechanics to `smoke` or document that `smoke` is clock-only.


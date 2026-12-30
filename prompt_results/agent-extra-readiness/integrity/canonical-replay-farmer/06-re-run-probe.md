# 06 — Re-run probe: same fixed seed twice, byte-for-byte

## Contract

`README.md` promises "the same seed produces the same farm, byte for byte"; `lat.md/provenance-integrity.md#Determinism and canonical shape` requires scored canonical hashes to exclude wall-clock timing and diagnostics.

## Probe design (`runtime-probed`, seed 1)

Two independent `createRun({ seed: '1' })` + `createSession` sessions executed the same 4-step action script (`end_phase` ×4, then `get_observation`), each sealed with `writeRunManifest` into its own temp directory. Compared:

- per-step `stateHash` (initial root plus one after each `end_phase`);
- terminal `stateHash`;
- `snapshot(run).stateHash`;
- raw `manifest.json` bytes and their SHA-256.

## Observed results

```
stepHashesEqual: true            (6 hashes)
terminalHashEqual: true
terminalHash: 23f7d9e4a419afeeb3e2624f28ee5b35f0a024a96b73e7a80f78ea0e76ddcb05
snapshotHashEqual: true
manifestBytesEqual: true
manifestSha256: 6b448a3f3c8a389697a18684b3dbacb64d33e1532211b255297ecdd9b1820515
```

## What works / what is broken

- **Works:** canonical state hashes, snapshot hashes and sealed manifest bytes are bit-identical across independent same-seed runs. The manifest timestamp is clock-derived (`manifestTimestampFromClock`), so wall-clock time cannot leak into the seal.
- **Not probed:** a full 365-day re-run (see [08-evidence-settlement.md](08-evidence-settlement.md); one day costs ≈15.7 s).

## Fix

No defect in determinism. To make the guarantee CI-checkable at full horizon, ship a committed seed-1 year fixture and assert the terminal hash/manifest digest (F2).


# 04 — Hash check

**Stage question:** is the recomputed `finalHash` compared to the supplied `finalHash`, with mismatch detected?

## Code path

`src/farmbench/validity/baselines.ts:265-272`:

```ts
if (
  measured.navCents !== baseline.navCents ||
  measured.finalHash !== baseline.finalHash
) {
  mismatches.push(
    `${baseline.driverId}:${baseline.seed} evidence mismatch (supplied nav=…; recomputed nav=…)`,
  );
}
```

`measured` comes from a fresh `runLifecycleDriver` invocation with the row's own `driverId`/`seed`/`days` (lines 260-264). The comparison is exact string equality on the canonical `finalHash`; `mismatches` is folded into `pass` at line 288 and printed in `failures` (289).

## Probes (`--seed 1`, `days: 5`, `null` driver)

| Supplied | Result |
|---|---|
| real `2e2fe27e…` | no hash failure; `pass: true` with a beating heuristic |
| `f`×64 | `pass: false`; `null:1 evidence mismatch (supplied nav=22052086 hash=ffff…; recomputed nav=22052086 hash=2e2fe27e…)` |
| wrong outcome (`bankrupt` for a `completed` run) | `pass: false`; `null:1 outcome mismatch` (lines 273-277) |

`runtime-probed`; the mismatch text names both hashes, so a tampered hash is detected and reported.

## Edge cases

- `parseBaselineGateInput` does not check hash shape (`src/farmbench/validity/baselines.ts:185` accepts any string), so a malformed hash survives parsing and is only caught at recompute. Fail-closed overall, but the mismatch message is the only place the malformed value is surfaced.
- The gate compares only hashes it was *supplied*; it does not pin the expected hash to a committed artifact (see 03).
- For the committed seed-1 `null` row the hash comparison currently fails because the engine no longer produces `26d5020f…` (measured `3ccd631d…`), not because of tampering.

## Verdict for this stage

- **Works:** recomputed hash is compared exactly to the supplied hash; mismatch is detected, named and fails the gate.
- **Broken / missing:** no hash-shape validation at parse; expected hashes are not pinned to any committed artifact, so the check can only detect *disagreement with the supplied claim*, never *staleness relative to a committed record* (which is how the current drift went unnoticed).
- **Fix:** validate `^[0-9a-f]{64}$` in `parseBaselineGateInput`; add the committed artifact so the expected hash has a second authority (see F1/F4).


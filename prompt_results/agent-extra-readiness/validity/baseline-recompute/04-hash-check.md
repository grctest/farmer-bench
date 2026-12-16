# Stage 4 - Hash check

## Is the recomputed finalHash compared to the supplied finalHash?

**Yes (source-verified).** baselines.ts:265-272:

```ts
if (measured.navCents !== baseline.navCents ||
    measured.finalHash !== baseline.finalHash) {
  mismatches.push(`${driverId}:${seed} evidence mismatch (supplied nav=... hash=...; recomputed nav=... hash=...)`);
}
```

A mismatch is a failure string, and `pass` requires `mismatches.length === 0`
(baselines.ts:285-290). The measured `outcome` is also compared (273-277).

## What is not compared

- No `stateHash` chain, no per-phase hashes, no archive root - only the
  driver's reported finalHash/NAV/outcome.
- The finalHash is the driver's own returned value; nothing re-verifies it
  against a persisted archive.
- If a supplied baseline row names a seed that the driver rejects (e.g. an
  unknown opening), `runLifecycleDriver` throws and the gate rejects by
  exception rather than a structured failure.

# Immutability discipline — re-audit (current source)

Read-only re-audit of `FarmState` update discipline, canonical key omission and identity-keyed caches. All prior findings were re-checked against current source.

**Verdict:** no in-place `FarmState` mutations were found in `src/`; `createSession` now takes an immutable copy. The documentation was corrected to describe the cache accurately. Two issues remain: a stale test still expects in-place session mutation (and fails), and the dispatcher's envelope hash cache relies on an unenforced nested-immutability contract with no regression test.

Key documents: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md). No repository file was changed.

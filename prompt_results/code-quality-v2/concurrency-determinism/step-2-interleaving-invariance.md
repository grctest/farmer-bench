# Step 2 — Interleaving invariance

Evidence: **[RT]** (`bun test tests/unit/parallel-determinism.test.ts`, captured in `/tmp/opencode/evidence/test-parallel-determinism.txt`), **[SRC]**.

`parallel-determinism.test.ts` asserts `checksumScalar(inline) === checksumScalar(ref)` and, for workers in `[1,2,4,8]`, `checksumScalar(parallelResult.value) === checksumScalar(ref)` (`:52-66`). **Result: 2 pass / 0 fail, 14 expects.**

Under `lat.md/testing.md#Determinism and parallelism`'s 6-dp checksum contract this is acceptable. Earlier probing found 0/1 workers raw-equal and 2/4/8 differing by ~1e-16 while 6-dp checksums agree; the current test still compares only `checksumScalar`, so the *wording* "bit-identical" (finding 1) remains broader than the *tested* invariant. No engine math was changed and no new interleaving defect reproduced.

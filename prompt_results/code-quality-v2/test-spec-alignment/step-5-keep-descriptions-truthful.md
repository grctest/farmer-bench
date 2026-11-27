# Step 5 — Keep descriptions truthful

Update spec wording when a test's actual assertion has changed, without deleting coverage.

## Source-verified spot checks

| Spec | Claim | Test body check |
|---|---|---|
| `lat.md/tests/golden.md:7-12` | "canonical JSON has a stable encoding; counter RNG has a stable vector" | `tests/golden/core.test.ts` — 4 tests; `bun test tests/golden` exited 0 (runtime-probed) |
| `lat.md/tests/unit-engine.md:5-9` | "field microclimate makes low pockets colder and wetter than ridges; field offsets conserve the regional mean" | `tests/unit/engine/agronomy-environment-depth.test.ts` — 6 tests referenced at line 99 and following |
| `lat.md/tests/unit-engine.md:1549` | "observation turns a stalled work order into an actionable alert instead of a bare status string" | `tests/unit/engine/work-order-recovery-alerts.test.ts` has two child refs matching the two `###` children; no contradiction observed |
| `lat.md/testing.md:45` | "the full nine-layer `LAYER_ORDER` table is exposed but still has known upward edges in other layers" | matches `scripts/check-architecture.ts` doc and source; see architecture audit F1 |

## Stale prose found

`lat.md/testing.md:17,21` describes a machine-checked bidirectional linkage with `require-code-mention: true` on "each leaf-bearing spec file", but `lat.md/tests/unit-engine.md:1` has no frontmatter (F1) and `lat.md/tests/tests.md:1` has none either. Prose should say the gate applies only to files that opt in via frontmatter, or the two files should opt in. This is a documentation truthfulness defect, not a test assertion defect.

`lat.md/code-quality-improvements.md:33` claims "All 15 individual gates are green"; runtime-probed `bun run check` exited 1 at `file-size` and `bun run cycles` exited 1 with a 71-module cycle (see step 6 and the architecture audit). This is stale documentation (F5).

## Verdict

No spec overview was found whose wording contradicts a current assertion in the sampled files. The truthfulness gap is in `lat.md/testing.md` and `lat.md/code-quality-improvements.md`, not in `lat.md/tests/**` leaf sections.

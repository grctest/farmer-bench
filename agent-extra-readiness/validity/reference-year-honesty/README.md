# Reference-year honesty — audit index

**Scope.** One narrow systems lens: whether reference-year artifacts are recomputed from committed seeds and checked for drift honestly, with **no profitability floor**, end-to-end through the public tool surface and the 365-day season. Farm life, succession, nutrient tech trees, marketing and livestock systems are out of scope except where reference-year recomputation changes them.

**Persona.** An AI agent running a 365-day season with fixed seed `1` through `createRun` → `createSession` → `invokeTool` and the CLI/`bun run` public surface; no live model provider used.

**Method.** Design docs first (`lat.md/validity-evidence.md#Baselines`, `lat.md/validity.md#Publication gates`, `lat.md/scripts-and-tooling.md#Calibration and release`, plus the other non-test `lat.md` docs and root `README.md`), then live-caller tracing and `--seed 1` probes. Nothing is reported as passing without a traced caller or an observed probe result.

**Probe environment note (honesty).** The `/workspace/farmer-bench` mount intermittently returned `EIO` mid-audit (directory reads, `bun` cwd loads and `node_modules` reads all failed at times). To avoid fabricating results, every runtime probe below was executed against a stable byte-verified snapshot at `/var/tmp/opencode/farmer-bench`: its `docs/reference/scripted-year-baseline.json` md5 (`ac4a0e533101a923d7e08e5085d6aa57`) matched the committed artifact, and the key scripts matched byte-for-byte in size (`check-reference-year.ts` 2454 B, `reference-year-common.ts` 2007 B, `validity-gates.ts` 10687 B, `release.ts` 4315 B). Source symbols were traced in that same tree. All artifact-tamper probes restored the file and ended at the original md5.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fields identified; docs self-contradictory |
| 2. Reference run | [stage-2-reference-run.md](stage-2-reference-run.md) | Works; non-atomic write, misleading log |
| 3. Artifact read | [stage-3-artifact-read.md](stage-3-artifact-read.md) | **Broken** — parsed, not validated |
| 4. Independent recompute | [stage-4-independent-recompute.md](stage-4-independent-recompute.md) | Works — genuinely seed-derived |
| 5. Drift check | [stage-5-drift-check.md](stage-5-drift-check.md) | Numeric fields compared; verdict not gating |
| 6. Boolean-only probe | [stage-6-boolean-only-probe.md](stage-6-boolean-only-probe.md) | Suspected seam **closed** (probe) |
| 7. Profitability-floor probe | [stage-7-profitability-floor-probe.md](stage-7-profitability-floor-probe.md) | No floor (deliberate); publication is a script |
| 8. Evidence and settlement | [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Recompute live, not cosmetic; not decision-gating |

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — reference-year drift verdict gates no release decision (`scripts/release.ts#RELEASE_COMMANDS`, V5 has no supplier).
2. **High** — committed artifact is trusted, not validated (`readReferenceArtifact`; header fields ignored; malformed JSON crashes).
3. **High** — no profitability floor by design; all three reference seeds lose ~$49k–$56k.

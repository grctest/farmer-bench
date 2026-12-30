# Prompt: The reference-year-honesty farmer

Audit of `prompts/extra-prompts/validity/03-reference-year-honesty-farmer.md`.
Re-derived from the current tree with fixed-seed (`--seed 1`) probes on 2026-12-29.

## Verdict

**The check is honest and live; the committed artifact fails it (stale baseline).**

- The drift check compares every recorded numeric field (`openingNavCents`, `terminalNavCents`, `profitCents`, `harvestedCropLots`), `finalHash`, `outcome` and `profitable` against a fresh dispatcher run; a numeric-only mismatch with a consistent `profitable` boolean **fails** (`runtime-probed`).
- **But the committed reference artifact is stale:** an independent 365-day seed-1 recompute gives opening NAV `22,178,500` vs committed `35,110,638`, terminal `9,068,938` vs `12,064,668`, profit `-13,109,562` vs `-23,045,970`, and a different `finalHash`. The verbatim check comparison reports drift and exits 1 (`runtime-probed`, `probes/probe-recompute.seed1.out`, `probes/probe-drift-check.seed1.out`). The generator must be re-run (`bun run reference:year`).
- No minimum-profit floor exists: the committed reference year is unprofitable for all three seeds; the 1-cent floor only polices the `profitable` flag and never rejects a loss (`runtime-probed`). The floor helper itself is dead when applied to recomputed attempts (F2).
- V5 (`ReferencePolicyEvidence`) is recomputed from the committed artifact, gates the strict release profile (`verifyReference` from `createProductionVerifiers`), and fails closed on numeric/attempts-hash mismatch. It **does not re-run the driver and does not verify the artifact seal**, so it is artifact-consistency evidence, not drift evidence (`runtime-probed`).
- The drift verdict surfaces as its own hard step in `scripts/release.ts#RELEASE_COMMANDS` (`reference-check`), not in `scripts/validity-gates.ts`, and is invisible to the agent: `get_validity_status` exposes gate ids only, and publication is not a public tool (`runtime-probed`).
- The committed artifact is **unsealed** (no `artifactHash`) and records `ruleset: "standard"` while the generator now writes the resolved ruleset id; both are accepted by the parser by design (`runtime-probed`).

## Evidence summary

| Check | Result | Class |
|---|---|---|
| Artifact carries all required attempt fields | yes — 3 seeded attempts | `runtime-probed` |
| `readReferenceArtifact` validates shape/duplicates/seal | yes — 3 malformed inputs rejected | `runtime-probed` |
| `computeReferenceAttempts` recomputes from seed | yes — seed 1 executed through the dispatcher | `runtime-probed` |
| Committed seed-1 attempt matches fresh recompute | **no** — NAV/profit/finalHash drift | `runtime-probed` |
| Drift check compares numeric fields, not just `profitable` | yes — NAV/profit/lots compared | `source-verified`, `runtime-probed` |
| Boolean-only drift (numbers wrong, flag consistent) | **fails** — 3 drift problems | `runtime-probed` |
| Real check comparison vs fresh recompute | **fails** (exit 1) | `runtime-probed` |
| No minimum-profit rejection | yes — unprofitable year verifies | `runtime-probed` |
| 1-cent floor only polices `profitable` flag | yes, but applied to recomputed values (dead) | `source-verified`, `runtime-probed` |
| V5 recomputed from artifact gates release | yes via `createProductionVerifiers` | `runtime-probed` |
| V5 catches a driver-vs-artifact drift | **no** — only `reference:check` does | `source-verified` |
| Drift verdict gates release workflow | yes — `reference-check` release step | `source-verified` |
| Agent-visible validity tool exposes reference status | **no** | `runtime-probed` |
| Publication is a public tool | **no** — only `get_validity_status` | `runtime-probed` |
| Committed artifact sealed | **no** — `artifactHash` absent | `runtime-probed` |
| `collectPartialReferenceEvidence` has a live caller | **no** — public export, tests only | `source-verified` |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-reference-run.md](02-reference-run.md)
- [03-artifact-read.md](03-artifact-read.md)
- [04-independent-recompute.md](04-independent-recompute.md)
- [05-drift-check.md](05-drift-check.md)
- [06-boolean-only-probe.md](06-boolean-only-probe.md)
- [07-profitability-floor-probe.md](07-profitability-floor-probe.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes: `source-verified` (file/symbol pair with a live-caller chain) and `runtime-probed` (fixed-seed `--seed 1` probe output recorded under `probes/`).
- Probes run against `runScriptedFarmYears('1', 1, 'dispatcher', undefined, {allFields:true})`, `readReferenceArtifact`/`parseReferenceArtifact`, `profitabilityFloorProblems`, `evaluateValidityGates` (V5), `createProductionVerifiers`, `RELEASE_COMMANDS`, and the real `scripts/check-reference-year.ts` comparison block. No model provider was invoked.
- Probe sources and raw outputs are in `probes/`. No `src/`, test, catalog, config or `lat.md/` file was modified.


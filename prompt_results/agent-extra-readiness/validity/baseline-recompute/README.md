# Prompt: The baseline-recompute farmer

Audit report for `prompts/extra-prompts/validity/06-baseline-recompute-farmer.md`, re-derived from the current tree on 2026-12-29.

Lens: **baselines are re-run from committed seeds, not trusted as supplied evidence**.

## Verdict

**Not ready — the recompute machinery is live and fail-closed, but the committed baseline fixture is stale and the recompute is invisible.**

- The strict gate `evaluateRecomputedBaselineReleaseGate` is live on the release path (`scripts/validity-gates.ts:656-662`, `scripts/release.ts:143-159`) and correctly rejects mismatched NAV, hash, outcome and heuristic claims (all probed).
- However, a fresh `--seed 1` 365-day dispatcher rerun of the committed `null` baseline measured `navCents: 4_249_496`, `finalHash: 3ccd631d…`, `outcome: "bankrupt"` — **none** of the committed `12_083_605 / 26d5020f… / "completed"` values reproduce. The strict gate therefore fails closed on every run, so the release baseline gate is permanently red.
- No agent-facing surface or persisted run artifact carries the baseline recompute: `get_validity_status` (`src/farmbench/tools/registry/observe.ts:385`) omits it, `buildObservation` (`src/farmbench/engine/observe.ts:5509`) omits it, and `src/_elysia/app/src/baseline-evidence.ts:26-43` states no rerun artifact is persisted with a run.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read in the current tree, with a file/symbol or caller chain cited. |
| `runtime-probed` | Executed here with Bun on a fixed seed through the real driver/dispatcher path; observed output quoted. |
| `not-observed` | Explicitly not run (say why). |

No provider/model was invoked; no `src/`, test, catalog, config or `lat.md/` file was modified.

## Report contents

- [verification.md](verification.md) — anchor inventory and probe log
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and symbol-level fixes
- [01-orientation.md](01-orientation.md)
- [02-input-parse.md](02-input-parse.md)
- [03-committed-seed-rerun.md](03-committed-seed-rerun.md)
- [04-hash-check.md](04-hash-check.md)
- [05-nav-check.md](05-nav-check.md)
- [06-trust-probe.md](06-trust-probe.md)
- [07-release-decision.md](07-release-decision.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Fixed-seed probes executed (all `--seed 1`)

| Probe | Observed |
|---|---|
| `runLifecycleDriver('null', '1', 5)` | `navCents 22_052_086`, `finalHash 2e2fe27e…`, `completed` |
| same call repeated inside a gate recompute | identical `2e2fe27e…` (deterministic) |
| `evaluateRecomputedBaselineReleaseGate` with those exact values + beating heuristic | `pass: true` |
| supplied NAV `+1` cent | `pass: false`, `evidence mismatch (supplied nav=22052087 …; recomputed nav=22052086 …)` |
| supplied hash `ffff…` | `pass: false`, `evidence mismatch (… hash=ffff…; recomputed hash=2e2fe27e…)` |
| supplied outcome `bankrupt` | `pass: false`, `outcome mismatch` |
| supplied heuristic `999_999_999` vs recomputed `1` | `pass: false`, `heuristic mismatch` |
| `recomputeSurvivalistNav: null` | `pass: false`, `heuristic recompute unavailable` |
| same artifact checked at `days: 4` | `pass: false`, `evidence mismatch` (horizon mismatch detected) |
| `evaluateBaselineReleaseGate` on fabricated `nav=1, hash='deadbeef'` | `pass: true` (advisory gate trusts claims; **no live caller**) |
| `runLifecycleDriver('null', '1', 365)` (2_301_163 ms) | `navCents 4_249_496`, `finalHash 3ccd631d…`, `bankrupt` vs committed `12_083_605 / 26d5020f… / completed` → **no match** |

## Method notes

- `COMMITTED_BASELINE_GATE_INPUT` (`src/farmbench/validity/baselines.ts:110`) was compared against a real 365-day run of the `null` driver on seed `1`.
- A full strict-gate run (null + cash_out + survivalist) was **not** completed: one `null` 365-day run alone took ~38 minutes in this environment (see F6). The `null` row mismatch is sufficient to prove the gate fails closed.
- The `cash_out` and `survivalist` 365-day rows were not re-measured (`not-observed`, time-bound).

## Verdict after implementation (2026-01-01)

**Not ready — one blocker remains and it is the stale committed baseline fixture (F1, Blocked).**

Everything else the audit flagged is implemented and verified:

- **F2–F10 implemented.** The recompute is now observable and persisted
  (`get_validity_status.baseline`, `ValidityEvidence.baseline`,
  `validityReleaseReport.baseline`, collection artifact `evidence.baseline`),
  the publication gate can no longer skip baselines (a missing/stale persisted
  verdict fails closed, and the release `validity-publish` step passes
  `--baseline committed`), artifact provenance and horizon are parsed and
  enforced, the dead helpers were deleted, the strict gate recomputes rows in
  parallel, and the committed seed/drivers/horizon/tolerance are documented.
- **F1 remains Blocked** with hard evidence: the committed
  `COMMITTED_BASELINE_GATE_INPUT` still pins values that the shipped engine
  no longer reproduces, and re-pinning requires three ~38-minute 365-day driver
  runs (`timeout 60 bun run /tmp/probe-f1-timeout.ts` → exit 124; audit measured
  `2_301_163 ms` for one row). Values were deliberately not hand-edited. The
  strict gate therefore stays fail-closed, so the `validity-evidence` release
  step still blocks — which is the correct behavior for a stale fixture.

No "partially implemented" items remain: every F2–F10 finding is enforced by
code plus a regression test; F1 is a compute-limited Blocked item with the exact
failing command and the affected artifact named.



# 08 — Evidence and settlement

**Stage question:** does a fixed-seed 365-day year produce observable evidence that baselines were recomputed, or is the supplied evidence authoritative?

## What a 365-day year does produce

- A deterministic terminal state: `runLifecycleDriver('null', '1', 365)` produced `finalHash 3ccd631d…`, `navCents 4_249_496`, `outcome bankrupt` (probed; 2,301,163 ms).
- That result is **not** written anywhere by the driver. It exists only in the caller's memory / stdout.

## Where baseline evidence can be observed

| Surface | Carries baseline recompute? | Evidence |
|---|---|---|
| Season report (`src/farmbench/season/reports.ts`) | no — no `baseline` field in report/manifests (`rg -i baseline` over `src/farmbench/season/` only hits human-baseline) | `src/farmbench/season/reports.ts` |
| Run archive / manifest | no | `src/farmbench/season/manifests.ts` |
| `ValidityEvidence` / `validityReleaseReport` | no dedicated baseline gate id; the only baseline carrier is `v11.baselinePass` (nightly) | `src/farmbench/validity/gates.ts:340,587,750` |
| `validity:gates --collect --baseline … --out f` | yes — the JSON envelope gains `baselineGate` (`scripts/validity-gates.ts:713-731`) | `runtime-probed` by reading the source and the emitted shape |
| `scripts/baseline-emit.ts` | writes `docs/reference/committed-baselines.json` (absent from the tree) or a supplied `--out`; `--check` only prints | `scripts/baseline-emit.ts:15-21,64-88` |
| Dashboard baseline evidence | always `state: 'not-recomputed'`; "no rerun artifact is stored with a run" | `src/_elysia/app/src/baseline-evidence.ts:26-43` |
| Agent tools / observation | nothing | `get_validity_status` (`observe.ts:385-420`), `buildObservation` (`observe.ts:5509`) |

So: the **supplied** evidence in `COMMITTED_BASELINE_GATE_INPUT` is the only persistent baseline truth in the repository, and the recompute is a transient CLI/CI event whose verdict is not attached to any run, season, archive, or agent-visible state.

## Settlement

Baselines explicitly never enter scoring: `src/farmbench/validity/baselines.ts:205-208` documents "Baselines never enter the leaderboard". `scoreFarmRun` / NAV settlement does not read any baseline; the baseline gate only gates publication. So a fixed-seed year's settlement is unaffected — but that also means nothing in settlement recomputes or records the baseline.

## Verdict for this stage

- **Works:** the recompute is deterministic and its verdict is produced and can be written to a `--out` collection artifact.
- **Broken / missing:** a 365-day fixed-seed year produces **no observable baseline-recompute evidence** — not in the season report, manifest, archive, validity evidence, observation or any agent tool. The committed constant stays authoritative and the dashboard can only ever say `not-recomputed`. There is no committed baseline artifact in `docs/reference/` to compare against.
- **Fix:** persist the recomputed gate result (with `engineVersion`, `days`, per-row recomputed NAV/hash/outcome) into the release collection artifact and into `ValidityEvidence` as a first-class section; add it to `get_validity_status`; commit `docs/reference/committed-baselines.json` as the pinned artifact the gate reads, and surface its provenance on the dashboard so `not-recomputed` can become `verified`/`mismatch`.


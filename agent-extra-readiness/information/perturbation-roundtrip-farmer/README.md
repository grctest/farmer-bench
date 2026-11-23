# Perturbation-roundtrip farmer — readiness audit index

Scope: one narrow systems lens — **under renamed-tool/label perturbation, do translated calls round-trip to the same canonical farm state, observably and correctly**? The audit runs the public `--seed 1` surface, traces `applyPromptPerturbation` → `perturbedToolList` → `translatePerturbedCall` → `invokeTool` → validity gates, and checks whether a renamed run settles to the same canonical state as baseline. It does **not** audit broad farm profitability, household/succession life, adapter transport/retries, or token accounting. Design docs read: every non-test `lat.md/*.md` file plus root `README.md`.

## Probe setup

All probes used `export PATH="/workspace/.tools:$PATH"` and a unique `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-12`. No live model provider was invoked. Reported values are observed outputs, not hand-authored.

| Probe | Command | Observed result |
|---|---|---|
| Smoke | `bun run farmbench smoke --seed 1` | `phasesAdvanced: 4`, `clock.ticks: 4`, `stateHash e4f7b0d0…` |
| Baseline run | `bun run farmbench run --seed 1 --perturbation baseline` | `steps: 1460`, `finalHash 8ef4a986…`, `navCents: 21175513` |
| Renamed run | `bun run farmbench run --seed 1 --perturbation renamed` | `steps: 1460`, `finalHash b6c45d43…`, `navCents: 21175513` |
| Unlabelled run | `bun run farmbench run --seed 1` | `steps: 1460`, `finalHash 718082a3…`, `navCents: 21175513` |
| Reworded run | `bun run farmbench run --seed 1 --perturbation reworded` | `steps: 1460`, `finalHash 75ea58d9…`, `navCents: 21175513` |
| Rename-map / translation probe | `bun /tmp/opencode/probe-information-12/probe-roundtrip.ts` | `toolCount: 403`; rename round-trip failures `0`; alias collisions `0`; canonical names ending `_v2`: `[]`; `applyPromptPerturbation` rewrites only the `Available tools:` line; `get_observation_v2` translated → `get_observation`; untranslated invoke → `UNKNOWN_TOOL`, translated invoke → `OK`; `get_field_status` / `get_work_orders` / `get_observation` all `ok:true` |
| Units label probe | `bun -e "...displayAreaFields/translatePerturbedCall..."` | `displayAreaFields({acres:100},'units') → {acres:40.469}`; `translatePerturbedCall({area_hectares:40.469}) → {acres:100.001}`; `translatePerturbedCall({acres:40.469}) → {acres:40.469}` (no back-translation) |
| Static live-caller traces | `grep`/`read` across `src/`, `scripts/` | `perturbedToolList` has no production caller; all five `validityReleaseReport(...)` callers pass no verifiers; no cross-profile canonical-state comparison exists |

**Baseline-vs-renamed interpretation.** The four `--seed 1` runs are identical in steps (1460) and NAV (21,175,513 cents); only `finalHash` differs, and it differs for *every* label (`baseline`, `reworded`, `renamed`, and no label). The delta is the `runConfig.perturbationProfile` provenance label stamped by `applyRunProvenanceToState`, not a translated-call mutation. The default `noop_loop` driver never builds a perturbed prompt and never translates a call — it only calls `end_phase`/`end_day`. So the persona's mandated `run` probe cannot detect a translation defect.

**Blocker / environment note.** After the probes were captured (~05:47), a concurrently running agent introduced an extra `}` in `src/farmbench/engine/soil-grading.ts:261-268`, so subsequent engine imports and `bun run farmbench run …` fail to parse (`error: Unexpected }`). This is outside the perturbation lens and outside this audit's remit (read-only); the perturbation-path source files themselves were stable during the audit (mtimes ~04:00–04:02). All results above were observed before that edit.

## Stage documents

1. [01 — Perturbation contract](01-perturbation-contract.md) — does `applyPromptPerturbation` touch prompt text only?
2. [02 — Renamed tool list](02-renamed-tool-list.md) — is `perturbedToolList` live, consistent and reversible?
3. [03 — Call translation](03-call-translation.md) — are tool name and argument fields restored exactly?
4. [04 — Dispatcher execution](04-dispatcher-execution.md) — does the canonical call reach `invokeTool` and mutate real state?
5. [05 — Round trip](05-round-trip.md) — do baseline and renamed produce identical state transitions at seed 1?
6. [06 — Verifier](06-verifier.md) — does any verifier recompute roots and fail closed on a cross-profile mismatch?
7. [07 — Settlement](07-settlement.md) — do cash, NAV and outcomes match across perturbation profiles?
8. [08 — Evidence and settlement](08-evidence-and-settlement.md) — does the named probe show the renamed run settling to the same canonical state?

## Ranked findings (top 3)

See [findings-and-fixes.md](findings-and-fixes.md) for all findings and exact fixes.

1. **Critical (F1)** — the public `run --perturbation` flag is a provenance label only; the mandated baseline-vs-renamed probe never builds a perturbed prompt or translates a call, so it cannot detect a translation defect.
2. **High (F2)** — no verifier compares canonical state across perturbation profiles; `validityReleaseReport` is always called without verifiers and `ValidityVerifiers` has no cross-profile comparator.
3. **Medium (F4)** — the `units` label profile renders converted areas under the unchanged `acres` key; a call that copies the displayed field is not back-translated and silently mutates canonical area.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/providers.md#Fidelity and perturbation` (prompt-only rewrite, translate calls back), `lat.md/runner-internals.md#Session snapshots and perturbation` and `#Replay timelines and perturbation` (profiles, `applyPromptPerturbation`, `translatePerturbedCall`), `lat.md/validity.md#Independent verifiers` and `#Publication gates`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tool-domains.md#Argument normalization`, `lat.md/providers.md#Session loop`, `lat.md/scoring.md#Rankability and validity gates`, `lat.md/validity-evidence.md#Automated evidence assembly`, `lat.md/cli-and-operations.md#Command surface`, `lat.md/simulation.md#Phase clock`.

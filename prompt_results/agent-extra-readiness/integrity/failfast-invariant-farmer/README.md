# The fail-fast invariant farmer — audit report

Audit of `prompts/extra-prompts/integrity/01-failfast-invariant-farmer.md` through the narrow lens: **every mutation boundary funnels through the fail-fast invariant hub**. Re-derived from the current tree on 2026-12-29 with fixed-seed (`seed 1`) dispatcher probes.

## Verdict

**Current verdict (2026-12-31): the hub is live, fail-fast, and enforced at every audited boundary. All seven findings are Implemented and verified.**

The four original gaps and three follow-ups below are closed: the unwired canonical-envelope helpers are retired and the raw canonical JSON contract is asserted at persistence; every tool result (including read-only) runs the hub; tick-end validation is reachable on every tick via `FARMBENCH_VALIDATE=always` and the tick cadence is documented and regression-tested; attempts persist invariant evidence; schema rollout covers provider-visible alias tools; and invariant rejections carry a dedicated `INVARIANT_VIOLATION` code with the failing domain and verdicts.

**Original audit verdict (2026-12-29): Qualified pass — the hub is live and fail-fast on the primary boundaries, with four verified gaps and three smaller follow-ups.**

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` is a real gate at the tool commit (`dispatcher.ts:1660`), the Night-close tick (`facade.ts:337`, `tick.ts:122`), the persisted read (`snapshot-storage.ts:378`), manifest verification (`run-manifest.ts:119`), run creation/finalisation, effects commits and the scheduler pass (`scheduler/index.ts:1601`).
- Seed-1 probes confirm the gate is not cosmetic: invalid input is rejected with no state change; a corrupted state is rejected as `VALIDATION_ERROR / INVARIANT_VIOLATION`; a tampered snapshot is rejected with `PersistedDataError`; all 85 delegated validators run on every hub call.
- Gaps: `toCanonical` / `parseCanonicalEnvelope` are unwired opt-in helpers and are **not** the boundary contract; `runTick`'s own hub check is Night-close only by default (mitigated by the scheduler's per-tick hub call); read-only tools skip the hub when the state is unchanged; and no persisted evidence counts hub checks during a year.

## Evidence classes

- `source-verified` — symbol/file citations read directly in the current tree.
- `runtime-probed` — fixed-seed (`--seed 1`) probes executed 2026-12-29; commands and outputs in [verification.md](verification.md).
- `committed-reference` — committed seed-1 full-year artifacts (`docs/reference/scripted-year-baseline.json`, `realism/bench/bench.json`). No live 365-day dispatcher rerun was performed (≈10 s+ per simulated day).
- `lat.md` — design-intent citations.

## Report contents

- [verification.md](verification.md) — evidence classes, probe log, anchor/caller checks, limitations.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- [01-orientation.md](01-orientation.md) — can the agent see state and enabling tools before acting?
- [02-tool-commit-boundary.md](02-tool-commit-boundary.md) — do mutating tools commit through the hub and surface rejection?
- [03-night-tick-boundary.md](03-night-tick-boundary.md) — does Night settlement gate its batched mutations?
- [04-canonical-envelope.md](04-canonical-envelope.md) — `toCanonical` / `parseCanonicalEnvelope` vs the real boundary.
- [05-persisted-read-boundary.md](05-persisted-read-boundary.md) — is a reloaded snapshot checked before use?
- [06-delegated-validators.md](06-delegated-validators.md) — do domain validators run on every boundary?
- [07-fail-fast-enforcement.md](07-fail-fast-enforcement.md) — does a violation abort the commit and surface an error?
- [08-evidence-settlement.md](08-evidence-settlement.md) — does a year produce observable gating evidence?

## Method

- Every prompt-named symbol was checked for file presence, symbol presence, export status and live production callers.
- The four focus docs (`invariants`, `state-model`, `error-model`, `engine-support`) plus `README.md` and the relevant `simulation`, `tools`, `persistence`, `runner-internals` and `season-workflows` sections were read directly.
- Probes ran from an ephemeral directory so the report's `prior/` and `probes/` folders (not present) were left untouched; probe sources are reproduced in [verification.md](verification.md).


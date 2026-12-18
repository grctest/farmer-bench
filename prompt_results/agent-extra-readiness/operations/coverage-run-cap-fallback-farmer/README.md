# Coverage-run-cap-fallback farmer — agent-readiness audit (re-run)

**Lens:** the logged permille fallback is triggered by the RLE run cap and cell cap, *not* by
raster resolution, and coverage invariants hold.
**Persona:** an AI agent playing a fixed-seed 365-day season through the public tool surface,
creating large coverage work orders and checking the fallback and invariants after each commit.
**No live model provider was used.**

## Verdict

**NOT READY for the lens as stated.** The coverage machinery is real, live and invariant-checked,
but the central claim does not survive source tracing:

1. The **run-cap branch is structurally unreachable** through any live public-tool/dispatcher
   path (the cell cap caps a square grid at 316 columns and live zone progress forms at most a
   two-step mask; the live scheduler passes no geometry or polygon options). Only the cell cap
   and a non-cap mask/acres disagreement can actually emit the fallback note.
2. The **cell-cap fallback is resolution-driven**: the same 40-acre opening field falls back at
   `cellM: 1` (≈161,874 cells) and does not at `cellM: 5/10`. That is the opposite of the lens.
3. The fallback **note text conflates four causes** under one "mask cap exceeded" string, and
   the encoded "permille" bands are actually percent-scaled (`0..100`).

Coverage invariants themselves **do hold** and are checked after every advance and every
validated state commit. So this is a capability/observability failure, not a state-corruption one.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Cap constants are not in the public API barrel; note/capValue only appear after a fallback. |
| 2 | Order creation | [02-order-creation.md](02-order-creation.md) | Zoned orders initialize a bounded coverage grid; cellM is capped at creation. |
| 3 | Rasterization | [03-rasterization.md](03-rasterization.md) | Mask is recomputed from zone progress and RLE-encoded; live caller is the scheduler. |
| 4 | Run-cap boundary | [04-run-cap-boundary.md](04-run-cap-boundary.md) | Code path exists but is unreachable past ~2 live runs. |
| 5 | Cell-cap boundary | [05-cell-cap-boundary.md](05-cell-cap-boundary.md) | Reachable, logged, and resolution-dependent. |
| 6 | Fallback text | [06-fallback-text.md](06-fallback-text.md) | One note string for four causes; "permille" is percent. |
| 7 | Invariant check | [07-invariant-check.md](07-invariant-check.md) | Holds on every advance and every validated commit. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Notice + maskDetail + sealed state are real; run-cap evidence is not reachable. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including **Resolved since prior audit**.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| High | 2 | F1, F2 |
| Medium | 2 | F3, F4 |
| Low | 5 | F5–F9 |

## Evidence labels and method

- **source-verified** — read in this checkout (`lat.md` design docs + `src/`); every finding
  cites a file/symbol pair with its live-caller chain.
- **committed-artifact** — a committed test or UI file inspected as a source artifact, not run.
- **historical** — the prior report in this folder, used only as a lead.
- **runtime-probed** — none. Per the operator instruction, **no tests/test commands were run** and
  the fixed-seed dispatcher probe called for by the prompt was **skipped**; runtime behavior was
  not re-probed. All conclusions are static file/symbol evidence.

Design docs consulted (non-test `lat.md`): the root `README.md` plus `scheduler.md`,
`spatial-internals.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`, `simulation.md`,
`invariants.md`, `engine-support.md`, `architecture.md`, `public-api.md`, `validity.md` and
`design-decisions.md`, with the prompt's four focus sections read in full. Out-of-scope domain
docs (home life, succession, nutrient/market tech trees) were not needed for this narrow lens.
`plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read, per the prompt.

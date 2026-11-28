# Stage 12 — Profit, invariants and repeatability (skid loader)

Technical seams were verified in source; the economic verdict cannot be established without a fixed-seed probe.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Persistence | source-verified | `runTick`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` persist loader and structure state. |
| Economic | source-verified | Structure-resale benefit needs a fixed-seed probe; **not verifiable** from source. |
| Findings carried | source-verified | `config-obs`, `struct-spread`, `auction-fee`; `odom-drift` now fixed. |

## Complete trace

- **Exposed** — Exactly one registry entry; correct domain/phase; provider-visible schema; no shadow registration was found in `src/farmbench/tools/registry/**`.
- **Reachable** — `availableToolsForState` + active-domain/opening-state gates admit a correctly configured agent; prerequisites are state/catalog-derived, not caller-supplied.
- **Executed** — `TOOL_REGISTRY` → `invokeTool` → handler → engine mutation → scheduler/Night system was located in source; no dispatcher run was probed.
- **Effective** — Dependent reads and ledger/scoring consume the persisted seam, not a caller label.
- **Observable** — Status/observation/rejection codes disclose the seam and name the next enabling tool where the source does so.
- **Settled** — `postLedgerEntry` / NAV / `assertStateInvariants` / `scoreFarmRun` consume the same persisted state; no double-post path found in source.
- **Repeatable** — A second cycle is supported by the persisted clocks; guard paths fail non-destructively in source. Economic repeatability is not probed.

## Stage-specific symbols

Exact symbols for this stage are named in the evidence matrix above; each was read directly from current `src/farmbench/**`.

## Findings carried by this stage

- **config-obs** (Medium) — Configured state is written but not published by `get_machinery_status`. Full fix and regressions in `findings-and-fixes.md`.
- **struct-spread** (Medium) — Structure repair requires a completed construct order but not a serviceable loader. Full fix and regressions in `findings-and-fixes.md`.
- **auction-fee** (Low) — The 7,500¢ fee is charged on failed settlement, not on relisting (prompt wording divergence). Full fix and regressions in `findings-and-fixes.md`.

## Stage verdict

**Not verifiable (economic) / Partially functional (technical)**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**

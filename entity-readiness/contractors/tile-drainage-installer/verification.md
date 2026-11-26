# Verification record — `tiling` tile-drainage installer audit

## What was executed

- Read the full prompt `plan-prompt/contractors-04-tile-drainage-installer.md`.
- Read all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current map treated as `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` (plus tile-relevant `machinery-labor.md`, `scheduler.md`, `simulation.md`, `land-water.md`, `crop-operations.md`, `weather.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-domains.md`). `plans/` and `deferred/` were not used for status.
- Formed all findings source-first from current `src/`; prior audits were not consulted for status.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool`/`invokeToolCore` → handler → engine mutation → scheduler/Night caller → observation → ledger/scoring → invariants.
- Checked callers of every named helper via exhaustive `grep -rn` over `src/farmbench` (e.g. `installTile` has exactly one production caller; `settleDueContractorBookings` one; `applyTileBlowout` one; `tileDrainageForSoilWater` one; `adjustReputation(+2, contractor)` one).
- Read `input-schema-fallbacks.json` directly to confirm the provider-facing `hire_contractor` schema admits `service`, `operation`, `fieldId/field_id`, `acres`, `bookOnly/book_only`, `startDay/start_day`, `endDay/end_day`, `rateCentsPerAcre/rate`, `cancellationPct/cancellation_pct`, `boundaryId/boundary_id`, `grade`.

## What was NOT executed (prompt scope)

- No dispatcher/tool probe, no `bun test`, no full `bun run check` chain, no live model provider. Runtime is **not re-probed**; no runtime success is claimed anywhere in this audit.
- No source, test, catalog, config, or `lat.md/` file was modified. Sibling folder `entity-readiness/contractors/custom-combine-harvest` was not touched.

## Evidence labels applied

- **source-verified** — all stage findings (current `src/` reads plus deterministic arithmetic/call-graph).
- **committed-artifact** — `lat.md/*.md`, `README.md`, `CHANGELOG.md` intent/status and published reference NAVs; dated snapshots, not proof of today's runtime.
- **runtime-probed** — none.
- **historical** — none used to establish status.

## Validation command result

- `lat check` was invoked as required by the repository's `AGENTS.md` post-task checklist. The tool returned **`Check failed`** without detailed diagnostics. This audit changed no `lat.md/` file (the prompt explicitly forbids doing so), so any validation failure is pre-existing and unrelated to these deliverables, which live outside `lat.md/` under `entity-readiness/contractors/tile-drainage-installer/`. The CLI `lat` binary is not on `PATH` in this shell, so detailed per-check output could not be surfaced.

## Gate summary (aggregate)

| Gate | Result |
|---|---|
| Exposed | Pass (schema parity verified); partial due to `TDI-L1`, `TDI-H4` |
| Reachable | Pass (M/A/E, external-labour gate, cash/field guards) |
| Executed | Pass (till effect + settlement); drainage effect not executed |
| Effective | **Fail for the entity's drainage purpose (`TDI-C1`)** |
| Observable + recoverable | Partial (`TDI-M1`, `TDI-M2`, `TDI-L3`) |
| Settled + durable | Pass for cash/booking; fail for drainage asset and booked honour (`TDI-H2`) |
| Repeatable + economical | Partial (`TDI-H1`, `TDI-H3`); economic verdict not verifiable source-only |

## Verdict restated

- **Overall: Partially functional.**
- **Technical support: Partially functional.**
- **Economic viability: Not verifiable (source-only).**
- Counts: Critical 1, High 4, Medium 4, Low 3.

## Deliverables

`README.md`, `stage-1-identity-discovery.md` … `stage-12-repeatability.md`, `findings-and-fixes.md`, `verification.md` — all under `entity-readiness/contractors/tile-drainage-installer/`.

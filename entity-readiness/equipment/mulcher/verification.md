# Verification — mulcher entity audit

## Contract compliance

- Worked only inside `/workspace/farmer-bench`; deliverables written only to
  `entity-readiness/equipment/mulcher/`. No sibling folder was touched.
- Read the full prompt `plan-prompt/equipment-22-mulcher.md` before starting.
- No source, test, catalog, configuration or `lat.md/` file was modified.
  (The `lat` binary is not installed in this environment; `lat search` and
  `lat check` both returned `command not found`. Direct file reads were used,
  which the prompt permits; the post-task `lat check` could not be executed.)

## Design documents read (§1)

All non-test `lat.md/*.md` files were considered; the following were read in
full and used for intent: `machinery-labor.md`, `scheduler.md`, `crops.md`,
`crop-operations.md`, `nutrient-herd-detail.md`, `land-water.md`, `weather.md`,
`finance.md`, `events-markets.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `tools.md`, `navigation.md`, `simulation.md`, `scoring.md`,
`invariants.md`, plus the current map (`agent-readiness.md`,
`remediation-state.md`, `code-quality-improvements.md`) and root `README.md` and
`CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/`
were excluded from status claims. Prior audit folders contributed no status.

## Persona and evidence posture

- Fixed seed **42** selected and recorded; `standard` ruleset; default opening
  scenario; horizon **365 days / 1460 ticks**; four-phase clock.
- **Runtime not re-probed.** No dispatcher probe, no `bun test`, no full check
  chain, no live model provider, no CLI run. No claim of runtime success is made.
- Every material claim in the stage documents is labeled **source-verified**,
  **committed-artifact** (catalog JSON / published reference), **historical**
  (prior audit context only), or explicitly **runtime not re-probed**.

## Trace chain verified (§4)

`TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
`availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
`invokeTool` → handler → engine mutation → scheduler / Night → observation →
ledger / scoring → invariants. Additional checks: caller search for every named
helper; success and rejection paths; duplicate registration counts; schema key
coverage per tool; caller-controlled economics; units/integers; machine-id
uniqueness; phase/horizon; persistence across a tick.

## Gate coverage by stage

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Identity | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Fully functional |
| 2 Acquisition | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Fully functional |
| 3 Work compatibility | PASS | PASS | FAIL (identity) | FAIL (capacity) | PARTIAL | PASS | PARTIAL | Partially functional |
| 4 Field conditions | PASS | PASS | PASS | PARTIAL | PASS | PASS | PASS | Partially functional |
| 5 Calibration | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Fully functional |
| 6 Operation/refuel | PASS | PARTIAL | PASS | FAIL (dry guard) | PASS | PASS | PARTIAL | Partially functional |
| 7 Wear/service | PASS | PASS | PASS | PARTIAL | PASS | PASS | PASS | Partially functional |
| 8 Repair/parts | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Fully functional |
| 9 Lay-up/cold | PASS | PASS | PASS | FAIL (hitch gate) | PASS | PASS | PARTIAL | Partially functional |
| 10 Crop interaction | PASS | PASS | PASS | PARTIAL | PARTIAL | PASS | PASS | Partially functional |
| 11 Resale/NAV | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Fully functional |
| 12 Failure modes | PASS | PARTIAL | PARTIAL | PARTIAL | PASS | PASS | NOT VERIFIABLE | Partially functional |
| 13 Profit/repeat | PASS | PARTIAL | PARTIAL | PARTIAL | PARTIAL | PASS | NOT VERIFIABLE | Partially functional (technical); economic not verifiable |

## Unwired / notice-only checks

A helper, constant, state field or notice without a live caller was not treated as
an implemented loop. Examples examined: `machineServiceOverdue` (no callers,
MUL-011), `switchHours` (computed but never charged, MUL-007), `laidUp` (no
capacity/binding reader, MUL-006), `leaseMachineCostCents` (live only as a
readout), `auctionRealisedGrossCents` (live, but fees are applied by a separate
settlement helper, MUL-012).

## Scope guardrails

Kept to the mulcher and its direct dependencies (tractor, operator, work order,
fuel, cover crop, field, ledger/scoring). Forage mowers, tillage implements,
planters, livestock, bees, orchard, greenhouse, processing and employee
management were not audited except where a shared helper gates mulching (e.g.
`machineCapabilityVerdict`, `capacityResourcesForState`). No mechanic was
treated as implemented merely because a notice or advisory helper exists.

## Consistency of reported results

- Overall: **Partially functional**.
- Technical support: **Partially supported**.
- Economic viability: **Not verifiable** (source-only; no authorized probe).
- Findings: Critical 0, High 6, Medium 4, Low 3 (13 total), matching
  `findings-and-fixes.md` and the README index.

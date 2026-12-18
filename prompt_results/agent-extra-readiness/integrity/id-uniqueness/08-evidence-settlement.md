# Stage 8 — Evidence and settlement

## Is there committed pivot evidence?

No fixed-seed sell/re-buy pivot probe exists. What the repository has is adjacent:

- `src/farmbench/runner/scripted.ts#runScriptedFarmYears` drives the public tools for the committed `docs/reference/scripted-year-baseline.json`, but it dry-and-delivers grain; it does not sell and re-buy livestock or machines.
- `tests/unit/entity-readiness/equipment-irrigation-pivot.test.ts` (IP-10, line 557) asserts by *source string* that financed re-buy uses `equipment_purchase_seq` and `equipment-loan-${machineId}-${sequence}` and that a collision returns `DUPLICATE_FINANCING` rather than a harness fault.
- `tests/unit/tools/machinery-labour-configuration.test.ts` line 275 asserts a starting-fleet re-buy is refused as `DUPLICATE_EQUIPMENT` before cash moves; lines 290–335 sell and re-buy a combine/planter and expect a fresh issued id.
- No test snapshots id sets per validated tick, and no test asserts that a retired id never reappears.

These are committed-artifact evidence that the machinery family was thought about; they are not a pivot probe.

## What settlement records

`persistence` commits each phase's `FarmState`, its `state_hash`, the transcript slice and grid rows (`lat.md/persistence.md#Run store`). Manifests seal attempt content (`season/manifests.ts#attemptContentHash`) and archives root the artifact tree (`persistence/archive.ts#buildRunArchive`). Nothing records:

- an id retirement log or per-family high-water beyond the five persisted marks;
- an id-set snapshot history an operator could diff across a pivot;
- a settlement field naming a recycled id.

So even a full 365-day run that re-minted an id would leave no direct artifact of the reuse unless the reuse caused a later invariant failure or an obviously wrong readout. The `replay` diff (`runner/replay-cursor.ts#diffFrames`) compares added/removed posting, event and notice ids between frames, which would show a notice id disappearing and reappearing, but nothing asserts that.

## What happens at settlement if a recycled id bites

- If the duplicate coexists in one state, the tool call is rejected (`VALIDATION_ERROR`/`INVARIANT_VIOLATION`) or, from a Night system, the attempt fails as `harness_error` (stage 7).
- If the old referent settled first, settlement succeeds and the run continues with an aliased id: an old notice, ledger memo, term-loan id or funds key now names a different entity. No settlement record flags it.

## Reproducing this statically vs dynamically

Per the runner brief, this audit is static. The equivalent of the prompt's `--seed 1` dispatcher probe is the chain of file/symbol facts in stages 3–4, e.g.: `markets.ts#place_limit_order` mints from `scheduled.length`, `market-system.ts#settleLimitOrdersNight` removes rows, and `invariants.ts#assertUniqueIds` rejects a collision. A future probe would only need to place three limit orders, let two settle, and place a fourth; or sell and re-buy the highest field after harvesting once, and compare `harvestSummaries[].fieldId`.

## Evidence verdict

The uniqueness claims that are true are backed by code and by the high-water invariants. The claims that are false or unproven share one cause: no family keeps a retirement record, so neither the invariant nor the settled evidence can tell a new entity from a recycled id.

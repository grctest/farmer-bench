# Findings and fixes

Audit date: 2026-12-29. Re-derived from the current `src/` and `lat.md/` tree with fixed-seed (`seed: "1"`) dispatcher probes under `probes/`.

Severity: **High** = blocks an agent's documented workflow or corrupts a protected outcome; **Medium** = misleading or dead protection; **Low** = drift/doc/test gap.

## F1 — Medium — Handler-level `dry_run` branches break preview fidelity

**Evidence:** `runtime-probed` (`probes/probe-dry-run.seed1.out`), `source-verified`.

**Finding:** `withDryRun` (`src/farmbench/tools/dry-run.ts:60-70`) passes the original args — still containing `dry_run: true` — into the handler on the cloned state. `lay_up_machine` and `unlay_machine` (`src/farmbench/tools/registry/machinery-logistics.ts:1638-1649`, `1808-1818`) check `input['dry_run'] === true` and return `PREVIEW_ONLY` with the *unchanged* state. `invokeDryRun` (`dry-run.ts:27-57`) therefore computes `stateChanged: false`, `previewChanges: []`, while the real call posts 8,500¢ and sets `laidUp`.

Probe: `handlerCompetingDryRun.layUpMachine` →
`dry: {code: "PREVIEW_ONLY", data: {stateChanged: false, previewChanges: []}}`,
`real: {code: "OK", cashBefore: 10000000, cashAfter: 9991500}`.

`PREVIEW_ONLY` also maps to `rejected` (`src/farmbench/tools/registry-types.ts:434-452`), so the preview envelope has `ok: false`.

**Fix:** In `invokeDryRun`, strip the flag before invoking the handler:
`const { dry_run: _ignored, ...handlerArgs } = asRecord(previewArgs);`
then `tool.invoke(previewState, handlerArgs, context)`. Remove the manual dry-run branches from the two machinery handlers (or gate them behind a non-wrapped caller path). Add `PREVIEW_ONLY` to the informational tool codes or delete it.

**Live caller chain:** `TOOL_REGISTRY` (`registry.ts:887-888`) → `withDryRun` → `invokeDryRun` → `lay_up_machine` handler (`machinery-logistics.ts:1638`).

## F2 — Medium — `advance_one_day` dry-run preview claims no state change

**Evidence:** `runtime-probed` (`probes/probe-dry-run.seed1.out`), `source-verified`.

**Finding:** `advance_one_day` is in the `labor` domain (`src/farmbench/tools/registry/labor.ts:867-875`), so it is admitted by `toolAcceptsDryRun`. `invokeToolCore` special-cases it at `src/farmbench/runner/dispatcher.ts:1423-1437` and returns `{dryRun: true, code: "OK", stateChanged: false, previewChanges: [], previewDigest: <current hash>}`. The real call advances day 1 morning → day 2 morning (tick 0 → 4).

Probe: `handlerCompetingDryRun.advanceOneDay` → preview `stateChanged: false`, real `clockAfter: {day:2, phase:"morning", ticks:4}`.

**Fix:** Either reject `dry_run` for `advance_one_day` with `VALIDATION_ERROR` at `/dry_run` (matching the documented `rest_until_fit` pattern), or compute a genuine preview by cloning and applying `advanceSessionPhase` to the clone. Do not return a synthetic `stateChanged:false` envelope.

**Live caller chain:** `invokeToolCore` (`dispatcher.ts:1423`) ← `invokeTool` (`dispatcher.ts:961`) ← provider loop (`providers/session.ts`).

## F3 — Medium — `deliver_to_coop` declares `acceptsDryRun: true`, but dispatch rejects it

**Evidence:** `runtime-probed` (`probes/probe-dry-run.seed1.out`), `source-verified`.

**Finding:** `deliver_to_coop` (`src/farmbench/tools/registry/community.ts:516-522`) declares `acceptsDryRun: true` with a comment that the isolated preview is safe. `TOOL_REGISTRY` overwrites the flag with the domain-only value at `src/farmbench/tools/registry.ts:893` (`DRY_RUN_DOMAINS.has(wrapped.domain)` → false for `community`), and `invokeToolCore` checks the domain-only `toolAcceptsDryRun` at `dispatcher.ts:1248`. `validateToolArgs` does honour `tool.acceptsDryRun` (`tool-validation.ts:259-261`), so validation and dispatch disagree.

Probe: `deliver_to_coop` + `dry_run: true` → `VALIDATION_ERROR` at `/dry_run`; `findTool('deliver_to_coop')?.acceptsDryRun === false`.

**Fix:** Honour the per-tool flag everywhere:
`const acceptsDryRun = DRY_RUN_DOMAINS.has(tool.domain) || tool.acceptsDryRun === true;`
in `registry.ts:252` (`toolAcceptsDryRun`), `registry.ts:893` and the wrapping filter (`registry.ts:887`). Alternatively delete the dead field and comment.

**Live caller chain:** `TOOL_REGISTRY` (`registry.ts:887-893`) → `findTool('deliver_to_coop')` → `toolAcceptsDryRun` (`registry.ts:252`) → `invokeToolCore` (`dispatcher.ts:1248`).

## F4 — Low — Phase locks are absent from `buildObservation`

**Evidence:** `runtime-probed` (`probes/probe-observation.seed1.out`), `source-verified`.

**Finding:** `buildObservation` (`src/farmbench/engine/observe.ts:5509`) has no lock input; locks appear only because `invokeToolCore` decorates `get_observation` via `withObservationRounds` (`dispatcher.ts:1685-1691`, `tool-codes.ts:113-133`). Direct callers of `buildObservation` (`src/farmbench/runner/play.ts:176`, `src/farmbench/runner/delegation.ts:123`, `src/farmbench/validity/performance.ts:188`) cannot see locks.

Probe: `buildObservation.hasPhaseLocks === false`; `getObservationOpening.hasPhaseLocks === true`.

**Fix:** Add `phaseLocks?: readonly PhaseLockView[]` to `ObservationOptions` (`observe.ts`) and project it in `Observation`; pass `sessionOperatorTelemetry(session).phaseLocks` from `invokeToolCore` when rebuilding observations.

## F5 — Low — `lockedUntilPhase` is a literal, not the phase name

**Evidence:** `runtime-probed` (`probes/probe-locks.seed1.out`), `source-verified`.

**Finding:** both lock payloads set `lockedUntilPhase: 'next phase'` (`src/farmbench/runner/dispatcher.ts:1199`, `1377`) although `phaseLockRecovery` (`dispatcher.ts:147-160`) computes `clearingPhase`. Probe: `lockedUntilPhase: "next phase"`, `clearingPhase: "afternoon"`, `expectedRecoveryTick: 1`.

**Fix:** Set `lockedUntilPhase: recovery.clearingPhase` (and keep `clearingPhase`/`expectedRecoveryTick`), or document that `lockedUntilPhase` is a label and `clearingPhase` is authoritative.

## F6 — Low — Duplicate `DRY_RUN_DOMAINS` allowlists

**Evidence:** `source-verified`; probe parity currently clean (`mismatches: []`).

**Finding:** `DRY_RUN_DOMAINS` is declared twice: `src/farmbench/tools/registry.ts:236-248` and `src/farmbench/tools/input-schema-fallbacks.ts:391-403`. Schema injection (`schema-extras.ts:32`) reads the fallback copy; dispatch/schema generation reads the registry copy.

**Fix:** Export one constant from `input-schema-fallbacks.ts` and import it in `registry.ts`.

## F7 — Low — Docs reference `rest_until_fit`, which does not exist

**Evidence:** `runtime-probed` (`restUntilFitPresent: false`), `docs-verified`.

**Finding:** `lat.md/tool-domains.md:25` and `lat.md/tool-catalog.md:97` describe `rest_until_fit` as the tool that refuses `dry_run` explicitly; `findTool('rest_until_fit') === undefined` in the current registry.

**Fix:** Remove the stale references or restore the tool.

## F8 — Low — No test or year artifact covers lock metadata / dry-run evidence

**Evidence:** `source-verified`, `test-verified`, `reference-artifact`.

**Finding:** `tests/unit/runner/dispatcher.test.ts:899-916` covers only the unknown-tool lock and never asserts `lockedUntilPhase`/`clearingPhase`. The committed `docs/reference/scripted-year-baseline.json` contains no lock/deadline/dry-run counters and uses legacy `ruleset: "standard"`; `src/farmbench/runner/scripted.ts` contains no dry-run or lock references.

**Fix:** Add a known-tool 3-strike lock test asserting `LIMIT_REACHED` + `lockedUntilPhase` + `clearingPhase`. Add lock/deadline/dry-run counters or a dedicated seed-1 operations scenario to the reference-year artifact.

## F9 — Medium — `set_tax_election` emits unregistered `NO_BASIS`, turning a dry-run into `HARNESS_ERROR`

**Evidence:** `test-verified` (`tests/unit/runner/dispatcher-tool-matrix.test.ts`, `dry_run previews leave farm state untouched`), `source-verified`.

**Finding:** the dry-run sweep over all 352 dry-runnable tools fails at `set_tax_election`: the handler returns the engine code `NO_BASIS` (`src/farmbench/engine/tax.ts:294,334`), which is not registered in `TOOL_RESULT_CODES`, so `requireToolResultCode` classifies it as a harness fault. The envelope is `{ok:false, data:{harness:true, message:"tool set_tax_election returned unregistered result code NO_BASIS", tool:"set_tax_election"}}` — the agent sees a harness fault instead of a validation/domain refusal.

**Fix:** register `NO_BASIS` in `TOOL_RESULT_CODES` / `DOMAIN_REJECTION_CODES` (`src/farmbench/tools/tool-codes.ts`) or map the engine code to an existing registered code at the tool boundary (`src/farmbench/tools/registry/finance-tax.ts:108`).

**Live caller chain:** `TOOL_REGISTRY` → `invokeTool` → `invokeToolCore` → `withDryRun` → `invokeDryRun` → `set_tax_election` handler → `engine/tax.ts:334`.

## Non-findings (verified working)

- 3-strike lock reachability, retry metadata, phase clearing and observation visibility (`probes/probe-locks.seed1.out`, `probes/probe-observation.seed1.out`).
- Dry-run isolation: live state hash is unchanged for every preview probed, and `invokeDryRun` returns the original state reference (`probes/probe-dry-run.seed1.out`, `probes/probe-settlement.seed1.out`).
- Dry-run admission parity between schema advertisement and domain gate for all 526 tools (`mismatches: []`).
- Seed-1 determinism of the lock/deadline/dry-run sequence (`probes/probe-settlement.seed1.out`).

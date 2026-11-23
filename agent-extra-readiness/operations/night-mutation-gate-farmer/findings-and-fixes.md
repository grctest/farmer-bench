# Findings and fixes — Night mutation gate

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). No Critical findings were confirmed: the suspected alias and batch bypass seams are absent, and the gate itself is correctly applied when reached.

---

## F1 — High: documented Night dry-run survival is false at the dispatcher

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022` — the Night gate exempts `tool.readOnly === true`, `name.startsWith('get_')`, `end_phase` and `end_day`, but **not** `args.dry_run === true`. The earlier dry-run validation at `invokeToolCore:967-984` only checks `toolAcceptsDryRun`; the no-write guard at `:1369` is downstream of the gate and therefore unreachable at Night. Contradicts `lat.md/simulation.md#Phase clock:11` ("`dry_run` previews … remain callable").

**Live-caller chain:** `invokeTool → invokeToolInternal:851 → invokeToolCore:881`; dry-run behavior is supplied by `src/farmbench/tools/registry.ts:364` wrapping `TOOL_REGISTRY` with `withDryRunEntries` → `src/farmbench/tools/dry-run.ts#withDryRun:60-68` → `#invokeDryRun:27-57` at `tool.invoke` (`dispatcher.ts:1308`). `invokeDryRun` is a live helper (also re-exported at `src/farmbench/public/ops-tools.ts:5`), so the seam is reachable through the dispatcher in normal phases but never at Night.

**`--seed 1` probe:** forced Night (`night:d1:t3`) `invokeTool('plant_field', {fieldId:'F-001', cropId:'corn', dry_run:true})` and `invokeTool('record_spill', {…, dry_run:true})` → both `ok:false, code:'PHASE_NOT_ALLOWED'`. Direct `invokeDryRun(plant_field, nightState, …)` on the same state → `dryRun:true`, `stateChanged:false`, `previewChanges:[]`, live hash unchanged. Normal evening phase with valid `seedUnits:100` → `code:'OK'`, `data.dryRun:true`, `previewChanges:['finance','ledger','workOrders']`, live hash unchanged until a live follow-up call.

**Impact:** an agent that safely previews a mutation during a forced/resumed Night receives a mutation-block error instead of a preview. The guarantee in `lat.md/tool-domains.md#Dry run` holds only when the gate is absent, so the documented "safe preview at Night" path does not exist on the public surface.

**Fix:** (1) add `asRecord(args)['dry_run'] !== true` to the exemption at `src/farmbench/runner/dispatcher.ts:1002-1009`, keeping `toolAcceptsDryRun:967` as the authority; (2) tag such envelopes `dryRun:true` in the transcript; (3) add a `--seed 1` regression test asserting Night + `dry_run:true` returns `ok:true` with unchanged state while a non-dry call still returns `PHASE_NOT_ALLOWED`.

---

## F2 — High: the gate is never exercised by the canonical 365-day agent loop

**File/symbol:** `src/farmbench/runner/phase-advance.ts#advanceInteractivePhase:209-251` — when `phase === 'evening'`, lines 228-233 call `advanceSessionPhase` a second time so one `end_phase` runs the Night tick and lands directly on morning. The gate at `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022` is therefore only reachable via forced/resumed sessions, never through normal tool flow.

**Live-caller chain:** `invokeTool('end_phase') → invokeToolInternal:851 → invokeToolCore:1421 → advanceInteractivePhase → advanceSessionPhase (evening→night, runs endPhase) → advanceSessionPhase (night→morning)`. The no-op CLI driver uses the same path (`src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`), so published 365-day evidence contains no Night-phase decision point.

**`--seed 1` probe:** 9-call trace `evening:t2 → morning:d2:t4` in one `end_phase` (ticks +2), `everAtNight:false`. Full dispatcher year: 1460 ticks in 1459 calls, 0 blocked; phases observed before an advance: morning 365, afternoon 365, evening 365, reflection 364, **night 0**. `bun run farmbench run --seed 1` → 1460 steps, `navCents:19359296`, `finalHash:8a648f99…`. Night settlement itself is real (postings 3→4 on the first night, 10 and cash −55,764 cents by the second), so the gate protects a working tick that no agent action ever contests.

**Impact:** "Night blocks mutations while reads/dry runs/phase advance survive" is unobservable in the season the benchmark actually runs; the gate's effect on published evidence is cosmetic. This is the central lens of the audit and it fails at the orchestration layer, not at the check itself.

**Fix:** (1) stop the cascade at Night in `advanceInteractivePhase` so evening→Night is one advance and Night→morning is a distinct, explicitly callable advance (stage 4), then assert ≥1 `PHASE_NOT_ALLOWED` per simulated day; (2) or amend `lat.md/simulation.md#Phase clock` and `lat.md/providers.md#Session loop` to state that Night is settlement-only and the gate is a defensive invariant for resumed/forced sessions; (3) emit a per-run `nightGate` evidence record (attempts, refusals, previews, advances) into result provenance so the claim is testable.

---

## F3 — Medium: the Night tool menu advertises 36 mutations, including a dead Night-only tool

**File/symbol:** `src/farmbench/tools/registry.ts#availableToolsForState:474-493` and `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase:118-126` classify 178 tools as available at Night (36 with `readOnly === false`), while `src/farmbench/runner/dispatcher.ts#invokeToolCore:1001-1022` refuses all of them at Night. `src/farmbench/providers/prompt.ts#providerToolsForSession:541-560` builds the provider tool list from `availableTools`, so the mismatch reaches the agent's schema surface.

**Live-caller chain:** `providerToolsForSession:545 → availableTools (dispatcher.ts:1453-1469) → availableToolsForState → toolsForPhase('night')` advertises the tools; the same call later re-enters `invokeToolCore` and is rejected — one call path, two contradictory answers. The Night-declared mutation `advance_aquaculture_night` is defined at `src/farmbench/tools/registry/crop-animal-expansion.ts:575` (`phase:'N'`) and wraps `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight:272`, which is already invoked by the engine tick at `src/farmbench/engine/systems.ts:106`.

**`--seed 1` probe:** registry scan → `nightAvailableCount:178`, 36 night mutators; `advance_aquaculture_night` advertised at Night `true`, `invokeTool` at `night:d1:t3` → `PHASE_NOT_ALLOWED`; at morning `d1:t0` it is not advertised and also returns `PHASE_NOT_ALLOWED`. It is therefore unreachable through the public dispatcher in every phase, while its effect is already applied automatically — a published function with no live caller.

**Impact:** a provider/agent at Night is offered tools it cannot use, produces doomed calls (and rolled-back mixed batches, F5), and one Night-only tool is permanently dead code.

**Fix:** (1) make `availableToolsForState(state,'night')` mirror the gate predicate (readOnly/`get_`/`end_phase`/`end_day` only) so the menu and dispatcher agree; add a parity test; (2) delete the `advance_aquaculture_night` tool entry at `crop-animal-expansion.ts:575` and document `advanceAquacultureNight` as engine-tick-only, or add an explicit `nightSafe` capability the gate honours for it; (3) regenerate `src/farmbench/api-manifest.json` if the tool is removed.

---

## F4 — Low: gate authority rests on an unasserted `get_` naming convention

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1005-1006` and `src/farmbench/tools/registry-types.ts#isReadOnlyTool:103-105` / `src/farmbench/tools/registry.ts#toolViewFor:529` all treat `name.startsWith('get_')` as equivalent to read-only. No registry assertion enforces that a `get_*` tool is actually side-effect free.

**Live-caller chain:** the predicate governs dispatch classification, provider-visible `readOnly` views, and `availableTools`; any new `get_` mutation tool would be classified read-only at all three points and would bypass the Night gate automatically.

**`--seed 1` probe:** registry scan found 141 `get_*` tools and **0** mutators (`getMutators:[]`); only `project_cash_flow` is `readOnly:true` without the prefix, and it was correctly exempted (`OK`) in the 142-tool Night sweep with 0 state mutations. So no present bypass exists — the finding is latent fragility.

**Impact:** a future tool added with a `get_` name and a real mutation would silently defeat the gate with no test failure.

**Fix:** import `isReadOnlyTool` from `registry-types.ts` at the dispatcher gate and add a module-load assertion in `src/farmbench/tools/registry.ts` (beside the duplicate-name check at `:411-420`) that no `get_*` tool is a mutator and no mutator is declared `readOnly`.

---

## F5 — Low: mixed Night batches report partial success without a rollback flag

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeBatch:1518-1547` returns per-call envelopes and restores `snapshotSessionMutable` on the first failure (`:1527-1540`), but never marks the *batch* as rolled back. `lat.md/tools.md#Dispatcher sessions` promises transactional batches.

**Live-caller chain:** `invokeBatch → invokeToolInternal:851 → invokeToolCore:851/1001` (gate) → `restoreSessionMutable` on failure; the caller receives `[{ok:true}, {ok:false, code:'PHASE_NOT_ALLOWED'}]` with no top-level status.

**`--seed 1` probe:** `invokeBatch([get_fields, plant_field])` at Night → `[OK, PHASE_NOT_ALLOWED]`, `stateUnchangedAfterMixed:true`; `invokeBatch([get_inventory, plant_field(dry_run:true)])` → `[OK, PHASE_NOT_ALLOWED]`, state unchanged; all-read batch → both `OK`. The gate held, but the first read's `ok:true` is misleading after rollback.

**Impact:** an agent that checks only the first result can believe a rolled-back batch committed, misreading the gate's effect.

**Fix:** add `rolledBack:true` / `batchStatus:'rolled_back'` to each envelope returned when any call fails, and record it in the transcript; assert both the code and the unchanged state hash in a `--seed 1` regression test.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Night gate blocks `dry_run` mutations; documented preview survival is unreachable at the dispatcher |
| F2 | High | 365-day dispatch never observes Night; gate is a defensive invariant, not a live season control |
| F3 | Medium | 178 Night-advertised tools include 36 mutators and a dead Night-only `advance_aquaculture_night` |
| F4 | Low | Gate relies on unasserted `get_` naming convention; 0 violations today |
| F5 | Low | Rolled-back Night batches report `ok:true` for earlier reads with no rollback flag |

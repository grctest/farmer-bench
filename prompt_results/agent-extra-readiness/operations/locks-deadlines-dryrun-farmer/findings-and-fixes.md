# Findings and fixes — phase locks, deadlines, and dry-run previews

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); scripts are in [`probes/`](probes/). No live model provider was invoked and no source file was modified.

---

## F1 — Critical: `rest_until_fit` accepts `dry_run` but advances the live season

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1263-1294` — the `if (name === 'rest_until_fit')` short-circuit runs *before* `tool.invoke` at `:1308`. It calls `advanceSleepDays(session, session.run, request)` at `:1270`, mutates `session.run`, clears failure/lock/idempotency state at `:1275-1281`, and returns an ordinary `OK` envelope at `:1282-1293` with no `DryRunPreview` fields. There is no `dry_run` guard on this branch (contrast the `advance_one_day` preview at `:1173-1185`). The tool is in the `labor` domain, so `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS:191-202` makes `toolAcceptsDryRun('rest_until_fit') === true` (`:205-208`), and `withDryRun` wrapping is bypassed entirely.

**Live-caller chain:** `invokeTool:803 → invokeToolInternal:828 → invokeToolCore:881` → `rest_until_fit` branch `:1263` → `advanceSleepDays` (`src/farmbench/runner/phase-advance.ts:308`) → `advanceSessionPhase` → `endPhase`. The dry-run validation at `invokeToolCore:967-984` *allows* the call because the domain is allow-listed; `withDryRun` (`src/farmbench/tools/dry-run.ts:60-68`) is never reached. The tool's availability predicate is `isOwnerUnavailable(state.extendedSystems?.ownerInjury, …)` (`src/farmbench/tools/registry/labor.ts:449-453`).

**`--seed 1` probe:** `probe-dryrun-mutation.ts` injects a valid owner-injury seam into a `createRun({seed:'1'})` session (probe-only; no file edit) so `availableWithInjury: true`, then calls `invokeTool('rest_until_fit', {dry_run:true})` vs `{dry_run:false}`. Both returned `code:'OK'`, `isPreview:false`, clock `day 1 / morning / tick 0 → day 4 / morning / tick 12`, and `liveHashChanged:true`. `acceptsDryRun:true`, `toolDomain:'labor'`.

**Impact:** a documented core guarantee — "previews never touch farm state" (`lat.md/tool-domains.md#Dry run:17`) — is false on a reachable public tool. An agent that previews recovery from an injury silently skips three days, clears its strikes, and loses the ability to retry. A seed-1 no-op year never triggers it because no natural owner injury occurs, so published artifacts cannot catch it.

**Fix:** (1) add `asRecord(args)['dry_run'] !== true` to the condition at `dispatcher.ts:1263` and return a `DryRunPreview` built from a cloned state (mirror `:1173-1185`) without calling `advanceSleepDays`; (2) alternatively move the sleep into a real registry handler and delete the dispatcher special case so `withDryRun` applies uniformly; (3) add a `--seed 1` regression test with an owner-injury fixture asserting unchanged clock/hash for the preview and the expected jump for the live call.

---

## F2 — High: `toolAcceptsDryRun` over-reports 18 tools; 6 closed hand-written schemas reject the preview

**File/symbol:** `src/farmbench/tools/registry.ts#toolAcceptsDryRun:205-208` answers true for any tool whose **domain** is in `DRY_RUN_DOMAINS` (`:191-202`), but dispatch validation uses `tool.inputSchema` (`validateToolArgs`, `dispatcher.ts:1161`). `fallbackInputSchema:234-247` and `validationSchemaFor:214-231` inject `dry_run`, but hand-written schemas are copied unchanged at `registry.ts:382-390`. Missing the flag: `pause_work_order`, `cancel_work_order`, `reorder_work_order` (scheduler), `settle_crop_share` (leases), `refuel_generator`, `lay_up_machine` (machinery) — all `additionalProperties:false`; 12 more accepted tools also lack the key.

**Live-caller chain:** `dispatcher.ts:967` (`toolAcceptsDryRun` allows `dry_run`) → `:1161` (`validateToolArgs(tool, args)`) → `src/farmbench/runner/tool-validation.ts#validateToolArgs` → closed `inputSchema` → `VALIDATION_ERROR` before `tool.invoke`. The provider schema is projected from the same `inputSchema` at `registry.ts:591-598`, so `providerToolsForSession` cannot emit the flag either.

**`--seed 1` probe:** `probe-dryrun.ts` → `schemaAudit: {totalTools:427, acceptsDryRun:281, missingDryRunInSchema:18, missingHandWrittenClosed:[…6 names…]}`. Direct probe: `invokeTool(session,'pause_work_order',{id:'WO-1',dry_run:true})` → `{acceptsDryRun:true, ok:false, code:'VALIDATION_ERROR', issues:[{path:'', message:'must NOT have additional properties'}]}`. `get_observation` with `dry_run` correctly returns `/dry_run` `VALIDATION_ERROR`, so the gate works where schemas agree.

**Impact:** `lat.md/tool-domains.md#Dry run:17` explicitly claims "Hand-written closed schemas in those domains declare the flag too, so dispatch validation agrees with the provider-facing schema" — false. Six work-order/lease/machinery previews are advertised but impossible; an agent repeatedly burns validation rounds trying them (and can accumulate strikes).

**Fix:** (1) merge `{dry_run:{type:'boolean'}}` into every accepted tool's `inputSchema` at `registry.ts:377-390`, or add the property to the six declarations; (2) assert at module load that `toolAcceptsDryRun(name) === (inputSchema?.properties?.dry_run !== undefined)` for all tools; (3) regenerate `src/farmbench/api-manifest.json` and update `lat.md/tool-domains.md#Dry run`.

---

## F3 — Medium: three-strike locks are invisible to observations and locked tools stay advertised

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:895` returns the `Observation` object at `:1965-2105` with `deadlines` (`:2098`) but no lock field; the lock lives only on the session (`dispatcher.ts:269-270`). `src/farmbench/runner/dispatcher.ts#availableToolsForSession:481-497` filters reflection tools but never checks `lockedCalls`/`failureCounts`, so `availableTools:1453-1469` keeps advertising a locked name.

**Live-caller chain:** `get_observation` handler (`tools/registry/observe.ts:256-278`) → `buildObservation` (no session context); `envelope` (`dispatcher.ts:618`) → `availableTools` → `availableToolsForSession` (no lock filter). The only lock visibility is the post-hoc rejection envelope at `dispatcher.ts:1132-1143`.

**`--seed 1` probe:** `probe-orientation.final.out`: `lockFieldsInObservation: []` across 37 keys; `probe-locks.final.out`: after `scout_field:{"fieldId":"F-001"}` was in `lockedCalls`, `lockedRealToolAdvertised.advertised: true`; `probe-year.final.out`: `summary.withLockField: 0` across 10 observations.

**Impact:** an agent cannot see a lock before spending a call, and the tool menu keeps offering the locked tool — the opposite of the protection described in `lat.md/tools.md#Observations:25`.

**Fix:** pass session lock state through `dispatcher-transcript.ts#observationWithSessionContext:41-69` as an `Observation.locks` view (`tool`, `lockedUntilPhase`, `remainingAttempts`); filter locked keys in `availableToolsForSession` or annotate them in the provider schema; test that a lock is visible in the next observation and gone after `end_phase`.

---

## F4 — Medium: `lockedCalls` is a write-only set; enforcement rests on `failureCounts`

**File/symbol:** `src/farmbench/runner/dispatcher.ts#invokeToolCore` writes `session.lockedCalls.add(failureKey)` at `:941`, `:1131`, `:1441` and clears the set at `:692,1243,1280,1401,1427`; `src/farmbench/runner/session-snapshot.ts:26,86,123` snapshots it. A repo-wide search finds **no read** (`lockedCalls.has/get/delete`) anywhere in `src/` or `scripts/`. The actual guard is `session.failureCounts.get(failureKey) >= 2` at `dispatcher.ts:939` and `:1129`.

**Live-caller chain:** `invokeTool → invokeToolInternal:828 → invokeToolCore:881 → :1129` (reads `failureCounts`, not `lockedCalls`) → `rejectedToolEnvelope → envelope`; the parallel `lockedCalls` write at `:1131` has no consumer.

**`--seed 1` probe:** `probe-locks.final.out` — after the 3rd failure the lock key was in `lockedCalls` (size 1) and `failureCounts` was 2; the probe then cleared only `failureCounts` and called again. Result: `code:'UNKNOWN_TOOL'` (not `LIMIT_REACHED`) while `lockedCallsSizeAfterCall: 1`. A separate `end_phase` cleared both sets and the call again returned `UNKNOWN_TOOL`.

**Impact:** two mechanisms claim to represent one lock; only one is authoritative. Any future code that clears or reconstructs `failureCounts` (e.g. batch rollback via `session-snapshot.ts`) silently drops the lock even though `lockedCalls` still says it is active. `lat.md/testing-readiness.md#Guard coverage:11` describes "3-strike phase locks" as a single guard.

**Fix:** make the rejection check `session.lockedCalls.has(failureKey) || currentFailureCount >= 2`, and let the phase-clear sites reset both; or delete `lockedCalls` from `ToolSession` and `session-snapshot.ts` and document the counter-only design. Add a regression test for the manual-clear scenario.

---

## F5 — Medium: `lockedUntilPhase` is a literal string, not a resolvable phase

**File/symbol:** `src/farmbench/runner/dispatcher.ts:948` and `:1138` both hard-code `lockedUntilPhase: 'next phase'`; the field is untyped in the rejection `data` bag. The real phase vocabulary is `src/farmbench/engine/clock.ts#PHASES:4` (`morning|afternoon|evening|night`) with `advancePhase` at `:100`.

**Live-caller chain:** same two lock branches as F2/F4 → `rejectedToolEnvelope → envelope → invokeToolInternal` → agent envelope; `lockedUntilPhase` is never parsed or converted by any caller (grep: only the two write sites).

**`--seed 1` probe:** `probe-locks.final.out` → `lockMetadata: {code:'LIMIT_REACHED', lockedUntilPhase:'next phase', isRealPhase:false}`; `phaseValues: ['morning','afternoon','evening','night']`.

**Impact:** `lat.md/tools.md#Observations:25` says the field tells the agent "when to retry". A text-only agent can read "next phase" but cannot reconcile it with the `phase` field it sees in observations, and a native tool caller cannot schedule a retry at a concrete phase coordinate.

**Fix:** compute the value, e.g. `lockedUntilPhase: advancePhase(session.run.state.clock).phase`, in both branches, type it as `Phase`, and add the field to the public envelope type; update `lat.md/tools.md#Observations` to name the concrete phase.

---

## F6 — Low: the error-model doc omits lock result codes and metadata

**File/symbol:** `lat.md/error-model.md#Tool result codes:13-19` documents canonical codes, aliases, `toolStatusForCode`, and `classifyToolError`, but never mentions `LIMIT_REACHED`, `UNKNOWN_TOOL`, or `lockedUntilPhase`. A grep of non-test `lat.md/*.md` finds the lock contract only in `lat.md/tools.md#Observations:25` and `lat.md/testing-readiness.md#Guard coverage:11`.

**Live-caller chain:** `src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES:65-80` defines `LIMIT_REACHED`/`UNKNOWN_TOOL`; `registry-types.ts#toolStatusForCode:305-323` maps them to `rejected`; `dispatcher.ts:939-964,1129-1144` emits them. All live; only the doc is silent.

**`--seed 1` probe:** `probe-locks.final.out` shows both codes with `ok:false` and the `lockedUntilPhase` payload; Static confirmation that `LIMIT_REACHED` is a boundary code (`tool-codes.ts:69`) and maps to `rejected` via `toolStatusForCode` (`registry-types.ts:315-321`).

**Impact:** the doc the audit prompt singles out for "codes a locked or blocked tool returns, including lock metadata" gives the agent/operator no discovery path for the lock vocabulary; the guarantee looks only like a prose claim in tools.md.

**Fix:** add a short subsection to `lat.md/error-model.md#Tool result codes` listing the boundary codes with links to `[[src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES]]`, `[[src/farmbench/tools/registry-types.ts#toolStatusForCode]]`, and `[[src/farmbench/runner/dispatcher.ts#invokeToolCore]]`, including `lockedUntilPhase` and its concrete phase semantics (F5).

---

## F7 — Low: `lat.md/tool-domains.md#Dry run` names four domains; the code wraps ten

**File/symbol:** `lat.md/tool-domains.md:17` says `DRY_RUN_DOMAINS` "limits wrapping to machinery, labor, markets, and finance". `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS:191-202` lists machinery, labor, markets, finance, leases, field_work, livestock, apiary, operations, and scheduler; `TOOL_REGISTRY` wraps all matching tools at `:364-366`.

**Live-caller chain:** `registry.ts:5` imports `withDryRunEntries`; `:364-366` wraps accepted domains; `dispatcher.ts:967` consults the same set via `toolAcceptsDryRun`; `public/ops-tools.ts:5-7` re-exports the helpers.

**`--seed 1` probe:** `probe-orientation.final.out`: `totalTools:427`, `acceptsDryRunCount:281`; `probe-dryrun.final.out` `schemaAudit.acceptsDryRun:281`. The doc's four domains cannot account for that count.

**Impact:** design intent is misrepresented by >2×; an agent reading the docs will not expect previews on `plant_field`, work orders, or leases, and auditors may miss F1/F2 seams concentrated in the extra domains.

**Fix:** update the sentence at `lat.md/tool-domains.md:17` to enumerate all ten domains and note that the flag is injected into generated and hand-written schemas at assembly (after F2 is fixed); cross-link `[[src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS]]`.

---

## F8 — Low: reflection windows block `get_observation`, creating a daily deadline blind spot

**File/symbol:** `src/farmbench/runner/dispatcher.ts#availableToolsForSession:481-497` explicitly returns `false` for `get_observation` in reflection (`:494`); the availability guard at `:1090-1127` then emits `PHASE_NOT_ALLOWED`. Reflection is entered on every evening→morning cascade via `advanceInteractivePhase` (`src/farmbench/runner/phase-advance.ts:209-251`), i.e. roughly 364 times per year.

**Live-caller chain:** `invokeTool('end_phase') → invokeToolCore:1421 → advanceInteractivePhase → reflectionPhase=true`; next `invokeTool('get_observation') → :1129 area availability check → PHASE_NOT_ALLOWED` (read-only/budget-exempt handling at `:625-640` does not help because the tool is not in the menu).

**`--seed 1` probe:** `probe-year.final.out` samples at ticks 4 and 1460: `reflection:true`, `obsOk:false`, `obsCode:'PHASE_NOT_ALLOWED'`, `deadlineCount:0`; the same tick after `end_day` returned `obsOk:true` with 4 and 5 deadlines respectively.

**Impact:** the agent cannot re-read deadlines or any lock state during the reflection window even though the clock has advanced into a new day; `lat.md/tools.md#Observations:22` says the provider loop rebuilds the view per round without noting this exception.

**Fix:** allow `get_observation` in `availableToolsForSession` (it is read-only and already exempt from reflection round charging), or document the reflection blind spot in `lat.md/tools.md#Observations` and `lat.md/providers.md#Prompt module`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `rest_until_fit` `dry_run:true` advances live state day 1→4, tick 0→12, with no preview metadata |
| F2 | High | 18 dry-run-accepted tools lack the schema flag; 6 closed hand-written tools reject `dry_run` at validation |
| F3 | Medium | Observation exposes deadlines but never locks; locked tools remain advertised |
| F4 | Medium | `lockedCalls` set has no reader; lock enforcement rests entirely on `failureCounts` |
| F5 | Medium | `lockedUntilPhase` is the literal `'next phase'`, not a concrete `Phase` |
| F6 | Low | `lat.md/error-model.md#Tool result codes` omits lock codes and `lockedUntilPhase` |
| F7 | Low | `lat.md/tool-domains.md#Dry run` lists 4 domains; code wraps 10 (281 tools) |
| F8 | Low | Reflection blocks `get_observation`, hiding deadlines for one window per day |

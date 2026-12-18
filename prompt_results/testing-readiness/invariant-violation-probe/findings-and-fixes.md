# Findings and fixes — invariant-violation probe

Ranked by severity. Every finding is **current-source verified** in this checkout. Runtime behaviour
was not re-probed (no tests, no fixed-seed dispatcher probe, no provider); messages are quoted from
source throw sites.

## F-1 (Medium) — Full invariant hub runs every phase tick from the scheduler, contradicting the documented Night-close cadence

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scheduler/index.ts#runScheduler:1578` calls
  `assertStateInvariants(next)` unconditionally; `createSchedulerSystem` (`:2282`) invokes
  `runScheduler` at `:2528` on every tick as one of the standard systems.
- **What:** `src/farmbench/engine/tick.ts#runTick:105-118` always runs the cheap
  `assertSummaryInvariants` and runs the full O(state) hub only when `options.validate` is true.
  `src/farmbench/engine/facade.ts#endPhase:329-342` resolves
  `validate = validateAlways || phase === 'night'` and forwards `validate: false` on morning,
  afternoon and evening. The scheduler system nevertheless runs the full hub on all four phases,
  so the documented "scan every subsystem once per day" (`lat.md/simulation.md#Tick ordering`,
  `lat.md/architecture.md#Run lifecycle`, `lat.md/design-decisions.md#Comparability contracts`) is
  not what executes. A deep-invalid state is rejected on a non-night tick even with `validate:false`.
- **Why it matters:** the documented validation cadence and the performance premise behind skipping
  the hub on three of four phases are wrong; the cost is an O(state) scan on all ~1,460 ticks, which
  matters on the realism grid. The prompt's own claim that the hub runs "on every tick" is therefore
  effectively true, but for a reason the docs do not describe.
- **Fix (choose one, then align docs):** (a) thread the run's validation policy into
  `createSchedulerSystem`/`runScheduler` (e.g. via `TickSystemContext`) and call
  `assertStateInvariants` at `:1578` only when validation is enabled, leaving the cheap summary tier
  as the every-tick guard; or (b) delete the redundant `:1578` call and state that the
  `runTick`/dispatcher hub is the only deep boundary. Update `lat.md/simulation.md#Tick ordering`,
  `lat.md/architecture.md#Run lifecycle` and the `runTick` comment at `tick.ts:105-108` to match.
- **Positive regression:** a morning/afternoon/evening tick performs no deep-invalid state scan when
  `validate:false`; Night still scans and rejects.
- **Negative regression:** a state that only the full hub catches is still rejected before the next
  snapshot is committed (dispatcher post-commit hub at `dispatcher.ts:1620` plus Night hub).
- **Prior audit:** I-1, not resolved.

## F-2 (Low) — `assertDomainCapabilities` throws a plain `Error`, outside the documented error taxonomy

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/active-domains.ts#assertDomainCapabilities:155-163`, throw at
  `:158` (`throw new Error('enabled domain <domain> is not configured: <note>')`).
- **What:** `lat.md/error-model.md#Error taxonomy` says `TypeError` = wrong shape, `RangeError` =
  out-of-domain value, `FarmBenchError` = domain refusal. `tools/tool-codes.ts#classifyToolError:1017-1030`
  maps any throw that is not `HarnessError`/`FarmBenchValidationError`/`FarmBenchError` — including a
  plain `Error` and typed `TypeError`/`RangeError` — to `HARNESS_ERROR` with `harness:true`. The
  guard is called from `facade.ts#createRun:220`, `#restoreRun:280`, `#endPhase:334` (Night) and
  `#applyFieldZones:384`; the `#endPhase:334` path is reachable through `runner/phase-advance.ts#advanceSessionPhase:116`
  on a Night `end_phase`, so the plain `Error` can reach the dispatcher and be recorded as a harness
  fault rather than a coded rejection.
- **Why it matters:** callers branching on throw kind cannot attribute the failure; an attempt can be
  failed as a harness fault for what is really a corrupt-state guard. Impact is narrow because
  `domainCapabilityMap` derives `enabled` from the same state shape that proves `present`, so the
  guard fires mainly for malformed seam shapes (e.g. a non-array `structures` with `length > 0`).
- **Fix:** throw `TypeError` (inconsistent state shape) or a `FarmBenchError` with a registered code
  from `core/errors.ts#ERROR_CODES`; add a unit assertion on the constructor. Consider invoking the
  guard from `runTick`/dispatcher post-commit validation as well if domain-state corruption must be
  caught outside facade admission paths.
- **Positive regression:** corrupt domain state rejects with a typed error naming the domain.
- **Negative regression:** the opening farm still passes all four facade call sites.
- **Prior audit:** I-2, not resolved; the prior "impact is contained" note is too narrow because
  `#endPhase:334` is reachable from `end_phase`.

## F-3 (Low) — Hub throws during phase advancement have no coded `INVARIANT_VIOLATION` envelope

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1682` (and
  `closePhaseAtRoundLimit:798`) calls `runner/phase-advance.ts#advanceInteractivePhase`; that calls
  `#advanceSessionPhase:116`, which calls `facade.ts#endPhase` with no local catch. The handler
  try/catch ends at `dispatcher.ts:1574`, so these calls are outside it.
- **What:** a hub throw caught by the post-dispatch validation at `dispatcher.ts:1618-1640` becomes
  `{ok:false, code:'VALIDATION_ERROR', reason:'INVARIANT_VIOLATION'}`. A hub throw from F-1's
  scheduler call during `end_phase` instead escapes `invokeToolCore` as an exception and is only
  attributed by an outer layer (typed errors would be classified `HARNESS_ERROR` by
  `classifyToolError:1028-1030`).
- **Why it matters:** both paths reject and neither commits state (`session.run = nextRun` at
  `:1695` is skipped), so recovery holds; but only the first is a stable, subsystem-attributed tool
  result. The second can be scored as an attempt-level harness failure.
- **Fix:** wrap both `advanceInteractivePhase` call sites in a try/catch that converts
  `TypeError`/`RangeError` originating from `assertStateInvariants` into the same
  `VALIDATION_ERROR` / `INVARIANT_VIOLATION` envelope used at `:1626-1638`. Fixing F-1 by removing
  the scheduler hub makes this path moot for deep-state corruption; still add the catch for
  `runTick`'s Night hub.
- **Positive regression:** a corrupted state rejected during `end_phase` yields an agent-visible
  coded rejection, not an exception.
- **Negative regression:** genuine programming faults from systems other than the invariant hub
  must still be classified as `HARNESS_ERROR`.
- **Prior audit:** new this re-run (an elaboration of the prior I-1/I-2 boundary concern).

## F-4 (Info) — In-memory `snapshot()` does not validate; persisted snapshot reads do

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/facade.ts#snapshot:431-439` computes NAV and hash only;
  `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:354` runs
  `assertStateInvariants` on read (wrapped into `PersistedDataError('INVALID_PERSISTED_DATA')`).
- **What:** the prompt says the hub runs "on snapshot read". That is true for persisted snapshots,
  not for the in-memory facade helper, which trusts live state already validated at admission and
  after each dispatch.
- **Why it matters:** low. Worth stating so a reader does not treat every `snapshot()` call as a
  validation boundary.
- **Fix:** none required; document the distinction in `lat.md/simulation.md#Farm state and invariants`.
- **Prior audit:** I-3, still an accurate informational distinction.

## F-5 (Info) — Factory options, welfare score and housing caps are tool-time/derived gates, not hub invariants

- **Evidence class:** source-verified.
- **Where:** `engine/machinery.ts#checkMachineConfigure:849` and `#resolveFactoryOptions:1271`
  (tool callers: `tools/registry/machinery-configure.ts:348,423`, `tools/registry-work-order-activation.ts:1462`);
  `engine/housing.ts#checkHousingCapacity` and `engine/livestock-constants.ts#HERD_HOUSING_CAPS`;
  `engine/livestock-welfare.ts#welfareIndex`. The hub checks `assertMachineInstallSeam`
  (`invariants.ts:1487-1505`), bound attachment/machine/operator uniqueness (`:1441-1443`) and
  bounded livestock seam fields (`invariants-livestock.ts:540-658`), but no factory-option,
  welfare-score or `assertPathway*` guard (source grep found no pathway symbol under `engine/state/`).
- **What:** invalid factory options, over-capacity herds and a corrupt derived welfare value cannot
  be minted through legal-looking tool calls (the tool-time gate refuses them; overstocking is priced
  by welfare/mortality by design). A hand-crafted persisted state carrying such values could survive
  the hub.
- **Why it matters:** only relevant if tampered state is treated as in scope; the brief's attacker is
  limited to tool calls. Recorded because the prompt asks to note state that survives in an invalid
  form.
- **Fix:** none required for the tool-call threat model. If persisted tampering must be caught,
  add hub checks that re-derive factory-option compatibility from the catalog and bound persisted
  welfare/capacity fields, keeping them in their owning domain modules to preserve single-subsystem
  attribution.
- **Prior audit:** new this re-run.

## Checks that held (source-verified)

- Hub is a single fail-fast composition root; sampled guards are read-only and the dispatcher
  commits only after it returns (`dispatcher.ts:1618-1640`).
- Clock/schema/safe-integer/non-negative sweeps; cash↔ledger parity in both the cheap tier and the hub.
- Org hierarchy rejects duplicate owner, self-management, unknown managers, employed non-foreman
  managers, over-span and cycles; departed managers are healed to the owner by design.
- Coverage rejects unsorted, overlapping, oversized and inconsistent runs/zones; RLE caps trigger a
  disclosed legacy fallback via a production effect sink, with `doneAcres` authoritative.
- Ledger rejects unbalanced global and per-posting totals, empty/duplicate once keys, forged account
  rows and unregistered accounts; closed periods refuse back-dated postings.
- Livestock reserves/health/sow/apiary bounds, high-water marks, waste clocks, manure mass
  conservation, water-rights caps and food-bank cap all have named guards in the hub.
- Tick order rejects unknown, duplicate and out-of-order systems (`tick.ts:143-163`); exact system-set
  match rejects subsets/extras (`:127-141`).
- Dispatcher rejection leaves the session usable and uncommitted; batch guards reject misplaced
  phase advancement and non-isolated certification exams; no batch rollback (documented).
- Money/units have no overflow or off-by-one path in the sampled primitives.

## Resolved since prior audit

- **Coverage fallback note sink resolved:** `scheduler/index.ts:1116-1131` now supplies the `onNote`
  sink in production and emits `WORK_ORDER_MASK_FALLBACK`; the source comment at `:1116-1118`
  confirms this was previously test-only. `workOrderCoverageNote` and observation expose the map
  state. Not re-reported as a defect.
- **"No batch-level rollback" resolved as documented behaviour:** `lat.md/tools.md#Dispatcher
  sessions` and `dispatcher.ts#invokeBatch` agree. Not re-reported.
- **Legacy tool-code alias resolved as documentation:** `canonicalToolCode` normalises while the
  dispatcher leaves legacy codes on the wire. Not re-reported.
- **Not resolved and still reported:** prior I-1 → F-1; prior I-2 → F-2; prior I-3 → F-4.
- All prior `runtime-probed` evidence was discarded; this re-run is static/source-only.

# Findings and fixes — invariant-violation probe

Severity is relative to this audit's question: *can invalid state survive the single invariant gate, and does the gate attribute each rejection to one subsystem?* All fixes are **proposals only**; no code was edited.

## Ranked findings

### F-1 (HIGH) — Coverage validity and operation vocabulary are not part of the hub gate

`src/farmbench/engine/state/invariants.ts:438-537` (`assertWorkOrders`) checks status, progress, acres, machine binding and `effectData.kind` coupling, but never calls `assertCoverageInvariants` (`work-orders.ts:971-1019`) nor checks `operation ∈ WORK_ORDER_OPERATIONS` (`work-orders.ts:15-38`). Probe: injected unsorted/overlapping `doneRuns` and `operation: 'teleport_crop'` each produced `NO GUARD FIRED (state survives invalid)` from `assertStateInvariants`, while the same runs were rejected by `assertCoverageInvariants` with `RangeError coverage runs must be sorted and non-overlapping`. `lat.md/invariants.md#Invariant hub` and `lat.md/scheduler.md#Work orders` promise both are enforced.

**Proposed fix:** in `assertStateInvariants` (after `assertWorkOrders`, `invariants.ts:125`), call `assertCoverageInvariants(order)` for each order with a `coverage` seam and throw with the work-order id prefix so attribution stays single-subsystem; in `assertWorkOrders` (`:438-537`) add `WORK_ORDER_OPERATIONS.includes(order.operation)` to the existing status check. Add a test that injects both forms into a valid `FarmState` and asserts one `RangeError`/`TypeError` each, plus a successful `end_phase` after rejection.

**agent-readiness-v2 relevance:** `agent-readiness-v2/crops-only-farmer/findings-and-fixes.md#F-13` confirms the *tool* layer already rejects effectless work orders, and `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md#CF-1` confirms capacity/activation; neither covers direct-state validity. No v2 scenario records this hub gap.

### F-2 (HIGH) — RLE cap fallback is silent in every production caller

`src/farmbench/engine/scheduler/work-orders.ts:610-616` (`noteMaskFallback`) only invokes an optional `onNote`; it never calls `recordFallbackWarning` (`src/farmbench/core/fallback-warnings.ts:24`). Both production callers omit the callback: `engine/scheduler/index.ts:387` and `tools/registry/scheduler.ts:553-560`. The probe emitted one note only because the test supplied a sink; the identical call with no sink completed acres-exact progress and recorded **no** warning in state. `lat.md/scheduler.md#Coverage encoding and zone commits` says "with a logged fallback", and `lat.md/error-model.md#Fallback warnings` says degradations must not be swallowed.

**Proposed fix:** in `noteMaskFallback` (`work-orders.ts:610-616`), call `recordFallbackWarning({ code: 'WORK_ORDER_MASK_FALLBACK', source: orderId, message })` in addition to `onNote`, importing from `../../core/fallback-warnings.ts`; alternatively, thread the existing warning sink from `attempt.ts#withFallbackWarnings` into `runScheduler` and pass it as `onNote` at `scheduler/index.ts:387`. Add a regression that drives a >100,000-cell order through `runScheduler` and asserts one `FallbackWarning` in the attempt manifest.

**agent-readiness-v2 relevance:** no v2 scenario records this. It is the same "degraded physics invisible to evidence" class as `agent-readiness-v2/README.md#Cross-cutting state in v2` notes for observability/LOD, but nothing in v2 covers work-order RLE.

### F-3 (MEDIUM) — Org-hierarchy invalid seams survive via `managerFor` healing and the span check's wrong operand

`src/farmbench/engine/delegation.ts:58-65` (`managerFor`) heals self/unknown/non-supervisor `managerId` to `W-owner` before `orgChart` (`:88-107`) builds nodes, and `:138` compares `node.directReports.length` with `spanFor(node.managerId)` rather than `spanFor(node.workerId)`. Probe: `self-manager`, `unknown manager`, `non-foreman supervisor`, `cycle W-F1→W-1→W-F1` and `over-span (foreman >5 reports)` all reported `NO GUARD FIRED`, while a foreman↔foreman cycle and an over-span under another foreman both fired. The tool path (`assignReport`, `:156-183`) rejects hand/ghost managers with `MANAGER_NOT_FOREMAN` and over-span with `SPAN_EXCEEDED`, so ordinary tool use is safe.

**Proposed fix:** in `assertOrgHierarchy` (`:125-153`), before healing, validate the raw `workerSeams[*].managerId` for non-empty/bounded ids and, when present, `canSupervise` and `!== workerId`; change `:138` to `spanFor(state, node.workerId)`. Keep `managerFor` as the *read* fallback but stop using it to sanitize inputs to the invariant. Add engine-level tests for all five surviving forms.

**agent-readiness-v2 relevance:** `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md#Regression baseline to preserve` claims these are "validated every tick (`delegation.ts:27-30,125-183`)" — true for tool mutations, not for injected state. `agent-readiness/implementation-status.md` Wave C records the tool-side fix this finding qualifies.

### F-4 (MEDIUM) — `assertDomainCapabilities` is unwired and near-tautological

`src/farmbench/engine/active-domains.ts:97-105` has no call sites anywhere in `src/`; `domainCapabilityMap` (`:46-94`) computes `enabled` from the same arrays whose `Array.isArray` supplies `present`, so a well-formed state can never be `enabled && !present`. The probe fires it only with a type-violating `state.livestock = 'x'`. `lat.md/state-model.md#Active domains` presents it as a live dependency guard.

**Proposed fix:** call `assertDomainCapabilities(state)` from `assertStateInvariants` (`invariants.ts:88-146`) immediately after the foundation seams, and redefine `enabled` from an explicit state-backed marker (e.g. an optional `domainEnablement` seam with evidence ids) instead of `activeDomains(state)`, so `enabled && !present` represents a real misconfiguration. If no such seam exists, remove the helper and rewrite the doc rather than leaving an unreachable guard. Add a test that disables a domain while leaving dependent state present and asserts the `Error`.

**agent-readiness-v2 relevance:** `agent-readiness-v2/README.md#Still open across many personas` lists multiple dead seams (`autoResumeDecision` with no caller, `record_farm_plan` re-file lock). This is the same class applied to an invariant.

### F-5 (MEDIUM) — Documented "every tick / every snapshot read" cadence is not literal

`facade.ts:263-267` derives `validate` as `validateAlways || phase === 'night'`; `snapshot()` (`:308-319`) only hashes, so a cached read does not validate. Compensation in practice comes from `effects.ts:113` (`applyEffects` validates unconditionally) and `scheduler/index.ts:631`. Probe: a cash/ledger mismatch injected before a morning `endPhase` threw on the first call (via `applyEffects`), so no invalid state was observed surviving a normal tick — but the guarantee depends on which systems apply effects, not on the documented choke point. `lat.md/simulation.md#Farm state and invariants` says "runs on every tick and snapshot read".

**Proposed fix:** make the cadence match the docs by passing `{ validate: true }` from `endPhase` (`facade.ts:277-283`) unconditionally, or update `lat.md/simulation.md#Farm state and invariants` and `lat.md/design-decisions.md#Immutable state` to state the actual night/effect-driven cadence. If full per-tick validation is too expensive, gate the optimization behind an explicit, documented option rather than the phase.

**agent-readiness-v2 relevance:** none recorded directly; related to the broad "docs drift" theme in `agent-readiness-v2/greenhouse-specialty-crop-farmer/findings-and-fixes.md#G16` and `agent-readiness-v2/regenerative-no-till-cover-crop-farmer/findings-and-fixes.md#RN-13`.

### F-6 (MEDIUM) — Caller-seeded money is invisible to the ledger guard (latent)

`src/farmbench/engine/ledger.ts:127-234` validates balance, sign, safe integers and overflow but has no notion of a plausible amount. Probe: a balanced 50,000,000¢ posting passes `assertLedgerBalanced` with `NO GUARD FIRED`. This is expected of double-entry; correctness lives in tool pricing. In the current tree the v2 faucets are closed (`advanced-systems.ts:302-390` fair-price cap; `non-crop-insurance.ts:33-55,116-139` recovery cap; `market-system.ts#futuresSettlementEntries`), so this is a *latent* design risk, not an active exploit.

**Proposed fix:** do **not** add a global amount cap to `assertLedgerBalanced` (it would break legitimate large settlements). Instead, keep the published per-path bounds next to each pricing helper and add an engine-exploit probe in `src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence` that asserts no single posting can exceed the relevant catalog-derived ceiling. Document in `lat.md/finance.md#Ledger` that the ledger is structural.

**agent-readiness-v2 relevance:** `agent-readiness-v2/coop-hedging-farmer/findings-and-fixes.md#CH-12`, `#CH-4/#CH-5` and `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md#RF-17` are the canonical history of this class; all three appear fixed in the current tree.

### F-7 (LOW) — Amendment N credit inflates soil N while the mass-balance invariant stays green

`src/farmbench/engine/soil-amendments.ts:192-204` returns the full profile credit per active record and `agronomy.ts:613-624` applies it on every tick, so a single compost application adds ~26,000 kg N/ha over a year; `assertSoilState` still passes because both N pools move together. This is a calibration/silent-exploit defect rather than a guard failure, and is recorded here only because the operator asked for cross-relevance to quality/clamp fixes.

**Proposed fix:** expose a per-tick rate in `soil-amendments.ts` (e.g. `nitrogenCreditKgHa / (persistenceDays * 4)`) and apply it in `agronomy.ts:613-624` with a per-record cumulative cap at `profile.nitrogenCreditKgHa`; add a 365-day regression asserting cumulative amendment N ≤ published credit × 1.1.

**agent-readiness-v2 relevance:** `agent-readiness-v2/regenerative-no-till-cover-crop-farmer/findings-and-fixes.md#NEW RN-14` records it as still-open with the same proposed fix.

## What held (do not regress)

- Hub rejections for schema version, duplicate ids, negative/fractional quantities, cash/ledger and loan mismatch, invalid contract type/settlement status, water date, and storage unit — each one `TypeError` naming one subsystem (`invariants.ts:88-146` probes).
- Ledger posting guards: unbalanced, negative, duplicate account, account-total overflow (`ledger.ts:127-234`); money/unit safe-integer guards (`money.ts:9-30`, `units.ts:180-205`).
- `assertCoverageInvariants` itself: sorted/non-overlap, `doneAcres` bounds, `progressPct` derivation (`work-orders.ts:971-1019`).
- Housing cap, herd reserve/health, apiary condition, genetics 400 cap, manure record/storage checks (`invariants-livestock.ts:261-338`, `housing.ts:398-450`, `invariants-advanced-systems.ts:854-887`, `manure-invariants.ts:17-115`, `invariants-extra.ts:942-980`).
- Quality clamps and crop shrink quantization (`agronomy.ts:879`, `phenology.ts:448-454`, `crop-quality.ts:435-443`), genetics cap (`livestock-cohorts.ts:75`), and notice-id dedup (`core/ids.ts#uniqueNoticeId`, used at `inputs.ts:269` and `market-system.ts:418`) — the v2 "invariant crash" class is closed in this tree.
- Dispatcher boundary guards, handler-exception classification, batch rollback on `!result.ok`, and session usability after rejection (`dispatcher.ts:796-1267,1296-1358`).
- The v2 criticals that the current tree has already fixed: `manage_sprayer clean` (`sprayer-hygiene.ts:293-306`), irrigation date (`water-rights.ts:74-89`), root-storage units (`storage.ts:71-99`), HTA/basis/min-price contracts (`marketing-contracts.ts:368-375`), force majeure (`advanced-systems.ts:1199-1238`), negotiated price (`advanced-systems.ts:302-390`), non-crop loss (`non-crop-insurance.ts:128-139`), `dry_run` and `undefined` args (`dispatcher.ts:882-911`).

## Validation performed

- All 8 documents written under `testing-readiness/invariant-violation-probe/`; no other file changed.
- Probes under `/tmp/opencode/invariant-violation-probe/` run with `/workspace/.tools/bun` (Bun 1.4.4): `probe-hub.ts`, `probe-foundation.ts`, `probe-scheduler.ts`, `probe-ledger.ts`, `probe-livestock-env.ts`, `probe-recovery.ts`, `probe-cadence.ts`. No live provider. All output quoted above is verbatim; ambiguous or unreproduced items are labelled as such in the family docs.

# Stage 1: Identity, service ID and discovery

Re-audit of the residue lab against current source for stage 1 of 13. Persona: seed `1 (fixed; used only for source-level control-flow/arithmetic reasoning)`, ruleset `standard`, horizon 365 days / 4 phases per day / 1,460 ticks. Source-only; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries` registers run_residue_test (63.71), cancel_residue_test (63.72) and clear_honey_residue (63.73), each once. |
| Exported schema | Closed schemas admit lotId/sampleId/testKind; `ignoredResultArgs` (:29) includes fineCents so a caller cannot self-certify a negative result. |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads each tool entry once; `#TOOL_BY_NAME` (registry.ts:635) throws on a duplicate name at module load, so no shadow registration survives. `#providerVisibleTools` (:736) and `#availableToolsForState` (:714) gate provider visibility and phase; `#findTool` (:674) resolves aliases. |
| Dispatcher / validation | `src/farmbench/runner/dispatcher.ts#invokeTool` → `tool-validation.ts#validateToolArgs` uses `validationInputSchema ?? inputSchema`; `normalizeToolArgKeys` applies aliases; `registry.ts#exportToolSchemas` (:802) publishes the provider-facing closed schema. |
| Handler | `runResidueTest:85-250` derives withdrawalActive from lot/herd state, calls `residueTestOutcome`, persists the result, posts the 1,500c fee and a once-per-lot 30,000c fine when the draw fails. |
| Engine mutation | `food-safety.ts#residueTestOutcome:132` returns passed/reason/fineCents from real treatment and withdrawal state; `#traceabilityComplete:310`, `#apiarySaleBlocked:517` gate every sale outlet. |
| Scheduler / Night caller | Withdrawal clocks advance via herd treatment state and runTick; positive screens are checked at sale. |
| Persisted state / invariants | Residue results on inventory lots; residueFinePosted markers under extendedSystems.marketSalePaths; validated by the invariant hub. |
| Observation / alert | get_food_safety_status publishes withdrawal, positive-screen and block status; enable tools named for failed gates. |
| Ledger / NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` (:141) makes a balanced posting; `#accountBalanceCents` (:203) derives cash from the ledger; `scoring.ts#scoreFarmRun` (:968) / `#computeNav` (:757) consume that cash. |
| Tick / invariants hub | `src/farmbench/engine/tick.ts#runTick` (:80) runs the canonical system order and calls `state/invariants.ts#assertStateInvariants` (:106); `observe.ts#buildObservation` (:2377) with `observe-views`/`observe-alerts#noticeEnablingTool` publishes state and next enabling tool. |
| Exact source symbols | engine/food-safety.ts#residueTestRequired#residueTestOutcome#herdWithdrawalActive#traceabilityComplete#apiarySaleBlocked#RESIDUE_TEST_FEE_CENTS#RESIDUE_TEST_FINE_CENTS; tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries#runResidueTest#cancelResidueTest#clearHoneyResidue |

## Stage-specific reality

residueTestRequired/residueTestOutcome are engine helpers, not registered tools; the three registered tools are run_residue_test/cancel_residue_test/clear_honey_residue (L-1).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Engine helpers cited as exposed tools | `food-safety.ts#residueTestRequired:42#residueTestOutcome:132` | source-verified | partial — L-1 |
| Positive screen reachable and fine posted from state | `food-safety-residue-lab.ts#runResidueTest:103-201` | source-verified | full — H-1 fixed |
| Withdrawal/traceability/apiary gates enforced at sale | `food-safety.ts#herdWithdrawalActive#traceabilityComplete#apiarySaleBlocked` | source-verified | full |
| cancel_residue_test cancels a pending request | `food-safety-residue-lab.ts#cancelResidueTest:256-297` | source-verified | partial — L-3 |
| Fee/fine post once and scored lots exclude blocked lots | `ledger.ts#postLedgerEntry; scoring.ts#scoreFarmRun` | source-verified | full |

## Gate assessment

| Gate | Status |
|---|---|
| Exposed | full |
| Reachable | full |
| Executed | full |
| Effective | full |
| Observable | full |
| Settled | full |
| Repeatable | full |

## Findings

- **L-1 (Low)** — Prompt cites residueTestRequired/residueTestOutcome as exposed tools; they are engine helpers

## Stage verdict

Three registered tools resolve once; the prompt's helper names are implementation authorities (L-1).

Evidence class legend: **source-verified** = read directly from current `src/`; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated file, not proof of today's behavior; **historical** = prior-report pointer only; **runtime-probed** = none (no fixed-seed dispatcher probe authorized). No runtime success is claimed.

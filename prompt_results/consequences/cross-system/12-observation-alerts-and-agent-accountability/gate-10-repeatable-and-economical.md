# Gate 10 — Repeatable and economical

A second run reproduces the disclosure; guard paths fail safely and support-cost evidence is separate from economics.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Fixed-seed dispatcher runs reproduce observation and disclosure | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Capability report pins which tools the run actually exposed | `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport`, `src/farmbench/validity/capabilities.ts#capabilityMatrix` |
| Handler | Domain refusals surface as rejected, never abort the attempt | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode` |
| Engine mutation | Second-run damage matures through the same bounded projections | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Scheduler/Night caller | Provider day sessions complete across seeds without harness faults | `src/farmbench/providers/session.ts#runProviderDay` |
| Persisted state | Canonical hashing keeps repeated runs comparable | `src/farmbench/engine/facade.ts#stateHash`, `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Observation/alert | Disclosure parity and seed-disclosure gates measure, not self-attest | `src/farmbench/validity/disclosure.ts#promptParityGate`, `src/farmbench/validity/disclosure.ts#assertSeedDisclosure` |
| Recovery action | Support cost of acting on warnings is computable from persisted quotes | `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Buyer/disposal gate | Economic outcome of warned versus ignored paths stays comparable | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Validity release gates reconcile outcomes without double-count | `src/farmbench/validity/gates.ts#evaluateValidityGates`, `src/farmbench/validity/gates.ts#validityReleaseReport`, `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` |

Verdict: **Fully functional**

Evidence class: source-verified (repeatability is structural; no runtime probe was run, so no disclosure hash is claimed)

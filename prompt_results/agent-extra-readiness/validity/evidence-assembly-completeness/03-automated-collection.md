# Stage 3 — Automated collection

Verdict: works; skip is silent. Evidence: source-verified + runtime-probed.

`evidence.ts#collectAutomatedValidityEvidence:123-151` auto-fills V6 (`collectExploitSuiteEvidence`), V7 (`collectDominanceEvidence`) and V9 (`capabilityEnforcementReport` over `providerVisibleTools()`/`exportToolSchemas()`); V1–V5/V8 stay opt-in. `scripts/validity-gates.ts#runCollection:552-575` additionally merges engine exploit probes and archive/cal inputs.

Probe: with no `--base`, assembled keys are `v6,v7,v9`; with `--base` containing `v4` and `v8` sections, keys become `v4,v6,v7,v8,v9` — the normalization fix works.

Gap: `collectDeterministicChecks:false` (`:126-132`) returns the base with no `skippedSections` marker, so a deliberate skip is indistinguishable from a gap (E15-F3).

# Stage 5 — Verification

**Intended behavior.** `lat.md/compliance-trade#Chain audit and verification` says lifecycle-chain audits and spot verification checks "produce evidence instead of silent assumptions"; `recordChainAudit` and `evaluateVerificationCheck` are the named helpers, and `get_chain_audit` is the read tool. A mover's certificate log should be samplable: an audit should be able to find a missing movement record and price it, not just accept a background compliance flag.

**What works now.**

- Movement issuance writes real chain evidence. `movementFollowup` calls `recordChainAudit` with `chainId: 'livestock-herd'`, `dutyId: 'records'`, `status: 'complete'`, `evidenceTool: 'manage_livestock'` and a note containing the certificate id (`src/farmbench/tools/livestock/registry-livestock-followups.ts:263-273`); disease reporting writes a `dutyId: 'health'` row (`:328-351`). Seed-1 `get_chain_audit {}` returned `livestock-herd` rows including `health` with `status: "complete"`, `evidenceTool: "manage_livestock"` and note `standstill for high_path_ai`.
- `get_chain_audit` is a registered, provider-visible read tool (`src/farmbench/tools/registry/foundation.ts:96`, handler at `:460`) and returns duty rows with `status`, `evidenceTool`, `note`, `yearIndex` and `day`. The generic chain-audit helpers are `chainAuditReport`/`recordChainAudit` in `src/farmbench/engine/chain-audit.ts` (per `lat.md/compliance-trade#Chain audit and verification`).
- `get_records_status {}` is live (`src/farmbench/tools/registry/records.ts:51`) and returned `coveragePct: 100, entries: [], due: []` on a fresh seed-1 run; `file_log_entry` is the paired mutation (`:20`). The operations-log seam is validated by `assertOperationsLogState` (`src/farmbench/engine/state/invariants-extra.ts`, per `lat.md/compliance-trade#Records and logbooks`).
- `evaluateVerificationCheck` exists in `src/farmbench/engine/verification.ts` and is used by the `verify_field` tool (`src/farmbench/tools/registry/scheduler.ts:545`), with `loggedActions` support per `lat.md/compliance-trade#Records and logbooks`.

**What is broken or missing now.**

- There is **no verification tool that samples movement or certificate records**. `evaluateVerificationCheck`'s only production caller is `verify_field` (`scheduler.ts:545`), which grades field operations; `get_chain_audit` is read-only and never flags a missing livestock movement as a finding. The chain-audit row written by `movementFollowup` is therefore self-reported evidence that nothing independently samples — exactly the "silent assumption" the doc says verification should replace. A mover who skips logging pays no verification penalty that can be traced to movement records.
- `get_chain_audit` reports `livestock-herd/records` rows but nothing prices a `missing` status on that chain; the observed `acquire`, `housing` and `feed-water` duties were `status: "missing"` with no attached fine or sale block. Without a priced consequence, logging is not enforced by verification (MVC-1/MVC-10).
- The enabling read tools are not surfaced in observation (Stage 1, MVC-6): no alert names `get_chain_audit` or `get_livestock_movements` when a chain row is missing, so the agent is not directed to audit itself.
- The `file_log_entry`/`get_records_status` seam reports `coveragePct: 100` even before the agent has logged any movement-specific entry on a fresh run; it measures operations-log entries, not movement certificates, so it is not a substitute for movement verification.

**Exact fixes.**

1. Add a `verify_movement_records` tool (or extend `verify_field` with `operation: 'livestock-movement'`) that calls `evaluateVerificationCheck` with a `loggedActions` list derived from `herd.movements` and `movementReport`, and returns a priced finding when a sale/transfer has no matching certificate id or a required `livestock-herd/records` row is `missing`.
2. Wire a nightly or sale-time check in the livestock sale paths that consumes that finding so a missing movement certificate becomes a `MISSING_MOVEMENT_RECORD` block or fine, not just a row in a report.
3. Add an alert in `buildObservation` (`src/farmbench/engine/observe.ts`) naming `get_chain_audit` and `get_livestock_movements` when a `livestock-herd` duty is `missing`, and extend `CORE_TOOL_ARGUMENTS` with the new verification tool.

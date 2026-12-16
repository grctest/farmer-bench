# Stage 7 — Remediation

Question: can the agent repair custody gaps before sale and recover the value?

## What works

- **source-verified** Chain duties are repaired by doing the real work: `dutyEvidenceFor` only marks a duty `complete` when a completed work order matches the duty operation or its tool names (`src/farmbench/engine/chain-audit.ts:98-114`), and `record_chain_audit` refuses an `evidenceTool` the duty does not list (`foundation.ts:1171-1184`).
- **source-verified** The agent is guided: `get_lifecycle_guide` publishes the duties, their tools and audit rows (`w3-read-tools.ts:621`); `allDuties()` enumerates the duty ids the tool accepts (`foundation.ts:1147-1164`).
- **source-verified** Lot lineage is repaired by processing/sale paths that stamp origin fields (`lat.md/livestock.md:19`), and the sale rejection names `manage_livestock action:inspect` as the enabling tool.

## What is broken

- **source-verified** There is no repair tool for an existing lot with no origin data: `traceabilityComplete` is a read of whatever stamps were written at creation. The named enabling tool (`inspect`) does not write origin fields, so the rejection can be unresolvable for a lot created without lineage.
- **source-verified** Waived duties never count toward `traceable`, so a waiver is not a recovery path either.

Fix: let inspection stamp verified origin evidence on a lot, and count `waived` as satisfied in the outlet gate.

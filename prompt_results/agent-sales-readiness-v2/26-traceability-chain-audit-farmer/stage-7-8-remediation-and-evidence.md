# Stages 7–8: remediation and settlement evidence

## Stage 7 — Remediation

**Verdict: functional for chain records, with gate-semantics caveats.** (Enhancement pass correction: the original verdict was "not functional for chain records".)

An agent that sees a missing chain duty can now repair it through the registered `record_chain_audit` tool (`src/farmbench/tools/registry/foundation.ts:198-205`, dispatched `:1110-1182`) and read the result with `get_chain_audit` (`:168`, `:1107-1108`). The status is still derived from completed work orders (`chain-audit.ts:138-146`), so a caller cannot self-certify completion. Remaining caveats: the response echoes the requested status (NEW-03), waived duties never satisfy the honey gate (NEW-01), and records are not year-scoped (NEW-02).

For lot-origin traceability (the `traceabilityComplete` predicate), there is nothing to remediate: origin is stamped at harvest and cannot be added afterwards by the agent through a tool I could find.

## Stage 8 — Settlement and evidence

**Verdict: not verifiable at runtime.**

Source-derived value flow:

- Lineage changes the residue risk and can block a sale (`registry-livestock-sales.ts:652-665`, `value-added-processing.ts:444`, `community.ts:398-411`).
- It does **not** change the price of a crop sale: no sale pricing function consumes `chainAuditReport` or `traceabilityComplete` to adjust a paid price; they only gate acceptance.
- The chain-audit report itself does not settle cash; it feeds verification/conduct and one honey gate.

A 365-day fixed-seed run showing custody records landing in cash/NAV is **not re-probed** and, on current source, the custody→cash path is not agent-operable.

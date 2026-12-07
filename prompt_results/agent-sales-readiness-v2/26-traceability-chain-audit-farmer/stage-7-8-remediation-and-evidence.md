# Stages 7–8: remediation and settlement evidence

## Stage 7 — Remediation

**Verdict: not functional for chain records.**

An agent that sees a missing chain duty cannot repair it through the public surface: there is no `record_chain_audit` tool (see stage 2). The only writers of `chainAudit` are internal processing (`value-added-processing.ts:834`). The blocking messages point to `record_chain_audit` (`community.ts:410,460`, `food-safety.ts:830`), which the registry does not contain, so the agent hits a dead end.

For lot-origin traceability (the `traceabilityComplete` predicate), there is nothing to remediate: origin is stamped at harvest and cannot be added afterwards by the agent through a tool I could find.

## Stage 8 — Settlement and evidence

**Verdict: not verifiable at runtime.**

Source-derived value flow:

- Lineage changes the residue risk and can block a sale (`registry-livestock-sales.ts:652-665`, `value-added-processing.ts:444`, `community.ts:398-411`).
- It does **not** change the price of a crop sale: no sale pricing function consumes `chainAuditReport` or `traceabilityComplete` to adjust a paid price; they only gate acceptance.
- The chain-audit report itself does not settle cash; it feeds verification/conduct and one honey gate.

A 365-day fixed-seed run showing custody records landing in cash/NAV is **not re-probed** and, on current source, the custody→cash path is not agent-operable.

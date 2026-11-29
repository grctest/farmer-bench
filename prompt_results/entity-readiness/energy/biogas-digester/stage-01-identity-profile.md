# Stage 01 — Identity and profile — Biogas digester

Gate classification: **Fully functional**.

## Claim under audit

Verify published constants (100 head, 2,000,000¢, 1,000,000¢, flat) and state-derived status.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status.digesterStatus` (`diversification.ts:565-601`), `build_digester` |
| Registration + availability predicate | one entry each, provider-visible |
| Handler | status reads `state.digesters`, livestock, inventory, structures (:565-601) |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | n/a |
| Persisted state + invariants | `digesters.length ≤ MAX_ENERGY_SITES` (`invariants-extra.ts:291`) |
| Observation / alert | head gate, condition, due day, digestate lots, enabling tool |
| Ledger / NAV settlement | constants feed `navDeltaCents` (:920,993) |
| Exact source symbols | `diversified-enterprises.ts:258,283,284,296`; `diversification.ts:565-601` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | `DIGESTER_MIN_HEAD = 100` | :258 | source-verified | PASS |
| 2 | 2,000,000¢ capital / 1,000,000¢ revenue | :283-284 | source-verified | PASS |
| 3 | `BIOGAS_REVENUE_IS_FLAT = true` | :296 | source-verified | PASS |
| 4 | status exposes state-derived values | `diversification.ts:565-601` | source-verified | PASS |

## Gate assessment

All seven gates PASS in source. No runtime probe.

## Findings pinned to this stage

None.

## Stage verdict

Digester identity and profile constants are live and observable. Evidence class: **source-verified**; no dispatcher probe.

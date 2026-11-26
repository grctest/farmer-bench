# Stage 01 — Identity and profile — biogas digester

Gate classification: **Partial (Exposed/Executed pass; Observable partial)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 100-head minimum | `diversified-enterprises.ts#DIGESTER_MIN_HEAD:256` |
| source-verified: 2,000,000¢ capital, 1,000,000¢ annual revenue | `diversified-enterprises.ts#DIGESTER_CAPITAL_CENTS:273`, `#DIGESTER_ANNUAL_REVENUE_CENTS:274` |
| source-verified: flat biogas decision | `diversified-enterprises.ts#BIOGAS_REVENUE_IS_FLAT:286` |
| source-verified: build gate and power gate | `diversified-enterprises.ts#buildDigester:884-907` |
| source-verified: status tool omits head gate and due day | `diversification.ts#get_enterprise_status:360-404` (F-09) |
| source-verified: 60/40 state-derived NAV expression | `diversified-enterprises.ts#digesterNavDeltaCents:870-877` |
| committed-artifact: digester gates on herd size | `lat.md/enterprise-economics.md#Diversified enterprises:47` |

## Full implementation trace

Public tool/actions: `build_digester` (markets, M/A/E), `get_enterprise_status` (markets, `*`).
Schema/registration: one entry each in `diversificationToolEntries` (`diversification.ts:245-269`, `:359-404`); uniqueness asserted by `registry.ts#TOOL_BY_NAME`; generated closed fallback schemas with no required arguments; provider-visible (no placeholder).
Availability: `availableToolsForState:519` filters by phase/prerequisite/domain; neither declares a prerequisite, so both appear from the opening state. Head, power and cash gates are handler-side and non-destructive.
Handler → engine mutation: `build_digester` calls `buildDigester(state, clock)` with no caller economics; status reads raw `diversified` plus economics constants.
Engine mutation: none for identity; `buildDigester` sums `herd.head` and compares with `DIGESTER_MIN_HEAD`, checks `powerAvailable`, rejects duplicates, then posts capital and appends a structure and `DigesterState`.
Scheduler/Night: no scheduler work order; `powerAvailable` reads grid/generator seam which Night can change via `advancePowerNight`.
Observation/alert: `get_enterprise_status` returns digesters (id, installed year/day, capital, annual revenue, last settled year) but not the head gate, flat flag, condition, due day or digestate lot (F-09). `buildObservation#diversified` shows counts only.
Ledger/NAV/settlement: identity is published in status data; `digesterNavDeltaCents` is arithmetic (1,000,000 + 1,200,000 − 2,000,000 = 200,000¢), not a posting.
Invariants: digester records are not validated by `assertDiversifiedState` (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

Constants and gates are implemented, but the agent cannot read the 100-head requirement or the settlement cadence from any status tool. Partially functional.

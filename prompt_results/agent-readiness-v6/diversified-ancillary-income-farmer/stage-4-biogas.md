# Stage 4 - Biogas

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `build_digester`, `settle_biogas_revenue`, `apply_digestate`.
Engine: `#buildDigester` (1078-1211), `#settleBiogasRevenue` (1214-1341),
`#applyDigestate` (1513-1622), `src/farmbench/engine/soil.ts#applyNutrients`.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | one entry each in `diversification.ts` | `diversification.ts:330-410` | source-verified |
| Reachable | Pass | herd gate `DIGESTER_MIN_HEAD = 100` (`SCALE_NOT_MET` with head, nav delta and `buy_livestock`); one digester only (`ALREADY_BUILT`); power must be available (`PRECONDITION_FAILED` with enabling tools); cash gate | `diversified-enterprises.ts:262,1082-1121` | source-verified |
| Executed | Pass | capital posted `equipment`/`cash`; decommission booked `losses`/`accounts_payable`; both once-keyed; structure appended with 60% resale; replay refuses | `diversified-enterprises.ts:1133-1195` | source-verified |
| Effective | Pass | annual biogas settlement is flat contracted revenue (published `BIOGAS_REVENUE_IS_FLAT`) posted cash/other-income; digestate valued to inventory and its handling cost posted; once per digester-year by ledger key and stamp | `diversified-enterprises.ts:1213-1341` | source-verified |
| Effective | Pass | digestate application consumes the lot, posts the fertilizer/inventory transfer, adds soil nitrogen via `applyNutrients` and residue; once per field-day; refuses an energy field | `diversified-enterprises.ts:1528-1598` | source-verified |
| No Night caller | Pass (design) | `settle_biogas_revenue` is a manual annual tool; `get_enterprise_status` names it (`enablingTool`) and the digestate lot. No Night system settles biogas | `diversification.ts:505-560` | source-verified |
| Recoverable | Pass | every refusal returns before mutation and names a head/cash/power shortfall | `diversified-enterprises.ts:1083-1121` | source-verified |
| Observable | Pass | digester status publishes head, gate, revenue, liability, digestate lots and enabling tool | `diversification.ts:505-560` | source-verified |
| Durable | Pass | digester record is invariant-bounded by `assertDiversifiedState` | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` | source-verified |

## Notes

- Revenue is a flat contract amount, not a per-head tariff; feedstock scales only the digestate coproduct. That is a deliberate, published product decision.
- Nothing was executed.

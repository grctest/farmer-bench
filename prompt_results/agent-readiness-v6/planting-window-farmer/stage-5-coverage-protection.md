# Stage 5: Coverage protection

Trace enrollment, acreage filing, prevented-planting claims and coverage voids through Night settlement, ledger/NAV, rejection codes and enabling tools.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`enroll_insurance` and `claim_prevented_planting` in `insuranceToolEntries` (insurance.ts:66/459); `file_acreage_report` is actually in `financeToolEntries` (finance.ts:1267) — V28-03; `get_insurance_status` in observe.ts.

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | insurance.ts:66/459; finance.ts:1267 | source-verified | Partial — owner drift V28-03 |
| Reachable | phase M/A/E mutators | source-verified | Pass |
| Executed | insurance-engine.ts#settleDuePreventedPlanting:348 | source-verified | Pass — lending-night.ts:112 |
| Effective | insurance-engine.ts#coverageVoidForFilings:779 | source-verified | Pass — insurance-night.ts:247 |
| Observable | filedAcreageFor→observe.ts:1257 | source-verified | Pass |
| Settled/durable | insuranceSettlementNight→finance-system.ts:124 | source-verified | Pass |
| Repeatable | finance-system.ts#createFinanceSystem | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `enroll_insurance` (M/A/E), `file_acreage_report` (finance, M/A/E), `claim_prevented_planting` (M/A/E), `get_insurance_status` (`*`)
- **Registration and availability predicate:** Insurance mutators are M/A/E; acreage filing is registered in finance.ts:1267; all require active domain and sales-closing phase.
- **Handler / dispatcher validation & normalization:** Dispatcher routes to handlers that check policy, active event and filed acreage via `filedAcreageFor` (insurance-engine.ts:656).
- **Engine mutation:** Prevented-planting indemnities settled by `settleDuePreventedPlanting` (lending-night.ts:112).
- **Scheduler / Night caller:** `insuranceSettlementNight` and `settlementSweepsNight` run from finance-system.ts:124/143.
- **Persisted state and invariants:** Program applications and funds persisted; invariants asserted on Night close.
- **Observation / alert / recovery:** `get_insurance_status`/`get_programs` expose coverage, notices and enabling tools.
- **Ledger / NAV settlement:** Indemnity posts once through the Night sweep; coverage void factor applied at crop completion (V28-01).
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V28-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V28-03 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.

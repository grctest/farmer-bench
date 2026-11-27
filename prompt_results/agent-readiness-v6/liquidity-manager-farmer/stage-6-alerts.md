# Stage 6: Alerts

Follow buildObservation, payable/deadline alerts, finance notices, credit denials and overdraft/distress warnings to their exact next tool; verify truncation preserves the highest-severity cash warning.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`buildObservation` (observe.ts), `upcomingObligationItems` (finance/obligations-night.ts:57 → observe-alerts.ts:608, observe-views.ts:3040), `applyOverdraftDistress` (lending-night.ts:165).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Executed | observe-alerts.ts:608; observe-views.ts:3040 | source-verified | Pass |
| Effective | applyOverdraftDistress→lending-night.ts:165 | source-verified | Pass |
| Observable | get_notices/get_financial_report | source-verified | Pass |
| Recovery | enablingTool on denials/notices | source-verified | Pass |
| Truncation | severity ordering | source-verified | Not fully verified — no probe |
| Settled/durable | state unchanged by alerts | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `get_notices` (`*`), `get_financial_report` (`*`), `get_credit_status` (`*`)
- **Registration and availability predicate:** Phase `*`; active domain.
- **Handler / dispatcher validation & normalization:** Alert builders call `upcomingObligationItems` and read distress/covenant state.
- **Engine mutation:** No mutation from alerts.
- **Scheduler / Night caller:** Night finance systems emit notices consumed by observation builders.
- **Persisted state and invariants:** Notices and state persisted.
- **Observation / alert / recovery:** Denials and notices carry enabling tools; truncation severity ordering not runtime-probed.
- **Ledger / NAV settlement:** No ledger posting from alerts.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V34-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V34-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.

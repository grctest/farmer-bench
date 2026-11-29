# Stage 4 — Collection

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `market-channels.ts#appeal_contract_default`; Night collection systems | one entry | source-verified |
| Reachable | `contractId`/evidence keys admitted | source-verified |
| Executed | `marketing-contracts.ts#settleDueCollections:310/#settleDueForwardContracts:754` | Night callers | source-verified |
| Effective | `buyerDefaultKey/#clearBuyerDefaultMarkers`, haircut/write-off, standing restoration | source-verified |
| Observable | receivable status + notices | source-verified |
| Settled | cash/NAV reconcile once; unique collection ids | source-verified |
| Repeatable | appeal cannot mint cash | source-verified |

## Complete trace

Delivery settlement and deferred-pay receivables run at Night; buyer defaults apply haircuts/write-offs, and `appeal_contract_default` with `appealEvidenceSatisfied` restores blacklist/standing without re-posting cash. No source-verified finding.

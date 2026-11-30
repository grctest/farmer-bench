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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.

# Stage 5: Covenants

Trace document prerequisites, borrowing base, collateral headroom, lien-sale guards, review windows, covenant tests/remedies and operating-line rollover.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`file_lender_package`, `pledge_collateral`, `release_lien` (finance-credit.ts M/A/E), `get_lender_status` (`*`); `checkLenderCovenants` (lender.ts:795 → lending-night.ts:163), `lienSaleGuard` (lender.ts:661).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | finance-credit.ts#financeCreditToolEntries | source-verified | Pass |
| Executed | lending-night.ts:163; lienSaleGuard across 15 sale sites | source-verified | Pass |
| Effective | borrowingBaseCents/covenantRemedy live | source-verified | Pass |
| Observable | get_lender_status whatIf | source-verified | Partial — V34-02 |
| Settled/durable | nightly covenant posting | source-verified | Pass |
| Repeatable | operatingLineRollover | source-verified | Pass |

## Complete trace

- **Public tool/action and schema:** `file_lender_package` (M/A/E), `pledge_collateral` (M/A/E), `release_lien` (M/A/E), `get_lender_status` (`*`)
- **Registration and availability predicate:** Require active finance domain and filed documents.
- **Handler / dispatcher validation & normalization:** `get_lender_status` whatIf path accepts caller filed docs, breaches, tier cap, rating and guarantee values (finance.ts:1070-1098).
- **Engine mutation:** `recordCollateralPledge`/`recordLienRelease` update applications; `lienSaleGuard` gates every crop/machine/inventory sale.
- **Scheduler / Night caller:** `covenantsNight` runs after interest and sweeps (lending-night.ts:147).
- **Persisted state and invariants:** Applications and lien markers persisted; invariants validated.
- **Observation / alert / recovery:** Covenant breach/remedy and enabling tools reported.
- **Ledger / NAV settlement:** Lien enforcement posts no duplicate charge.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V34-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.

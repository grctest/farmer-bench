# Input supplier counterparty — audit index

**Overall verdict: Partially functional (source-verified).** Technical support: partial — input-supplier standing is now a real, priced, once-per-order writable relationship, but a single global key cannot attribute outcomes to a specific catalog supplier. Economics: **not verifiable** — no runtime probe was authorized.

**Audit frame:** seed `farmbench-audit-052` (fixed), ruleset `standard`, opening `buildStartingState(catalog)` default opening, day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe. Runtime behavior is **not re-probed**.

## Stage documents

- [Stage 1 — Identity and catalog](stage-01-identity-and-catalog.md)
- [Stage 2 — Discovery and interaction](stage-02-discovery-and-interaction.md)
- [Stage 3 — Standing and effect](stage-03-standing-and-effect.md)
- [Stage 4 — Spatial and setback interaction](stage-04-spatial-and-setback-interaction.md)
- [Stage 5 — Reputation consequences](stage-05-reputation-consequences.md)
- [Stage 6 — Observation and alerts](stage-06-observation-and-alerts.md)
- [Stage 7 — Failure modes and recovery](stage-07-failure-modes-and-recovery.md)
- [Stage 8 — Profit, invariants and repeatability](stage-08-profit-invariants-and-repeatability.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification ledger](verification.md)

## Top current findings

| ID | Severity | Finding |
|---|---|---|
| I-01 | High | One global `COUNTERPARTY.inputSupplier` key prices and credits every product supplier, so outcomes cannot be attributed to a specific supplier |
| I-02 | Low | Stale availability comment claims a neutral 0.9 factor; the code uses `score/100` (0.5 at neutral) for availability and 1.0 for price |

## Now-fixed since the prior (stale) audit

- **Standing is now priced and writable, not hard-coded:** `input-market.ts#inputAvailability` scales fillable units by the persisted score (`supplierStandingFactor = score/100`, `:622-628`); `reputationServiceFeeMultiplier` is applied to the quote (`:624-625`, `:737`); `reputation.ts#recordInputSupplierStanding` is the single writer. [source-verified]
- **One credit per settled order / one dock per cancellation:** `input-supplier-standing.ts#withSupplierSettlementStanding` (marker `input_supplier_settled:<orderId>`, `:12-51`) is called at `input-market.ts:915`; cancellation docking is at `input-market.ts:392-411` with an `input_supplier_cancelled:` marker. [source-verified]
- **Neutral price factor is 1.0** (`reputationServiceFeeMultiplier(50) = 2 − 1.0 = 1.0`), so untouched catalog quotes are unchanged. [source-verified, arithmetic]

## Evidence labels

`source-verified` = read directly from current `src/`; `committed-artifact` = dated doc evidence; `runtime-probed` = none here; `historical` = stale report lead only. No runtime-success claim is made.

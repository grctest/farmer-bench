# Forward marketing contract — entity readiness audit (re-run)

Prompt: `prompts/plan-prompt/finance-06-forward-marketing-contract.md`. Re-derived from **current source** at `/workspace/farmer-bench`; all prior reports in this folder are treated as historical leads only. No tests, no dispatcher probe, no live model provider were run.

## Persona and scope record

| Field | Value |
|---|---|
| Instrument | `forward contract` — `ForwardMarketingContract` (forward / deferred_pay / hta / basis / min_price sale contract) |
| Fixed seed | `1` (recorded; no runtime evidence collected) |
| Ruleset | default / standard |
| Opening scenario | standard opening farm, catalog-backed markets |
| Horizon | 365 simulated days, four phases/day, 1,460 ticks |
| Runtime probe | **skipped** — operator authorization absent; runtime behavior **not re-probed** |
| Evidence classes used | `source-verified`, `committed-artifact`, `historical` (no `runtime-probed`) |

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — signing, state-derived pricing, phased delivery settlement, shortfall buyback, deferred collection, covenant/lien/standing gates, receivable ledger and NAV are live; but the two advertised recovery tools (`cancel_forward_contract`, `claim_force_majeure`) write statuses the invariant rejects, capacity is caller-forged, a seller shortfall sets the buyer-default marker, and the observation slice mislabels elevator receipts as contract receipts. |
| Economic viability | **Not verifiable** — source-only audit; no authorized fixed-seed 365-day run, so no entity profitability claim is made. |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | FWD-2026-01 |
| High | 2 | FWD-2026-02, FWD-2026-03 |
| Medium | 3 | FWD-2026-04, FWD-2026-05, FWD-2026-06 |
| Low | 3 | FWD-2026-07, FWD-2026-08, FWD-2026-09 |

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/markets.ts#ForwardMarketingContract` · `src/farmbench/engine/marketing-contracts.ts#signForwardContract` `#settleDueForwardContracts` `#settleDueCollections` `#priceHtaContract` · `src/farmbench/engine/specialty-contracts.ts#contractSettlementCents` · `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` · `src/farmbench/engine/market-sale-paths.ts` (re-export) · `src/farmbench/tools/registry/quotes.ts#getContractTerms` · `src/farmbench/tools/registry/markets.ts#sign_marketing_contract` · `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` · `src/farmbench/tools/registry/advanced-systems.ts#cancelForwardContractTool` `#claimForceMajeureTool` · `src/farmbench/engine/observe-alerts.ts#namedDeadlines` · `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

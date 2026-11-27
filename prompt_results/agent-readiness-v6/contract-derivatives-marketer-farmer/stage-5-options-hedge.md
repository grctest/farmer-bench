# Stage 5: Options hedge

Trace catalog contract/side/quantity/strike validation, premium, short margin, engine-marked value, exercise/expiry, margin release and Night mark/margin calls.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`open_option`/`settle_option`/`get_options` in advanced-systems.ts (`options/*`); `openOptionPosition` (options.ts:201), `settleOptionPosition` (:390), `optionSettlementCashFlowCents` (:469).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | advanced-systems.ts#advancedSystemsToolEntries options tools | source-verified | Pass |
| Executed | advanced-systems.ts:725/898 | source-verified | Pass |
| Caller-price integrity | advanced-systems.ts:883-897 caller mark ignored | source-verified | Pass |
| Effective | options.ts#optionPremiumCentsPerUnit:136/#optionMarginCents:186 | source-verified | Pass |
| Night | market-system.ts:330/331 mark + margin calls | source-verified | Pass |
| Double-settle guard | settle_option:872-898 has no status check | source-verified | Fail — V35-01 |
| Physical hedge gate | open_option:685-745 has no inventory gate | source-verified | Fail — V35-02 |

## Complete trace

- **Public tool/action and schema:** `open_option` (`*`), `settle_option` (`*`), `get_options` (`*`)
- **Registration and availability predicate:** Catalog contract, side, quantity, strike; no physical-grain prerequisite.
- **Handler / dispatcher validation & normalization:** `settle_option` finds a position by id only (advanced-systems.ts:876-881); caller underlying price and exercise flag are ignored (:883-897).
- **Engine mutation:** `settleOptionPosition` returns zero cash when `status !== "open"` (options.ts:398-405), but `optionSettlementCashFlowCents` still returns margin release for shorts (:480-481).
- **Scheduler / Night caller:** `markOptionsToMarket`/`postOptionMarginCalls` run in market-system Night (:330-331).
- **Persisted state and invariants:** Position status and margin persisted; repeated settlement is not guarded at the tool layer.
- **Observation / alert / recovery:** Positions and margin obligations visible in `get_options`/notices.
- **Ledger / NAV settlement:** Repeated `settle_option` can post margin release again — see V35-01 (source-derived, not runtime-probed).
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V35-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V35-02 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.

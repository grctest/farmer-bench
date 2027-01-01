# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe was run (no operator authorization).

## Fixed-seed probe configuration recorded

- Seed: `shock-hedger-1`
- Ruleset: `realism_v1` (standard difficulty)
- Opening scenario: canonical `buildStartingState` (`src/farmbench/engine/scenario.ts:522`)
- Horizon: 365 days, 1,460 ticks (four phases: morning / afternoon / evening / night)
- Status: **not executed / not re-probed**

## Prompt-cited source symbol anchors

| Anchor | File | Symbol | Exported | Live caller / occurrence | Evidence class |
|---|---|---|---|---|---|
| `engine/supply-shocks.ts#rationedSupplyQuantity` | yes | yes (line 202) | yes | called by `inputMarketQuote` (`market-input-quote.ts:150`), `placeInputOrder` (`input-market.ts:734`), `revalidateSupplyShockExposure` (`supply-shocks.ts:456`) | source-verified |
| `engine/supply-shocks.ts#supplyShockPriceMultiplier` | yes | yes (line 113) | yes | `inputMarketQuote` (`market-input-quote.ts:83`), `placeInputOrder` (`input-market.ts:751`), `dieselQuoteCentsPerL`, `market-rhythm` | source-verified |
| `engine/input-supplier-standing.ts#withSupplierSettlementStanding` | yes | yes (line 19) | yes | `placeInputOrder` (`input-market.ts:979`) | source-verified |
| `engine/reputation.ts#getInputSupplierReputationScore` | yes | yes (line 372) | yes | `inputMarketQuote` (`market-input-quote.ts:79`), `placeInputOrder` (`input-market.ts:686`) | source-verified |
| `engine/scoring.ts#computeNav` | yes | yes (line 1141) | yes | `request_credit`, `get_credit_status`, observation/results | source-verified |
| `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes (line 90) | yes | `reputationBand` (`reputation.ts:95`) and tests | source-verified |
| `engine/credit.ts#lenderStandingTermFactor` | yes | yes (line 919) | yes | `finance.ts:506`, `lending-night.ts:85`, `get_credit_status` | source-verified |

Additional live path symbols checked:

| Symbol | File | Role | Evidence class |
|---|---|---|---|
| `inputAvailability` (line 176) | `engine/input-market.ts` | scales fillable units by persisted score | source-verified |
| `recordInputSupplierStanding` (line 390) | `engine/reputation.ts` | single writer for supplier standing | source-verified |
| `reputationServiceFeeMultiplier` (line 119) | `engine/reputation.ts` | supplier price multiplier | source-verified |
| `supplierHoldOnRecord` (line 938) | `engine/credit.ts` | hold predicate | source-verified |
| `creditProductAvailable` (line 796) | `engine/credit.ts` | product prerequisite (supplier hold) | source-verified |
| `expireSupplyShocks` (line 99) / `activeSupplyShocks` (line 88) | `engine/supply-shocks.ts` | expiry and active filter | source-verified |
| `advanceSupplyShocks` (line 279) | `engine/supply-shocks.ts` | seeded roll/expiry tick | source-verified |
| `inputMarketQuote` (line 65) | `tools/registry/market-input-quote.ts` | quote authority | source-verified |

## Prompt-cited source files

- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/input-supplier-standing.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/supply-shocks.ts` — present
- `src/farmbench/engine/systems.ts` — present
- `src/farmbench/tools/registry/finance-credit.ts` — present
- `src/farmbench/tools/registry/market-input-quote.ts` — present

## Prompt-cited `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/events-markets.md#Supply shocks and competitors` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `lat.md/finance.md#Credit and debt` | yes |
| `lat.md/machinery-labor.md#Inputs and upkeep` | yes |

## Provider-visible tool trace

| Tool | Registered | Phase | Admission | Handler |
|---|---|---|---|---|
| `get_input_market` | `markets.ts:2530` | `*` | `isAgentAdmitted` true | `marketsToolEntries` → `inputMarketQuote` |
| `order_input` | `inputs.ts:158` | `M/A/E` | true; no domain prerequisite | `placeInputOrder` |
| `cancel_input_order` | `inputs.ts:492` | `M/A/E` | true | `cancelInputOrder` |
| `get_reputation` | `community.ts:428` | `*` | true | `reputationReport` |
| `get_credit_status` | `finance.ts:1333` | `*` | true | `creditProductAvailable` / `creditDecision` |
| `request_credit` | `finance-credit.ts:239` | `M/A/E` | true | `supplierHoldOnRecord`, `creditDecision` |
| `record_returned_payment` | `finance-credit.ts:1427` | `M/A/E` | true | writes hold + rating marker |
| `clear_supplier_hold` | `finance-credit.ts:1524` | `M/A/E` | true | reinstatement gate + clear |

Registration path: `TOOL_REGISTRY` (`tools/registry.ts:882`) → `providerVisibleTools`
(`:1006`) → `availableToolsForState` (`:1092`); args pass through `normalizeToolArgKeys`
(`tools/registry-types.ts:354`) and `validateToolArgs` (`runner/tool-validation.ts:252`).

## Caller chains verified

1. **Standing write:** `order_input` → `placeInputOrder` (`input-market.ts:595,686,979`) →
   `withSupplierSettlementStanding` (`input-supplier-standing.ts:19`) →
   `recordInputSupplierStanding` (`reputation.ts:390`) → `adjustReputation` (`:196`).
   Cancel path: `cancel_input_order` → `cancelInputOrder` (`input-market.ts:395,461`) → −1.
2. **Standing read/effect:** `get_input_market` → `inputMarketQuote`
   (`market-input-quote.ts:79,83,148`) → `getInputSupplierReputationScore` /
   `reputationServiceFeeMultiplier` / `inputAvailability`; `placeInputOrder` at `:686-692`.
3. **Shock roll/expire:** `catalogSystemOptions` (`systems.ts:85`) → `createSupplyShockSystem`
   (`supply-shocks.ts:352`) → `createStandardSystems` (`systems.ts:231`) → `advanceSupplyShocks`
   (`supply-shocks.ts:279`) → `expireSupplyShocks`/`revalidateSupplyShockExposure`.
4. **Shock apply:** `get_input_market` → `inputMarketQuote` (`:83,135,150`);
   `order_input` → `placeInputOrder` (`input-market.ts:727,734,751`).
5. **Hold/clear:** `record_returned_payment` (`finance-credit.ts:1427`) →
   `supplier_hold` marker; `request_credit` (`:375,414`) → `creditDenied/SUPPLIER_HOLD`
   with `enablingTool: clear_supplier_hold` (`:161`); `clear_supplier_hold` (`:1524`) →
   reinstatement fee + `recordSupplierReinstatement` (`lender.ts:1563`).

## Source-derived arithmetic (not a runtime probe)

- `inputAvailability(stock, requested, rep)` = `round(min(stock, requested) * (0.8 + 0.2 * rep))`.
  At neutral score 50 (`rep = 0.5`) this is `0.9 × min(stock, requested)`; at 100 it is 1.0.
- `reputationPriceMultiplier(score) = 0.95 + score/1000`;
  `reputationServiceFeeMultiplier = 2 - reputationPriceMultiplier`, so neutral 50 → 1.0 and
  100 → 0.95.
- `rationedSupplyQuantity({desiredQuantity: D, rationingPct: 75, substitutes: ['manure']})` =
  `D × min(1, 0.75 + 0.50)` = `D` → zero shortfall (SSH-01).

## Evidence-class ledger

| Evidence class | Used in this pass |
|---|---|
| `source-verified` | All findings, stage traces, arithmetic, caller chains |
| `committed-artifact` | Not used to establish current status (prior reports were leads only) |
| `runtime-probed` | None — no operator authorization |
| `historical` | Prior audits referenced only as leads, not as proof |

## Summary

- Prompt anchors checked: 7, missing: 0
- Cited source files checked: 10, missing: 0
- `lat.md` references checked: 7, unresolved: 0
- Provider-visible tools traced: 8
- Runtime probes executed: 0
- Findings: 1 High, 3 Medium, 4 Low

## Remediation verification (2026-12-31)

All commands used a 180s timeout and targeted only the touched test files.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-supplier-standing-shock-hedger-farmer.test.ts` | 9 pass, 0 fail (SSH-01..SSH-08) |
| `timeout 180 bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` | 9 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/v3-finance-wiring.test.ts` | 15 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/input-macro-stockout.test.ts` | 12 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/specialty-input-depth.test.ts` | 10 pass, 0 fail |
| `timeout 180 bunx biome check <13 touched files>` | 0 errors, 8 pre-existing warnings |

Pre-existing unrelated failures seen during spot checks (unchanged by this remediation):
`supply-shock-lifecycle-expiry.test.ts` (2 failures), `finance-credit-chunk24.test.ts` (1),
`enh-input-market-honesty.test.ts` (2), `crossfixes-codes-schema.test.ts` (1). None touch
the symbols changed for SSH-01..SSH-08.

Evidence class: `source-verified` + `runtime-probed` (targeted unit/handler tests only; no
full fixed-seed dispatcher probe was executed).

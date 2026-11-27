# Stage 1 — Identity and terms (`option position`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `get_options` (order ~167, phase `*`), `open_option`, `settle_option`, `roll_forward_contract` (`tools/registry/advanced-systems.ts:167,676,863,997`). |
| Registration | One entry each; `get_options` read-only; schemas via `schemaWithExtraArgs('open_option'/'settle_option','options', {...})`. |
| Handler | `get_options` publishes positions with engine marks, margin and unrealized P&L. |
| Engine | `optionCatalogPremiumCentsPerUnit` catalog floor (`options.ts:48-57`), `quoteOptionPremiumCents` intrinsic + sqrt-time with floor (`:64-115`), default volatility 20 (`:90`), `optionPremiumCentsPerUnit` overload (`:136-161`), `standingPriceFactor` (`:122-128`). |
| Scheduler/Night | `financial-lifecycle.ts#advanceFinancialLifecycles` auto-settles expired positions at the engine mark (`:55-143`). |
| State/invariants | `options.positions` validated in `invariants-advanced-systems.ts`. |
| Observation/alert | Status reports `premiumCentsPerUnit`, margins, marks, days to expiry. |
| Ledger/NAV | Premium/margin post balanced legs at open; settlement posts cash/marketing/margin. |
| Symbols | `options.ts#optionPremiumCentsPerUnit/#quoteOptionPremiumCents/#standingPriceFactor`; `advanced-systems.ts#get_options`. |

**Evidence matrix:** prompt's default volatility 20 and catalog floor — source-verified (`options.ts:90,48-57`); terms state-derived at status — source-verified.

**No finding at this stage.** **Regressions:** positive — a quote at neutral standing equals the catalog floor plus intrinsic/time value; negative — a caller `volatilityPct` cannot create a below-floor premium.

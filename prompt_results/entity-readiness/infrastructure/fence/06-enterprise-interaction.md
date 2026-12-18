# Stage 6 — Interaction with the enterprise it serves

**Stage verdict: Partially functional** — two live reads consume a failed fence and change persisted/economic state (theft loss, NAV); the advertised *general field derate* written from a failed fence has no live consumer (`FN-GENERAL-DERATE-DEAD`).

**Entity:** one `fence`. **Seed / ruleset / opening / horizon:** `fence-audit-140` / `standard` / `standard` / 365 days. All rows **source-verified**.

## Complete trace

| Item | Record |
|---|---|
| Public tool / action | No dedicated "fence service" tool. Interaction is read through `get_infrastructure_status` (`serviceFactor`, `serviceAvailable`), the asset watch (`affects: ['theft']`), and `get_security_status` (`theftExposureFactor`). |
| Registration / availability predicate | Reads are phase `'*'`; the theft consequence runs on the Night finance transfer pass. |
| Handler | `theftNight` (`finance/transfers-night.ts:195–229`) calls `theftDeterrenceFactor(next)`; `theftDeterrenceFactor` (`farm-security.ts:481–523`) multiplies by `theftExposureFactor`; `theftExposureFactor` (`:101–106`) multiplies `1 + theftUpliftForKind` for each kind in `THEFT_UPLIFT_BY_ASSET`. |
| Engine mutation | `THEFT_UPLIFT_BY_ASSET.fence = 0.35` (**committed-artifact**, `:76–78`); `theftUpliftForKind = uplift × (1 − infrastructureKindFactor(state,'fence'))` (`:86–93`). A failed fence yields `infrastructureKindFactor = 0.6` (derate floor `INFRASTRUCTURE_SERVICE_DERATES.fence = 0.6`, `infrastructure-service.ts:152`), uplift `0.35×0.4 = 0.14`, so realized theft loss ×1.14 (subject to the final `[0.05,1]` clamp). `theftNight` posts a once-keyed `losses`/`cash` debit capped at available cash. |
| Scheduler / Night caller | `finance-system.ts#createFinanceSystem` runs `transfersNight` (which calls `theftNight`) in the fixed Night order. |
| Persisted state / invariants | `asset.failed`, `conditionPct`; `securityState` controls/patrols; invariants check infrastructure and security seams. |
| Observation / alert | `observe-views.ts:2892–2893` publishes `theftExposureFactor`/`theftDeterrenceFactor`; `get_security_status` (`operations.ts:921`). |
| Ledger / NAV settlement | **Live:** theft loss changes cash once per event (`postOnceKeyedLedgerEntry`). **Live:** `computeDetailedNav` includes `infrastructureAssetNavValueCents` once in `structures` (`scoring.ts:788–796`); failed fence subtracts `repairCostCents` once. |
| Dead seam | `applyInfrastructureServiceDerates` (`infrastructure-service.ts:242–271`) writes `field.infrastructureServiceFactor` from `fieldInfrastructureServiceFactor` (`:210–233`), which includes the `fence` kind. A whole-source search finds **no reader** of `field.infrastructureServiceFactor`; only the separate `field.drainage.assetServiceFactor` is consumed by `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` (`:194`). **FN-GENERAL-DERATE-DEAD.** |
| Exact source symbols | `theftExposureFactor` (`farm-security.ts:101`), `theftDeterrenceFactor` (`:481`), `THEFT_UPLIFT_BY_ASSET` (`:76`), `transfers-night.ts:211`, `fieldInfrastructureServiceFactor` (`infrastructure-service.ts:210`), `applyInfrastructureServiceDerates` (`:242`). |

## Evidence matrix

| Gate | Status | Evidence class | Source |
|---|---|---|---|
| Exposed | PASS — status/security reads disclose the derate and theft factor | source-verified | `infrastructure.ts:424`, `operations.ts:921` |
| Reachable | PASS — theft path fires on a Night with a seeded theft event | source-verified | `transfers-night.ts:195` |
| Executed | PASS — theft cash posting is once-keyed and consumes the fence uplift | source-verified | `transfers-night.ts:198–229` |
| Effective | **PARTIAL** — theft and NAV change persisted truth; the general per-field derate is written but never read | source-verified | `farm-security.ts:521`, `infrastructure-service.ts:262` |
| Observable / recoverable | PASS — both live consequences are disclosed; repair restores both | source-verified | `observe-views.ts:2892`, `repairInfrastructureAsset` |
| Settled / durable | PASS — theft posts once per event; NAV priced once | source-verified | `postOnceKeyedLedgerEntry`, `scoring.ts:788` |
| Repeatable / economical | Technical PASS; no entity-level economics measured | source-verified | — |

**Note (not a finding):** the `[0.05,1]` clamp in `theftDeterrenceFactor` means the fence uplift only increases realized loss when baseline deterrence is already below 1 (e.g. installed cameras or controls/patrol). On a farm with no deterrence the loss is already the full severity amount, so a failed fence cannot increase it further — coherent, not a defect.

**Finding links:** `FN-GENERAL-DERATE-DEAD` (Medium).

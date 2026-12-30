# Profit

## Scope

Compare watched, neglected, frozen, and under-fed herds through survival, production, cull/sale condition, inventory, cash, and NAV.

## Status

- Evidence class: `source-verified` only (no runtime comparison run)
- Runtime probe: not performed
- Stage gates: **Exposed** ✓, **Reachable** ✓, **Executed** ✓, **Effective** ✓, **Observable** ~, **Settled** ✓, **Repeatable** ~
- Outcome: **not established economically** — the settlement mechanics for survival, production, cull condition and NAV are wired, but no watched-vs-neglected fixed-seed season was executed, so persona profitability is unproven.

## Evidence matrix

| Gate | Surface | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | value reads | `get_nav_breakdown`, `get_herd_status`, `get_welfare_report` | `source-verified` | NAV and per-herd valuation readable |
| Reachable | herd purchase/sale/cull | `buy_livestock`, `cull_livestock`, `manage_livestock sell`, `send_to_processing` | `source-verified` | all registered |
| Executed | production scaling | `livestock.ts#updateLivestock` (`productionSufficiency`) | `source-verified` | milk/eggs scale with real shortfall |
| Executed | cull value | `livestock-breeding.ts#defaultCullPriceCentsPerHead` → `cullValueCents(conditionScore)` | `source-verified` | condition factor applies; BC-03 resolved |
| Executed | welfare gate | `livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `livestock-sale-gate.ts#procedureAdjustedSaleCents` | `source-verified` | welfare/procedure adjustments are live |
| Effective | survival | `livestock-reserves.ts#dailyMortality` + `settleMortality` | `source-verified` | under-fed/frozen herds lose head |
| Effective | inventory/NAV | `scoring.ts#collectRawSums` adds `feedReserveValueCents`; `livestockNavValueCents` prices herds | `source-verified` | reserve feed value is in NAV |
| Settled | ledger | `postLedgerEntry`; `livestockWriteOffEntries`; sale settlement | `source-verified` | once-keyed postings |
| Observable | condition/cover | `get_herd_status`, `get_observation` | `source-verified` | **but** observation tier/cover uses generic thresholds (F-04) |
| Repeatable | season end | `scoreFarmRun` terminal scoring; `isBankrupt` gate | `source-verified` | terminal NAV and outcome computed |

## Complete trace

- **Public surface:** `buy_livestock` (starter feed reserve at nominal 30 c/kg), `manage_livestock feed|water|sell|reserves`, `cull_livestock`, `get_nav_breakdown`, `get_herd_status`, `get_welfare_report`.
- **Registration / availability:** all are provider-visible livestock entries; herd actions require an existing herd; `sell_product` remains available when livestock product lots outlive the herd.
- **Handler / engine mutation:** feed/water change reserves and value; cull removes head and books cull revenue at the engine condition-adjusted price; mortality writes down herd value in the Night tick.
- **Night caller:** `createLivestockSystem` runs reserves, production, mortality and value write-down; `createStandardSystems` places it in the canonical tick order.
- **Persisted state and invariants:** herd `head`, `valueCents`, `feedReserveKg`, `feedReserveValueCents`, `conditionScore`, `conditionScoreHistory`, `waterReserveL`; `assertLivestock` and `assertStateInvariants` validate.
- **Observation/alert:** `reserveAlerts` / `HERD_ATTRITION` / condition-falling alerts warn before losses; `get_observation` nutrition shows cover days and tiers.
- **Ledger/NAV settlement:** `postLedgerEntry` for purchases, sales, culls, thaw/treat/repair and mortality write-offs; `scoring.ts#computeNav` prices herds via `livestockNavValueCents` and adds stored feed value to inventory.
- **Repeatability and economy:** no fixed-seed 365-day comparison was run (no authorisation); therefore survival, cull condition, production and NAV differences between watched/neglected/frozen/under-fed herds are **not** measured.

## Sources of economic advantage (source-verified mechanics, unmeasured)

- Early feed top-up avoids the 0.02 × shortfall death-rate term and keeps `productionSufficiency` at 1.
- Thawing/heating water avoids the 0.035 × shortfall death-rate term and the frozen-water production loss.
- Timely cull at a higher `conditionScore` yields a higher engine cull value (`cullValueCents`).
- Stored feed value is counted in NAV (`feedReserveValueCents`), so feed purchased but not consumed is not a NAV loss; only actual consumption writes it down.
- Forage/winter top-up avoids buying at spot and preserves winter production.

## Findings referenced

- F-04 (High) — economic decisions driven by the observation's generic thresholds can be timed wrong (e.g. dairy cow over-stated cover).
- BC-02 (Medium) — no single readout of worst hunger/thirst tier / affected heads to plan intervention.


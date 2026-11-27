# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional.** Source supports the loop; no fixed-seed 365-day run was executed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick`/`buildObservation`/`postLedgerEntry`/`assertStateInvariants` | `engine/tick.ts:80`, `engine/observe.ts`, `engine/ledger.ts`, `state/invariants.ts:104`, `state/invariants-extra.ts:322` | source-verified |
| Capital 2,500,000¢ + 180,000¢ service + labour charged once | `automation-profiles.ts:68-78`; `automation.ts:388-389`, `:149-192` | source-verified |
| Persisted condition/rule across year boundary | `extendedSystems.automationAssets`, `state.automation.rules` | source-verified |

## Full trace

- **Public tool / exact schema.** Buy→set→Night→service chain registered.
- **Handler / engine mutation.** Real handlers mutate state; no runtime probe.
- **Night caller.** `runTick`.
- **State + invariants.** Assets/rules bounded.
- **Observation / alert.** Status/alerts published.
- **Ledger / NAV.** Capital/service/labour posted once; feed value transferred from inventory to herd.
- **Exact source symbols.** `runNightAutomations` `automation.ts:374`; `automationLabourHoursForState` `automation-assets.ts:345`.
- **Evidence class.** source-verified; **no runtime probe**.

## §3 specific checks

- Standing rule with no executed effect is not profitability: source shows real feed effect when asset/power/feed exist.
- **Economic viability: not verifiable.** Technical support: partially supported (AF-03 observability, AF-04 scoping).

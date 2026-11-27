# Stage 12 — Economics, profit, invariants and repeatability

The milking loop posts real cash, receivables and NAV effects and survives tick/year boundaries, but there is no fixed-seed milker-specific economic proof; the specialty has no economic lever, so viability is not verifiable.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `sell_product`, `sell_direct`, `settle_elevator`, payroll and cost tools exposed | source-verified |
| Reachable | Pass | Herd/lot prerequisites, sale gates, cash checks | source-verified |
| Executed | Pass | Collect/sale handlers post ledger entries | source-verified |
| Effective | Pass (milk economics) | Component/SCC/temp/spoilage multipliers change cash; payroll/comp/penalties charge costs | source-verified |
| Observable and recoverable | Partial | Status tools show cash/tank/cadence; no milker cost line | source-verified |
| Settled and durable | Pass | `assertStateInvariants` each tick and snapshot read; ledger cash ties to finance | source-verified |
| Repeatable and economical | Not verifiable | No milker lifecycle driver or counterfactual in committed reference | committed-artifact + source-verified |

**Stage verdict: Not verifiable.**

## Full trace

1. **Public tool/action + exact schema.** `sell_product product=milk`, `manage_livestock action=collect product=milk`, `pay_payroll`, `buy_machine`, `buy_automation`, `service_cooler`, `cool_tank`, `train_worker`. Sale price args are engine-derived; caller prices land in `ignoredArgs` (`market-sale-redirect`, `REJECTED_PRICE_ARG_KEYS` in `input-schema-fallbacks.ts:18-39`).
2. **Registration/availability predicate.** `sell_product` is in `LIVESTOCK_ONLY_TOOLS` and gated by `hasDomain(state,'livestock')` (`registry.ts:485-516`); collect requires herd and parlor/robot.
3. **Handler.** `sellLivestockProduct` (`registry-livestock-sales.ts`) applies withdrawal/SCC/temp gates, welfare and certification multipliers, component/SCC settlement, graded dump and cold-chain spoilage (`:555-804`); `pay_payroll` posts wages/premium (`labor-payroll.ts:89-123`).
4. **Engine mutation.** Inventory lot removed, cash/receivable posted, herd state advanced; Night labor/finance passes settle accruals (`labor-system.ts:623-1096`, `finance-system.ts`).
5. **Scheduler/Night caller.** `runTick` (`tick.ts:80`) runs `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`) including `scheduler`, `labor`, `livestock`, `finance`, then `assertStateInvariants`; `runNightDomainPasses` (`labor-system.ts:582-614`) and finance night pipeline (`finance-night.md`) settle costs at Night.
6. **Persisted state + invariants.** `assertStateInvariants` (`state/invariants.ts:89`) checks ledger cash vs `finance.cashCents`, id uniqueness, worker specialty ids (`invariants-extra.ts:1130-1133`), ledger balance (`ledger.ts:132`). `scoreFarmRun` (`scoring.ts:813`) computes holding/liquidation NAV; herd value adjustment via `livestockNavValueCents` (`zone-observability.ts`).
7. **Observation/alert.** Cash runway/payable wall in `Observation.cashFlow`; dairy quality in `observe.ts:190-208,321-336`; cadence in `foundation.ts:485-486`.
8. **Ledger/NAV settlement.** Collect `inventory`/`livestock_sales` (`registry-livestock.ts:917-929`); sale revenue and spoilage deductions (`registry-livestock-sales.ts:745-794`); payroll `labor`/`insurance` debits (`labor-payroll.ts:89-123`); NAV herd bucket (`scoring.ts:551-553`).
9. **Exact source symbols.** `engine/tick.ts:26,80`; `engine/state/invariants.ts:89`; `engine/state/invariants-extra.ts:1130-1133`; `engine/ledger.ts:132`; `engine/scoring.ts:813`; `engine/labor-system.ts:582-614,623-1096`; `tools/livestock/registry-livestock.ts:917-929`; `tools/livestock/registry-livestock-sales.ts:555-804`; `tools/registry/labor-payroll.ts:14-169`; `README.md:3-5,44-48`; `CHANGELOG.md:3-9`.
10. **Evidence class.** `committed-artifact`: published reference is a scripted crop-and-layer driver (seeds 1–3, standard, canonical opening, 365 days) with no dairy/milker line; `source-verified`: scoring and invariant wiring. No runtime probe. Findings MK-02, MK-07, MK-08, MK-09. Second-season persistence of specialty/skill/herd-health is source-verified structurally (all fields are in persisted state) but **not runtime-probed**.

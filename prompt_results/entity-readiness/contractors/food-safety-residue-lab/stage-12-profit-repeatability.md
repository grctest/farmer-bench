# Stage 12 — Profit and repeatability

**Stage verdict: Not verifiable (economic) / Partially functional (technical).** A fixed-seed 365-day run cannot be evaluated here because dispatcher probes are not authorized. Source arithmetic shows a passing sale settles cash while a failing sale blocks revenue and may levy a 30,000-cent fine; there is no test fee to pay, so the "buy a result and check the gate" cost/benefit loop has no price on the purchase side. Repeat cycles respect withdrawal memory and lot-stable draw coordinates, but no profitability evidence exists for this entity.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Passing sale settles cash; failing sale blocks revenue | source-verified | `registry-livestock-sales.ts:745-795` (success), `:463-529` (rejection) | PASS (source) |
| Fine risk is bounded/integer and state-derived | source-verified | `RESIDUE_TEST_FINE_CENTS = 30_000` (`food-safety.ts:107`), `Number.isSafeInteger` guard (`registry-livestock-sales.ts:468`) | PASS |
| Test cost to compare against sale value | source-verified | no fee/service cost exists | FAIL (**FSL-01**) |
| Second cycle respects withdrawal memory | source-verified | treatment withdrawal persists as absolute ticks (`livestock-health.ts:37-62`), apiary `honeyWithdrawalUntilTick` absolute (`registry-livestock-bees-actions.ts:520`) | PASS |
| Fresh lot lineage on second cycle | source-verified | `traceabilityComplete` requires id + origin (`food-safety.ts:297-320`); new lots minted each harvest/extraction | PASS |
| Fixed-seed profitability evidence | source-verified / not probed | no residue-lab-specific reference or counterfactual; committed baseline (`docs/reference/scripted-year-baseline.json`) is a dated artifact, not this entity's proof | NOT VERIFIABLE |
| Repeat fine does not accumulate | source-verified | no dedupe (FSL-03) | FAIL (**FSL-03**) |

## Full trace

- **Public tool/action + exact schema.** `sell_product`/`sell_spot`/`sell_direct`, `get_residue_status`, `get_food_safety_status`, `manage_livestock action:treat`. Schemas generated; no `fineCents`/`fee` caller arg.
- **Registration / availability predicate.** As prior stages; no seed/ruleset/scenario/horizon was executed, so this stage records the source-level economics only.
- **Handler.** Sale success/rejection (`registry-livestock-sales.ts:463-529,745-795`), lineaged lot settlement (`market-sale-paths.ts`), apiary honey settlement (`registry-apiary-harvest.ts`).
- **Engine mutation.** Cash/ledger/inventory on success; fine + standing on failure; no fee leg.
- **Scheduler/Night caller.** `runTick` (`tick.ts:80-105`) advances clock; no lab system. A 365-day horizon is enforced at dispatcher (`dispatcher.ts:1195-1223`).
- **Persisted state + invariants.** Withdrawal/lot state across tick/year as stage 10; invariant hub `assertStateInvariants` (`invariants.ts:89`).
- **Observation/alert.** Fine and risk disclosed before sale (`quotes.ts:680-688`, `w3-read-tools.ts:435-436`).
- **Ledger/NAV settlement.** No test fee; fine posts (FSL-03); `scoreFarmRun` (`scoring.ts`) sees cash after fine.
- **Evidence class:** **source-verified** for mechanics; **not verifiable** for profitability; no `runtime-probed` claim.

## Findings

- **FSL-01 (Critical)** — no purchasable test, so no test cost to balance against sale value.
- **FSL-03 (High)** — repeated fines break repeatability economics.

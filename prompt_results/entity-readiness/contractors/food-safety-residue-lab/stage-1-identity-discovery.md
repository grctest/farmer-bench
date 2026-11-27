# Stage 1 — Identity, service ID and discovery

**Stage verdict: Partially functional.** `residueTestRequired` and `residueTestOutcome` are single-sourced engine functions with no shadow registration, and the fee/fine are discoverable; but neither is an agent-facing tool. The "service" is an automatic buyer-side draw at sale, so the defining action of *buying* a residue result cannot be invoked.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Test requirement is one engine predicate, admits product id | source-verified | `src/farmbench/engine/food-safety.ts:42-46` (`residueTestRequired`, `RESIDUE_TESTED_PRODUCTS:14-25`) | PASS |
| Outcome consumes seed/product/lot/withdrawal/traceable/persisted | source-verified | `src/farmbench/engine/food-safety.ts:119-188` (`residueTestOutcome`) | PASS (engine) |
| `residueTestRequired` / `residueTestOutcome` exported once through registry + `exportToolSchemas` | source-verified | Public library re-exports only: `src/farmbench/public/engine.ts:763-764`, `src/farmbench/public/engine-operations.ts:46-47`; no tool entry declares these names (grep across `src/farmbench/tools/**`) | **FAIL (FSL-01)** |
| Provider-visible residue-lab tools exist | source-verified | `get_food_safety_status` (`registry/w3-read-tools.ts:358`), `get_residue_status` (`registry/quotes.ts:648`), `milk_test` (`registry/observability.ts:675`) — all **read-only** | PARTIAL |
| Fine discoverable before committing | source-verified | `registry/w3-read-tools.ts:436` (`residueTestFineCents: RESIDUE_TEST_FINE_CENTS`); `registry/quotes.ts:686` (`outcome` incl. `fineCents`) | PASS |
| Fee discoverable before committing | source-verified | No fee constant, no fee tool, no fee field in any readout (grep: no `residueTestFee`) | **FAIL (FSL-01)** |
| No shadow registration lets caller self-certify a negative result | source-verified | Duplicate-name guard `tools/registry.ts:431-441`; no caller-supplied outcome arg in sale handlers | PASS |

## Full trace

- **Public tool/action + exact schema.** No tool named `residueTestRequired`/`residueTestOutcome`/`food_safety_residue_lab` exists. The nearest agent tools are `get_food_safety_status` (domain `observe`, action `get_food_safety_status`, phase `*`, `readOnly: true`, `registry/w3-read-tools.ts:355-443`) and `get_residue_status` (domain `observe`, action `get_residue_status`, phase `*`, `readOnly: true`, `registry/quotes.ts:645-692`). Both use generated closed fallback schemas (`tools/registry.ts:392-402`; keys merged from `input-schema-fallbacks.ts:422-499`, which include `productId`/`lotId`) because neither has a per-tool entry in `input-schema-fallbacks.json`. No `testKind`/sample-kind argument exists. `milk_test` (`registry/observability.ts:672-772`, domain `livestock`, phase `*`) admits `herdId`/`cursor`/`limit`.
- **Registration / availability predicate.** `TOOL_REGISTRY` assembled from ordered entries (`tools/registry.ts:113-193,380-429`); `w3ReadToolEntries` folded into `observabilityToolEntries` (`registry/observability.ts:1443`), `quotesToolEntries` at `registry/quotes.ts:1037-1049`. Uniqueness asserted at `registry.ts:431-441`. `providerVisibleTools` filters placeholders only (`registry.ts:520-522`); all three read tools visible. `availableToolsForState` filters phase/`available`/`prerequisite` and the livestock-only set (`registry.ts:498-517`); none of the read tools is gated by herd existence.
- **Handler.** `foodSafetyStatusTool.invoke` (`w3-read-tools.ts:365-441`) reads withdrawal, lineage, hold and apiary block; `getResidueStatus.invoke` (`quotes.ts:655-689`) calls `residueTestAcrossLots`; `milkTest.invoke` (`observability.ts:681-769`) returns quality data. No handler runs a test as a purchasable service.
- **Engine mutation.** None at this stage (read-only tools). The actual test is computed in `residueTestOutcome` (`food-safety.ts:119`) and invoked only from sale handlers.
- **Scheduler/Night caller.** None for discovery; residue has no dedicated tick system (`engine/tick.ts:26-43` canonical order contains no residue/lab slot).
- **Persisted state + invariants.** Discovery reads `state.inventory`, `state.livestock`, `state.apiary`; no mutation. `residueTestResult` is not a declared `InventoryLotState` field (`engine/state/storage-state.ts:27-59`) and is not validated by `assertStateInvariants` (`engine/state/invariants.ts:89`).
- **Observation/alert.** `buildObservation` points at `get_food_safety_status` as enabling tool (`engine/observe.ts:207,364`); withdrawal alerts (`engine/observe-alerts.ts:1278-1281`); honey block in credentials slice (`engine/observe-views.ts:703-706`). No opportunity names a test tool (`profit-opportunities.ts` grep: no residue tool).
- **Ledger/NAV settlement.** None for discovery; fine constant is `RESIDUE_TEST_FINE_CENTS = 30_000` (`food-safety.ts:107`, integer, rule-owned). No fee exists.
- **Evidence class:** all claims **source-verified**; no runtime probe; seed/ruleset/scenario/horizon as recorded in `README.md`.

## Findings

- **FSL-01 (Critical)** — the advertised residue-lab service has no agent-invocable test tool. See `findings-and-fixes.md`.

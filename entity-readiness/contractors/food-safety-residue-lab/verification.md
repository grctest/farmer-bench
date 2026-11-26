# Verification — food-safety residue lab

Method: source-first audit of current `src/` with `lat locate`/direct reads of the required current `lat.md/*.md` map (non-test), root `README.md`, `CHANGELOG.md`; no `plans/`/`deferred/` status. Prior audits were consulted **only after** source findings, solely to preserve IDs/probes; their status claims are `historical` and were not adopted.

**No dispatcher probe was run** (not authorized); no `bun test`, no full check chain, no live provider. Every material claim below is **source-verified**; runtime behavior is **not re-probed**. No committed artifact is treated as proof of today's runtime. Seed / ruleset / scenario / horizon are as recorded in `README.md` (no seed executed).

## Gate verification (§3 seven gates)

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | **FAIL** | No `residueTestRequired`/`residueTestOutcome`/lab tool in `TOOL_REGISTRY` (`tools/registry.ts:113-193,380-429`); library-only exports (`public/engine.ts:763-764`). Read tools `get_food_safety_status`/`get_residue_status`/`milk_test` are single-registered, provider-visible, generated closed schemas (`registry.ts:431-441,520-522,392-402`), but admit no `testKind`/`fee` (FSL-01, FSL-05). |
| Reachable | PARTIAL | Read tools phase `*`, no hidden prerequisites (`registry.ts:498-517`); sale tools livestock-gated (`:493`). No test service to reach; withdrawal/lineage states are state-derived, not caller-forged. |
| Executed | PARTIAL | Dispatcher validates/normalizes/invokes (`runner/tool-validation.ts:39`; `tools/registry-types.ts:276`; `runner/dispatcher.ts:1169,1385-1389`); sale handlers mutate synchronously. No lab work order or Night caller exists; hook is a draw inside handlers. |
| Effective | **FAIL (partial)** | Gates block real cash/inventory on failure (`registry-livestock-sales.ts:463-529`), but multi-lot sales bypass the aggregate result (FSL-02), preview mismatches gate (FSL-04), apiary chemical residue not blocked (FSL-06), raw lineage probabilistic (FSL-07). |
| Observable & recoverable | PARTIAL | `get_food_safety_status`/`get_residue_status` disclose requirement, fine, risk, holds and enabling tools (`w3-read-tools.ts:375-436`; `quotes.ts:680-688`); specific rejection codes; but `milk_test` omits advertised residue (FSL-05), no test-cancel/disposal tool (FSL-01), blocked sale retry re-fines (FSL-03). |
| Settled & durable | PARTIAL | Fine posts as balanced `fines`/`cash` entry (`registry-livestock-sales.ts:471-490`), cash recomputed from ledger (`:491-501`), blocked lots excluded from receivables; `runTick` checks invariants (`tick.ts:102-104`). Fine not once-only (FSL-03); residue result seam unvalidated (FSL-09). |
| Repeatable & economical | **NOT VERIFIABLE** | Withdrawal/lot-stable draw supports repeat cycles (`food-safety.ts:147-162`, `livestock-health.ts:37-62`), but no test cost to compare (FSL-01), repeated fines accumulate (FSL-03), and no fixed-seed 365-day probe was authorized. Committed reference is dated, not proof for this entity. |

## Trace completeness (per §4)

| Required leg | Resolved owner | Evidence class |
|---|---|---|
| `TOOL_REGISTRY` / `exportToolSchemas` / `providerVisibleTools` / `availableToolsForState` | `tools/registry.ts:380,586,520-522,498-517`; uniqueness `:431-441` | source-verified |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | `runner/tool-validation.ts:39`; `tools/registry-types.ts:206,276`; `runner/dispatcher.ts:775-792,1169,1385-1389` | source-verified |
| Handler (read) | `tools/registry/w3-read-tools.ts:355-443`; `tools/registry/quotes.ts:645-692`; `tools/registry/observability.ts:672-772` | source-verified |
| Handler (sale) | `tools/livestock/registry-livestock-sales.ts:258-1416`; `tools/registry/markets.ts:613-655`; `tools/livestock/registry-apiary-harvest.ts:35-51`; `engine/community.ts:214-249` | source-verified |
| Engine mutation / outcome | `engine/food-safety.ts:42,54,70,119,220,272,297,329,397`; `engine/livestock-sale-gate.ts:109,236` | source-verified |
| Treatment / withdrawal writer | `engine/livestock-health.ts:37-79`; `engine/livestock-husbandry.ts:774-831,859-1023`; `tools/livestock/registry-livestock-bees-actions.ts:518-588`; `engine/herd-health-programme.ts:224` | source-verified |
| Scheduler / Night | `engine/tick.ts:26-43,80-105`; no residue system; `engine/finance-system.ts` Night passes have no residue leg | source-verified |
| Observation / alert | `engine/observe.ts:207,364`; `engine/observe-alerts.ts:1278-1281`; `engine/observe-views.ts:703-706,1750-1752` | source-verified |
| Ledger / scoring | `engine/ledger.ts#postLedgerEntry`; `tools/livestock/registry-livestock-sales.ts:471-501`; `engine/scoring.ts:406-425`; `engine/verification.ts:543-575` | source-verified |
| Invariants | `engine/state/invariants.ts:89,807,892-894`; `engine/state/invariants-livestock.ts:324-326,355-395`; `engine/state/storage-state.ts:27-59` | source-verified |
| Pricing / fine constants | `engine/food-safety.ts:107,109-113`; `engine/compliance.ts:752,770,814`; `engine/calibrated-livestock.ts:400-431` | source-verified |
| Standing | `engine/buyer-standing.ts:42-91`; `engine/livestock-processing.ts:186-198,756-770`; `tools/livestock/registry-livestock-depth.ts:360` | source-verified |

Callers were checked for `residueTestRequired`, `residueTestOutcome`, `residueTestAcrossLots`, `withPersistedResidueResults`, `herdWithdrawalActive`, `matchingWithdrawalActive`, `traceabilityComplete`, `traceabilityLotId`, `apiarySaleBlocked`, `honeyTradeBlocked`, `lotHoldActive`, `RESIDUE_TEST_FINE_CENTS`, `ANTIBIOTIC_WITHDRAWAL_DAYS`, `injectableWithdrawalDays`, `medicatedFeedWithdrawalDays`, `milkDiscardHours`, `chemicalResidueViolation`, `auctionSpreadFractionForState`, and `recordVerificationOutcome` (grep across `src/`). Unwired/advisory helpers are reported as such (`calibrated-livestock.ts` helpers re-exported with no live consumer; `traceabilityCreditCents` is verification-driven, not residue-driven), not as live loops.

## Verdicts (restated)

- Overall: **Partially functional**
- Technical support: **Partially functional** — sale-time gates consume real state, but no test service, multi-lot bypass, preview mismatch and non-idempotent fine (FSL-01/02/03/04).
- Economic: **Partially functional** — fine and standing consequences are live, but no test fee, no residue-specific NAV, and no fixed-seed profitability evidence; viability as a service is not established.

## Limits

- No fixed-seed dispatcher probe was authorized, so no runtime success/failure is claimed (prompt §2/§6). `runtime-probed` is absent from every evidence matrix.
- Source arithmetic establishes wiring and inconsistencies, but cannot demonstrate a dispatcher path succeeding or a 365-day terminal state.
- Seed / ruleset / opening scenario / horizon recorded in `README.md`; published reference profitability was not used to infer this entity's value.
- Prior-audit content is `historical`; only IDs/probes were preserved, and only where current source supports them.

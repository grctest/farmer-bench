# Verification record: feed disaster aid

## What was checked and how

- **Method:** source-first static audit of the current tree. Design docs read first (`lat.md/information-programs.md`, `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, the implementation-map docs `lat.md/tool-catalog.md`/`lat.md/tool-plumbing.md`/`lat.md/tools.md`, plus other non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`). Then the live tool/engine/Night path was traced from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `normalizeToolArgKeys`/`validateToolArgs`, `invokeTool`, handler → engine mutation → Night settlement → observation → ledger/invariants.
- **No tests or runtime probes:** no `bun test`, no full check chain, no CI check, no live model/provider call. A fixed-seed dispatcher probe was **not authorized** and was **not run**; runtime behavior was **not re-probed**. A source-only audit can establish a defect or an impossibility but cannot claim a dispatcher path succeeds.
- **Evidence frame (recorded, not executed):** seed **3**, `standard` ruleset, default opening scenario, **365-day horizon / 4 phases per day**. Chosen so the audit does not lean on seed-1 or generic reference profitability; no profit/NAV figure is produced.
- **Labels used:** **source-verified** for every current material claim; **historical** for the prior report's caveats, re-derived rather than trusted; no **runtime-probed** or **committed-artifact** claim.

## Source files inspected (current tree)

| Area | Files / symbols |
|---|---|
| Design docs | `lat.md/information-programs.md#Programs`, `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`, `lat.md/compliance-trade.md#Compliance filings`, `lat.md/finance-night.md#Transfers and compliance`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/events-markets.md`, `lat.md/error-model.md`, `README.md`, `CHANGELOG.md` |
| Engine authority | `src/farmbench/engine/disaster-aid.ts` — constants `:23-59`, `recordAidFiling` `:91-130`, `farmAcreageForAid` `:133-141`, `eventCoversLossDay` `:143-166`, `disasterRecoveryKey` `:178-184`, `disasterRecoveryPaidCents` `:222-234`, `disasterRecoveryCapCents` `:236-238`, `aidRequiredDocuments` `:240-245`, `disasterAidStatus` `:272-339`, `evaluateDisasterAid` `:379-548` |
| Observation | `src/farmbench/engine/disaster-recovery-view.ts#disasterRecoveryView` `:136-314`; `src/farmbench/engine/observe-views.ts#projectExternalities` `:2130`, `disaster` `:2152`, `#buildObservationContext` `:4494-4499` |
| Tools | `src/farmbench/tools/registry/programs.ts#DISASTER_PROGRAMS.feed_disaster` `:96-108`, `apply_grant` redirect `:545-561`, `#close_program_documents` `:1852-1866`; `src/farmbench/tools/registry/disaster-aid.ts#disasterProgramPrerequisites` `:45-70`, `#disasterAidDedupeKey` `:73-78`, `#disasterAidToolEntries` `:81-335`; `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` `:2167-2257`; `src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus` `:912-945`; `src/farmbench/tools/registry/observe.ts#get_programs` `:1304-1413` |
| Registry / dispatcher | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` `:844-905`, duplicate-name guard `:908-914`, `#providerVisibleTools` `:968-970`, `#availableToolsForState` `:1054-1074`, `#exportToolSchemas` `:1157-1171`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` `:354`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` (invoked at `dispatcher.ts:1362`); `src/farmbench/runner/dispatcher.ts#invokeTool` `:1361-1362` |
| Night / stacking | `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight` `:260-304`; `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents` `:141-175`; `src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet` `:101-114`; `src/farmbench/engine/insurance-engine.ts#cropPolicyActiveFor` `:36-54`; `src/farmbench/tools/registry/insurance.ts` cancel `:227` |

## Cross-checks performed

- Confirmed exactly one `feed_disaster` program definition and one `claim_disaster_aid` / one `file_disaster_aid_documents` registration by grep over `src/farmbench/`; duplicate tool names throw at registry construction (`registry.ts:908-914`).
- Confirmed rate/pool single-sourcing by searching all numeric literals: no second hardcoded 12,000c/acre or 3,000,000c feed pool; the other `3_000_000` in `programs.ts:165` is CSP's pool.
- Re-derived all prior caveats FD-01..FD-07 against current symbols (see `findings-and-fixes.md` → **Resolved since prior audit**).
- Derived the payment formula and pool-exhaustion bound **statically** from `disaster-aid.ts:517-524` and the constants; this is source-derived arithmetic, not a run result.

## Limits

- No 365-day run was executed, so repeatability across two events/seasons, cash-at-due-day behavior, NAV effect and profitability are not demonstrated.
- The dispatcher path was traced by symbol only; no fixed-seed call was admitted or observed.
- Committed artifacts (golden shards, reference-year baselines) were not consulted as proof of current behavior and no artifact was regenerated.
- Only the `feed_disaster` entity and its direct stacking/recovery dependencies were audited; other programs were left out of scope.

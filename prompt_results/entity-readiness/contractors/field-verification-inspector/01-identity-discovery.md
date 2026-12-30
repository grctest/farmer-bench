# 01 — Identity, service ID and discovery

**Stage verdict: Partial.** `verify_field` and `verify_ecosystem_credits` are exposed once each through the registry and `exportToolSchemas`, all eight check kinds are admitted, and both tools are reachable. Discovery of the check-kind list is through the `verify_field` description and enum only; there is no dedicated check-kind read tool, and the exported schema carries one dead `anyOf` branch (FVI-14).

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `verify_field` once in `schedulerToolEntries` (`tools/registry/scheduler.ts`); `verify_ecosystem_credits` once in `advancedSystemsToolEntries` (`tools/registry/advanced-systems.ts`); duplicate names throw in `TOOL_REGISTRY`; both exported by `exportToolSchemas` (`tools/registry.ts`) | source-verified |
| Exposed (schema) | Partial | `VERIFY_CHECK_KINDS` (8) in `foundation-seams.ts`; static `exportToolSchemas()` output shows `check_kind` and `check` enums with all eight; `checkKind` dropped by `canonicalArgKeys`; dead `anyOf` requires undeclared `workOrderId` | source-verified |
| Reachable | Pass | `verify_field` domain `scheduler`, phase `M/A/E`, no `prerequisite`/`available` (`availableToolsForState`); `verify_ecosystem_credits` phase `*`, no prerequisite; `verify_field` requires a complete prior work order (normal season path); `verify_ecosystem_credits` requires an enrolled record, reachable via `enroll_ecosystem_market` + bound `file_log_entry` | source-verified |
| Executed | Pass | Dispatcher routes by registry name → `schedulerToolEntries`/`advancedSystemsToolEntries` handlers; schema validation admits the eight enum values | source-verified (no runtime probe) |
| Effective | Pass | Handler writes `extendedSystems.verification.outcomes` and `ecosystemMarkets.records` via `recordVerificationOutcome`/`verifyEcosystemCreditsFromState` | source-verified |
| Observable | Partial | `get_verification_status` and `get_ecosystem_markets` are read-only; check-kind list appears only in the `verify_field` description/schema | source-verified |
| Recoverable | Pass | Specific codes for unknown/incomplete work order, unknown zone, unknown machine, bad check kind; schema validation rejects unknown properties | source-verified |
| Settled and durable | N/A | Settlement is covered in [10-settlement-nav.md](10-settlement-nav.md) | source-verified |
| Repeatable and economical | Partial | Discovery is sufficient, but the clean-audit credit cannot be reached (FVI-01) | source-verified |

## Trace

- **Public tool/action and schema.** `verify_field` (`domain: scheduler`, `action: verify`, `phase: M/A/E`, `additionalProperties: false`). Properties expose `id`, `work_order_id`, `orderId`, `check_kind`, `check`, `zone_id`, `machine_id`, `operator`, `operator_id`, `instructionText`, `ration_components_fed`, `ration_components_expected`, `grain_moisture_pct`, `dry_run`; `anyOf` requires one work-order id spelling. `check_kind`/`check` enums equal all eight `VERIFY_CHECK_KINDS`. `verify_ecosystem_credits` (`domain: ecosystem_markets`, `action: verify`, `phase: *`, `required: [recordId]`) exposes `recordId`, `field_id`, `loggedActions`, `practice`.
- **Registration and availability.** Registered once each. `TOOL_REGISTRY` is constructed in `tools/registry.ts` and throws on duplicate names; `providerVisibleTools()` admits both because neither is placeholder or `agentSafe: false`. `availableToolsForState` filters only on phase, `tool.available`, `tool.prerequisite`, the `hire_contractor` labour policy and the livestock-only set — none applies to these tools, so a crop-only opening still sees both in the correct phase.
- **Handler.** `verify_field` → `schedulerToolEntries` handler; `verify_ecosystem_credits` → `advancedSystemsToolEntries` handler.
- **Engine mutation.** `recordVerificationOutcome` appends a bounded `VerificationRecord` to `extendedSystems.verification.outcomes`; `verifyEcosystemCreditsFromState` updates one `ecosystemMarkets.records` row and, on success, issues credits/quote.
- **Scheduler/Night caller.** `verify_field` is synchronous; it creates a completed verify work order in `state.workOrders` and is not a tick system. `verify_ecosystem_credits` is synchronous; Night settlement consumes verified records.
- **Persisted state and invariants.** `assertVerificationState` validates `extendedSystems.verification` (check kind in set, integer rework, bounded dates, unique keys) and the credit-vs-gate agreement; invariants run after every mutation in `dispatcher.ts`.
- **Observation/alert.** `get_verification_status` (`recordsToolEntries`) returns `checks`, `issues`, `missingRecords`, `reworkHours`, `last`, coverage, chain duties, `auditReady`, `cleanAuditCreditCents`, `unmetPrerequisites`. `get_ecosystem_markets` returns records and NAV.
- **Ledger/NAV settlement.** Only the clean-audit credit path posts a ledger entry (`recordVerificationOutcome`); ecosystem credits settle through `settle_ecosystem_credits`.
- **Findings.** FVI-01 (unreachable credit), FVI-05 (dead calibration check), FVI-13 (docs undercount), FVI-14 (schema dead branch/ignored readings), FVI-15 (standalone requires prior order).
- **Runtime status.** Not re-probed.

# Stage 3 - Rule setup and enabling tools

**Verdict: Partially functional.** Rules store and bind correctly, but the enabling-tool guidance and the discoverability of `assetId` are incomplete (AF-L1, AF-M3).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Rule kinds published | Pass | source-verified | `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (374-381) includes `auto_feeder`; `automationRuleAssets()` derives the same set from profiles (`automation-assets.ts:764-782`) |
| `set_automation` accepts the kind | Pass | source-verified | `src/farmbench/tools/registry/operations.ts:415-421` rejects unknown kinds with the allowed list |
| Feeder rule must name a herd | Pass | source-verified | operations.ts:455-461 (`auto_feeder must bind one herd`) |
| Herd must exist | Pass | source-verified | operations.ts:449-454 -> `UNKNOWN_ID` |
| Exact asset binding validated | Pass | source-verified | operations.ts:462-484: asset must exist, its profile `ruleKind` must equal the rule kind, and a feeder's `linkedId` must equal the rule herd; one enabled rule per asset (485-497) |
| Unbound rule reported as intent | Pass | source-verified | `src/farmbench/engine/automation.ts#runNightAutomations` pushes `{applied:false, reason:'no_execution_seam'}` and an `AUTOMATION_RULE_ADVISORY` notice (694-711) |
| Agent told the exact enabling tool | **Partial** | source-verified | advisory notice has no `enablingTool` field (automation.ts:702-710); the message says "Buy and service ... with buy_automation" even when a worn asset exists and `buy_automation` would refuse `ALREADY_INSTALLED` |
| `assetId` discoverable | **Partial** | source-verified | the advisory says "Call set_automation with assetId and a distinct ruleId", but `assetId` is dropped from the provider schema by `mutationToolArgKeys` (registry.ts:347-368); it is accepted by the broad validation schema |
| Rule persisted | Pass | source-verified | `automation: { rules }` written to state (operations.ts:513-520); validated by `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation` (bounded list, unique ids, known kind, boolean enabled, valid date, bounded trigger) |

## Trace

`set_automation` -> `AUTOMATION_RULE_KINDS` check -> herd/field existence -> feeder herd requirement -> optional `assetId` checks -> conflict check -> upsert by rule id (`AUTO-<kind>` when none supplied). At Night, `assetForRule` (`automation-assets.ts:372-396`) resolves the rule to a serviced asset by exact `assetId`, then exact `linkedId`, then a single unscoped asset; `boundAssetIdsForRules` (405-421) makes the rule layer authoritative.

## Defects

- **AF-L1 (Low):** no `enablingTool` on the advisory; buy/service conflated; on a herd mismatch the suggested `assetId` binding is rejected by `set_automation` (operations.ts:478-484) instead of suggesting `herdId` correction.
- **AF-M3 (Medium):** `assetId` is not in the provider schema (same root cause as stage 2).

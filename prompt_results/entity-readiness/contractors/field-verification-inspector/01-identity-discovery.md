# Stage 1 — Identity, service ID and discovery

**Verdict: Pass.** Both tools are exposed exactly once, provider-visible, and the schema admits all eight check kinds before filing.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `verify_field` registered once, phase `M/A/E`, domain `scheduler` | `src/farmbench/tools/registry/scheduler.ts:617-620` (`order: 16`, `name: 'verify_field'`) | source-verified |
| `verify_ecosystem_credits` registered once, phase `*`, domain `ecosystem_markets` | `src/farmbench/tools/registry/advanced-systems.ts:2195-2215`, included at `:3098` | source-verified |
| Duplicate registration fails at module load | `src/farmbench/tools/registry.ts#TOOL_BY_NAME:908-917` | source-verified |
| Provider visibility + schema export share one admission authority | `registry.ts#providerVisibleTools:968-970`, `#exportToolSchemas:1157-1171` | source-verified |
| Eight check kinds admitted through three aliases | `foundation-seams.ts#VERIFY_CHECK_KINDS:60-69`; `scheduler.ts:631-641` | source-verified |
| Standalone kinds named in schema/description | `scheduler.ts:624-625`, `verification.ts#VERIFY_CHECK_OPERATIONS:34-43` | source-verified |
| Discovery of valid kinds on error | `scheduler.ts:713-722` (`VALIDATION_ERROR` with `validCheckKinds`) | source-verified |

## Complete trace

- **Public tool/action & schema:** `verify_field` (`action: 'verify'`), hand-written closed `inputSchema`, `additionalProperties: false`, required work-order alternative via `WORK_ORDER_ID_ANY_OF` (`scheduler.ts:626-659`). `checkKind`/`check_kind`/`check` each `enum: [...VERIFY_CHECK_KINDS]` = `dig_check, coverage_check, loss_check, stand_count, spray_card, feed_audit, bin_probe, calibration_check`. `verify_ecosystem_credits` (`action: 'verify'`), required `recordId`, optional `fieldId`/`field_id`/`loggedActions`/`practice` (`advanced-systems.ts:2204-2215`).
- **Registration & availability predicate:** central `TOOL_REGISTRY` sorts ordered domain entries (`registry.ts:844-905`); `TOOL_BY_NAME` throws on duplicates (`:908-917`); `providerVisibleTools` filters `placeholder`/`agentSafe` (`:962-970`); neither tool declares `available` or `prerequisite`, so `availableToolsForState` returns them in their declared phases (`:1054-1088`).
- **Handler:** `scheduler.ts:660-1170`; `advanced-systems.ts:2216-2290`.
- **Engine mutation / scheduler / Night:** see stages 5, 10; no Night caller for the tools themselves.
- **Persisted state & invariants:** `extendedSystems.verification` (`verification.ts:669-681`), validated by `invariants-extra.ts#assertVerificationState:2185-2224` via hub `invariants.ts:160`.
- **Observation / alert:** `get_verification_status` (`records.ts:79-116`) and chain/get tools; **no `buildObservation` slice (VER-M2)**.
- **Ledger / NAV:** credit and downstream postings at `verification.ts:805-817`, `scheduler.ts:1031-1047, 1082-1098`; count in scoring at `scoring.ts:689-707`.
- **Evidence class:** all source-verified; runtime provider schema emission not re-probed.

## Findings

- VER-M2 (Medium): outcomes absent from `buildObservation` — see findings-and-fixes.md.
- VER-L2 (Low): docs describe only six check kinds — see findings-and-fixes.md.

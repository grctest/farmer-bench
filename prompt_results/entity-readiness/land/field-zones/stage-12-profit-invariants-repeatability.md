# Stage 12 — Profit, invariants and repeatability (source-only)

**Verdict: Not verifiable** [source-verified structural support; no runtime/economic evidence].

Per the operator constraint, no `bun test`, check chain, model provider, or fixed-seed dispatcher probe was run. Source-only evidence can establish structural support and guard-path behavior but cannot prove a 365-day `realism_v1` season reaches terminal state, that two seasons persist zone soils/histories, or that the zoned field is economically profitable. The prompt explicitly requires technical support and economics to be reported separately; neither a generic reference profit nor one seed establishes entity profitability.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Zone bounds survive every tick | `assertStateInvariants:127` → `assertAdvancedSystemsState:212` → `assertRealismContracts:332-413` (1–6, ids, 0–200, acres ≤ field+0.01) | source-verified | structurally supported |
| Zone-history bounds survive ticks/years | `invariants-extra.ts#assertHistoryAndGradedLots:2318-2376` (cap 4, order, dedup) | source-verified | structurally supported |
| Idempotency and call-id conflict | `dispatcher.ts#invokeTool:944-966`, `#invokeToolDispatch:1012-1043` | source-verified | structurally supported |
| Guard paths refuse non-destructively | `advanced-systems.ts#parseZoneDefinitions:2441-2647` (VALIDATION_ERROR/INVALID_ACRES/UNKNOWN_CROP, original state returned); `registry-work-orders.ts:2219-2229` (LABEL_VIOLATION, original state); `crop-zones.ts#validateZonePlant:330`, `#harvestZone:1237-1270` (ZONE_NOT_FOUND/MATURE/FAILED/PHI) | source-verified | structurally supported |
| Day/horizon boundary | `dispatcher.ts:1397-1425,1453-1475` (horizon end, `end_phase`/`advance_one_day` refusal) | source-verified | structurally supported |
| Two-season persistence | `zoneSoils`/`zoneHistories` are additive `FarmState` fields; `scenario.ts#attachRealismZonesToField:414-435` seeds them; invariants bound them across years | source-verified | structurally supported, **not runtime-confirmed** |
| Terminal NAV / profit | `state/nav.ts#navFor`, `#terminalNavCents`, `scoring.ts#computeNav:1032`, `#computeDetailedNav:1922` | source-verified | structurally supported |
| Economic viability of one zoned field | no authorized probe; no committed artifact consulted as current evidence | not verifiable | **cannot claim** |

## Complete trace

- **Public tool + schema.** `define_management_zones`, zone plant/spray/harvest work orders, `end_phase`, `advance_one_day`, `end_day`, `clock` wake previews, `get_observation`, `get_field_status`, `get_management_zones`.
- **Registration + availability.** `TOOL_REGISTRY` (`registry.ts:844`), `providerVisibleTools:968`, `availableToolsForState:1054`; `TOOL_BY_NAME` duplicate rejection (`:908-917`); night non-interactive and horizon guards (`dispatcher.ts:1242-1262,1397-1475`).
- **Handler.** Handler exceptions are classified and never abort a run (`dispatcher.ts:1555-1588`: domain code / VALIDATION_ERROR / HARNESS_ERROR); state-changing results are invariant-checked (`dispatcher.ts:1618-1639`).
- **Engine mutation.** Zoned plant/fertilize/spray/harvest/irrigate effects applied once per zone via `crop-zone-commit.ts#applyZoneDECommit` and `committedZones`; ledger posts once through work-order completion.
- **Scheduler/Night caller.** `agronomy.ts#createAgronomySystem` → `advanceAllZones` for zoned fields; Night finance lifecycle → `lending-night.ts`/`obligations-night.ts` (lease/crop-share/expiry); grid Night close.
- **Persisted state + invariants.** `FarmState.fields[].zones/zoneSoils/zoneHistories`, `workOrders`, `inventory`, `ledger`, `gridQuality`; `assertStateInvariants` hub plus `assertLedgerBalanced`/`assertNoCatalogReferences` (dispatcher).
- **Observation/alert.** `get_observation` with `MAX_OBSERVED_NOTICES`/`NEAR_TERM_DEADLINE_DAYS`, zone alerts, NAV basis; `get_lease_status` for pending settlements.
- **Ledger/NAV.** Double-entry postings and one terminal NAV score; detailed NAV reconciles to `computeNav`.
- **Exact source symbol set.** `dispatcher.ts:944-966,1012-1043,1242-1262,1397-1475,1533-1639`; `state/invariants.ts:127,212`; `state/invariants-advanced-systems.ts:332-413`; `state/invariants-extra.ts:2318-2376`; `state/nav.ts#navFor/#terminalNavCents/#detailedNavSync`; `scoring.ts:1032,1922`; `crop-zone-commit.ts` D/E path.

## Recommended (not executed) verification scenarios

1. **Positive repeat:** seeded `realism_v1` run, define a 2-zone plan, plant zone-specific crops, harvest both, advance into year 2, and assert `zoneSoils` and `zoneHistories` persist with the same zone ids and bounded history.
2. **Negative guard:** re-define zones with 7 zones / yield 201 / acres > field + 0.01 and assert `VALIDATION_ERROR`/`INVALID_ACRES`, unchanged state hash, and named `enablingTool`.
3. **Zone-spray guard:** queue a completed spray with an active PHI and target one zone; assert `LABEL_VIOLATION` block with that `zoneId` and a non-destructive state hash.

These are proposals only; they were not run. See `verification.md` for explicit limits.

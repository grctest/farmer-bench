# Stage 2 — Build and capital

**Verdict: Pass on build/settlement; High recovery caveat (PH-A2).** All rows `[source-verified]` unless marked `[committed-artifact]`.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Exposed — one tool, correct phase/domain/schema | Pass | `build_postharvest_line` `crop-animal-expansion.ts:73-102`, order 141, `field_work`, `M/A/E`, keys `[action, kind, lineKind]` | source-verified |
| Reachable — cash ≥ line capital; kind not installed; cap not hit | Pass | `buildPostharvestLine` `postharvest.ts:374-383` | source-verified |
| Executed — per-kind `ALREADY_INSTALLED` guard precedes ledger post | Pass | `:375-377` before `postLedgerEntry` `:391` | source-verified |
| Effective — line-specific capital¢ charged from state cash | Pass | `profile.capitalCents` `:381-383,399-405`; cash recomputed from ledger `accountBalanceCents(ledger,'cash')` `:417` | source-verified |
| Effective — NAV-bearing structure created with the same id | Pass | `structures[]` append `:419-429` (`id: line.id`, `resaleValueCents: capitalCents`); NAV via `scoring.ts#collectRawSums` `:790-796`, `#structureNavBasisCents` `:431-437`, `#computeNav` `:1032` | source-verified |
| Effective — failed build posts nothing | Pass | all guards `:372-383` precede `postLedgerEntry` `:391`; invoker returns unchanged `state` on failure `:99` | source-verified |
| Observable / recoverable — decommission tool | **Fail** | `structureInUse` names `decommission_postharvest_line` `structures.ts:85-91`; no such registered tool (**PH-A2**) | source-verified |
| Settled & durable — persisted line + structure survive tick | Pass | `PostharvestState.lines` `:430-438`; `tick.ts#runTick` invariant call `:117`; `invariants-extra.ts:149-169` | source-verified |
| Design intent | Pass | `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` (`:110`, "buys a line (also a structure for NAV)") | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** `name: 'build_postharvest_line'`, `action: 'build_postharvest_line'`, domain `field_work`, phase `M/A/E` (`crop-animal-expansion.ts:76-81`); handler `invoke` uses `stringArgAny(input, 'lineKind', 'kind')` and `isPostharvestLineId(kind)` (`:84-87`); schema admits `action/kind/lineKind` (`input-schema-fallbacks.json`).
- **Registration & availability predicate:** single registration in `cropAnimalExpansionToolEntries`; no `available`/`prerequisite`, so `availableToolsForState` (`registry.ts:1054-1078`) admits it in M/A/E; included in `providers/prompt.ts#EXPANSION_TOOL_NAMES:238`.
- **Handler:** validates the kind, calls `buildPostharvestLine(state, kind, state.clock)` (`:88`), returns `OK` with `lineId`/`costCents` or the engine code with unchanged state (`:89-100`).
- **Engine mutation:** `postharvest.ts#buildPostharvestLine` (`:367-441`): guards `UNKNOWN_PRODUCT`/`ALREADY_INSTALLED`/`RECORD_CAP_EXCEEDED`/`INSUFFICIENT_FUNDS`; creates `line = { id: POST-<year>-<n>, kind, installedYearIndex, installedDay, conditionPct: 100 }` (`:384-390`); ledger debit `equipment` / credit `cash` for `capitalCents` (`:391-407`); appends structure with `capacity`, `capacityUnit: 'kg/day'`, `condition: 100`, `resaleValueCents: capitalCents` (`:419-429`); preserves any existing `processedKg` (`:434-437`).
- **Scheduler/Night caller:** none for build. Decommission, if exposed, would be an agent tool; currently only the engine helper `decommissionPostharvestLine` (`:464-497`) exists.
- **Persisted state & invariants:** `extendedSystems.postharvest.lines` and `structures[]` written together by the single writer (`:150-159` doc comment); `invariants-extra.ts:152-169` bounds lines/condition. `postharvestLineForStructure` (`:152-159`) maps a structure id back to a live line; `structures.ts#structureInUse:85-91` blocks the sale.
- **Observation / alert:** `get_postharvest_status` returns the installed `lines` array and profiles; observation view returns `lineCount`/`maxLines`/per-line capacity (`observe-views.ts:5844-5868`).
- **Ledger / NAV settlement:** one `postLedgerEntry` at build (`:391`), `revenueCents: 0`, `costCents: capitalCents` (`:410-411`); cash falls by capital; NAV rises by the structure's resale basis once. Failed build posts no ledger entry and leaves `state.finance.cashCents` untouched.
- **Exact source symbol:** `postharvest.ts#buildPostharvestLine`, `#postharvestLineForStructure`, `#decommissionPostharvestLine`; `tools/registry/structures.ts#structureInUse`; `scoring.ts#collectRawSums`, `#structureNavBasisCents`.
- **Evidence class:** source-verified (design intent committed-artifact).

**PH-A2 (High):** the guard that protects the NAV-bearing structure names a `decommission_postharvest_line` tool that is not registered, so capital cannot be released via the public surface. Fix/scenarios in [findings-and-fixes.md](findings-and-fixes.md#ph-a2-high--the-decommission_postharvest_line-recovery-tool-named-by-the-structure-sale-guard-does-not-exist).

**PH-A4 (Medium) cross-reference:** `conditionPct` is written only as 100 here and never decays; see stage 8 and [findings-and-fixes.md](findings-and-fixes.md#ph-a4-medium--postharvestlinestateconditionpct-is-dead-state-the-condition-gate-can-never-fire).

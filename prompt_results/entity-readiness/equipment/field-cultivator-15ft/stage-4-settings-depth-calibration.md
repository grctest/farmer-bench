# Stage 4: Settings, depth and calibration — Field cultivator (15 ft)

**Stage verdict: Partially functional (source-only).** No fixed-seed dispatcher probe was authorised; runtime behaviour is **not re-probed**. All engine/tool claims below are **source-verified**; catalog figures are **committed-artifact + source-verified**.

## Entity loop evidence

Validated depth (1-20 cm) and passes (1-3) bound at order creation (`registry-work-orders.ts:388-410`); `tillPassQuality`/`tillWeedMultiplier` and the 0.8 depth-gauge factor reach seedbed/weed state (`crop-operations.ts:1196-1205,1375-1424`); 365 d/1 h `cultivator_depth` calibration has both seedbed and fuel consequences — RESOLVED.

## Evidence matrix

| Gate | Surface / trace | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` | `tools/registry.ts:579-635,741,807` | source-verified |
| Reachable | `availableToolsForState`, tier/power/cash/capacity gates | `tools/registry.ts:715`; `equipment-acquisition.ts:38-51`; `registry-work-orders.ts:627-767` | source-verified |
| Executed | dispatcher validation/normalization → handler → engine → Night | `runner/dispatcher.ts:901,1290-1291`; `machinery-system.ts:218-529` | source-verified |
| Effective | persisted field/milk/crop/asset state consumed by settlement | `crop-operations.ts`; `crop-completion.ts`; `dairy-operations.ts`; `forage.ts` | source-verified |
| Observable / recoverable | status/observation/notices/enabling tools | `tools/registry/machinery.ts:609-789`; `observe.ts:1278-1329`; `observe-alerts.ts:2319` | source-verified |
| Settled / durable | `postLedgerEntry`, `scoreFarmRun`, invariants | `ledger.ts:141`; `scoring.ts:968`; `state/invariants.ts:115` | source-verified |
| Repeatable / economical | second-year persistence; guard paths | `tick.ts:80`; `machinery-system.ts:524-529`; `state/invariants-extra.ts:1829` | source-verified (runtime not re-probed) |

## Complete trace

Public tool/action → registration/availability → handler → engine mutation → scheduler/Night → state/invariants → observation/alert → ledger/NAV:

- **Tool/action:** till family; exact schemas are assembled by `TOOL_REGISTRY` (`tools/registry.ts:579-635`) with alias normalization in `normalizeToolArgKeys` (`tools/registry-types.ts:357`) and validation in `runner/dispatcher.ts:1290-1291`.
- **Handler/mutation:** Validated depth (1-20 cm) and passes (1-3) bound at order creation (`registry-work-orders.ts:388-410`); `tillPassQuality`/`tillWeedMultiplier` and the 0.8 depth-gauge factor reach seedbed/weed state (`crop-operations.ts:1196-1205,1375-1424`); 365 d/1 h `cultivator_depth` calibration has both seedbed and fuel consequences — RESOLVED.
- **Scheduler/Night:** `createMachinerySystem` (`machinery-system.ts:218-529`) plus domain Night systems (`livestock-tick.ts`, `forage.ts`); lay-up, cold soak, maintenance and lease return run only on `clock.phase === 'night'` (`:520-529`).
- **Persistence/settlement:** `field_cultivator_15ft` assets persist in `state.machinery.machines`; cash/receivables post once through `postLedgerEntry` (`ledger.ts:141`) and NAV through `scoreFarmRun` (`scoring.ts:549,968`); `assertStateInvariants` (`state/invariants.ts:115`) and `assertTillageSystem` (`state/invariants-extra.ts:1829`) hold across ticks.

## Stage findings

See `findings-and-fixes.md` for the ranked open list; the findings touching this stage are cross-referenced there by ID. No claim of runtime success is made.

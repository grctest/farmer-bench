# Verification — pollination-service apiary farmer

## Evidence classes

- **source-verified** — read directly from the current mirror of `src/farmbench` (copied from `/workspace/farmer-bench/src` during this audit). All stage traces use this label.
- **committed-artifact** — `lat.md/` docs, root `README.md`, `CHANGELOG.md` read as current design map; dated evidence, not proof of runtime behaviour.
- **historical** — prior audit folders (not consulted as authority for any verdict).
- **runtime-probed** — none. No `bun test`, no full check chain, no CLI, no dispatcher probe, no live model provider. No seed/ruleset/opening/horizon was committed for a run.

## Symbol existence check (all cited section-4 symbols)

| Cited symbol | Current owner and line | Status |
|---|---|---|
| `manageApiaryContracts` | `tools/livestock/registry-apiary-contracts.ts:220` | present |
| `activePollinationContractColonyIds` | `engine/bees.ts:635` | present, live callers in agronomy/crop-completion/observe |
| `pollinationFactor` | `engine/bees.ts:574` | present, live caller `engine/agronomy-field-weather.ts#canonicalPollinationFactor` |
| `pollinationSensitivity` | `engine/bees.ts:539` | present, used by `pollinationFactor` |
| `calibratedPollinationFeeCentsPerHive` | `engine/calibrated-livestock.ts:341` | present, called by `pollinationOffers` |
| `assertApiaryContracts` | `engine/state/invariants-livestock.ts:514` | present, called by `engine/state/invariants.ts:140` |

No cited symbol was stale or absent. The public tool is `manage_bees`; `manageApiaryContracts` is its contract-action handler, not a separate registry entry — a documentation naming mismatch, not a missing implementation.

## Registration and schema checks

- `apiaryToolEntries` (`tools/livestock/apiary.ts:33`) is the single `manage_bees` entry (domain `apiary`, phase `M/A/E`, order 82). `TOOL_REGISTRY` construction (`tools/registry.ts:578`) asserts unique names at `tools/registry.ts:640`.
- `offerId` and `hiveCount` are in `COMMON_TOOL_ARG_KEYS` (`tools/input-schema-fallbacks.ts:722-723`), merged by `fallbackArgKeysFor` (`:881`) into the provider-visible closed `inputSchema` built at `tools/registry.ts:256`. `field_id`/`crop_id`/`contract_id` are mirrored by `normalizeToolArgKeys` (`tools/registry-types.ts:247,260`). Dispatch validation uses `validationSchemaFor(domain)` (permissive). Schema parity for the three routed actions therefore holds.
- `cancel_contract` is absent from `invokeApiaryTool`'s routing set (`tools/livestock/apiary.ts:20-25`) and from `manageBees` — verified by grep across `tools/livestock/` with no match.

## Source-derived arithmetic and facts

- Booking-fee share is exactly `0.25` (`engine/apiary-booking-fee.ts:2`); settlement recomputation matches the invariant at `invariants-livestock.ts:571-578`.
- `cash` is an asset account (`engine/ledger.ts#accountBalanceCents`), so a `credit cash` entry reduces cash: the posted pollination settlement is an outflow. This is a source-verified direction defect, not a runtime assertion.
- `pollinationOffers` rolls `yearIndex` forward when a same-year contract exists and returns `[]` beyond `currentYear+1` (`registry-apiary-contracts.ts:157-161`), bounding one contract per year through the published surface.

## Limits

Nothing here proves a dispatcher path succeeds or that a 365-day seed earns a profit. Committed artifacts (agent-readiness.md V4 sweep, remediation-state.md, lat.md/livestock.md) were read as design intent and leads only; they do not establish current status.

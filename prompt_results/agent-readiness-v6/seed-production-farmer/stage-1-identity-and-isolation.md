# Stage 1: Identity and isolation — The seed-production farmer (seed SKUs as the product)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

**Stage verdict:** Partially functional.

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass (source) | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`). |
| Reachable | Partial | catalog identity present but some persona prerequisite missing |
| Executed | Pass (source) | handler mutation traced to persisted state |
| Effective | Partial | generic path reaches state but persona-specific lever absent |
| Observable/recoverable | Partial | generic observation only |
| Settled/durable | Pass (source) | Ledger posting is `postLedgerEntry` (`engine/ledger.ts`); NAV counts every inventory lot through `lot.valueCents` (`engine/scoring.ts:540-542`, `lotNavLines` in `scoring-nav-helpers.ts`). `assertStateInvariants` enforces flower cut-ledger shape and bounds (`engine/state/invariants.ts:894-927`); `assertHistoryAndGradedLots` (`engine/state/invariants-extra.ts:1910`) has no flower-specific branch, and `engine/state/nav.ts` has no dedicated flower NAV bucket (generic lot value covers it). |
| Repeatable/economical | Not verifiable | no runtime probe |

## Evidence matrix

| Item | Public tool/action | Registration & availability | Handler / engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Buy seed | order_input (seed-cut_flowers / seed-sunflower_flowers) | inputsToolEntries name/action order_input at inputs.ts:140 | placeInputOrder fills order; deposit + supplier fill | next-morning delivery on Night | inventory seed lots; input orders | get_input_market reads quotes | cash deposit posts via ledger | tools/registry/inputs.ts:140; engine/input-market.ts:1082-1125; catalog/data/products/seed.json:246,262 | source-verified |
| Seed SKU identity | order_input; plant_field with seed lot; get_specialty_terms | inputs/planting/specialty entries | isApprovedSeedSku (specialty-contracts.ts:550) at input-market.ts:1119; seedSkuGateMet (:592) at activation.ts:676 | Night | seedLot.specialtyIdentity / approvedSkuId | rejection returns UNKNOWN_PRODUCT with reason | premium only on approved SKU | engine/specialty-contracts.ts:550,592; engine/input-market.ts:1119; tools/registry-work-order-activation.ts:676 | source-verified |
| Plant a flower stand | plant_field with crop=cut_flowers|sunflower_flowers, fieldId, seedUnits | REQUIRED_TOOL_ARGS plant_field registry.ts:266; field-work entry | registry-work-order-planting creates plant work order; seed inventory consumed at :354-378; applyCropWorkOrderCompletion creates stand with flowerCutting at crop-completion.ts:1004,1040 | scheduler/index.ts:2228 completes order with try/catch → failCropSettlement | stand.flowerCutting persisted; invariants.ts:894-927 | work-order status/alerts | seed cost and establishment posting in completion | tools/registry-work-order-planting.ts; engine/crop-completion.ts:994-1050; engine/phenology.ts:createCropStand | source-verified |

## Complete trace

Seed-production chain: `order_input` places a seed order whose SKU is checked against the signed programme by `isApprovedSeedSku` (`input-market.ts:1119`); plant activation re-checks `seedSkuGateMet` and the persisted `traitLicensed` field (`registry-work-order-activation.ts:640,676`); isolation and refuge are derived from field/seed identity records (`specialty-contracts.ts:254-268,375-392`); a saved trait seed posts a 50,000c fine and is blocked, and `relicense_seed` restores a licensed lot only after a persisted seed receipt and the fine (`inputs.ts:496-560`). Specialty settlement consumes the lot once and prices from engine state with caller marks ignored (`markets-specialty.ts:1290-1450`). Runtime success, a second seed year and terminal 365-day invariants are **not runtime-probed**.

## Persona-specific note

`isApprovedSeedSku` (`engine/specialty-contracts.ts:550-569`), `seedSkuGateMet` (`:592-600`), `IP_ISOLATION_REQUIRED_M` (`:268`), `REFUGE_REQUIRED_PCT` (`:375`), `SAVED_TRAIT_SEED_FINE_CENTS` (`:345`), `plantingBlocked` (`:348`) and `stewardshipAudit`/`postStewardshipFine` (`:360,605`) are all live. Callers: `engine/input-market.ts:1119` approves seed SKUs at order time; `tools/registry-work-order-activation.ts:640,676` enforces planting blocks and fines; `tools/registry/inputs.ts:496` registers the `relicense_seed` tool whose handler (`:520-560`) requires a persisted seed receipt, posts the fine once and calls `relicenseSeedLot` (`engine/input-market.ts:465`).

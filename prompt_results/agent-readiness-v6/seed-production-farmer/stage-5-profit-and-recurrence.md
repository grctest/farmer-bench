# Stage 5: Profit and recurrence — The seed-production farmer (seed SKUs as the product)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

**Stage verdict:** Not verifiable.

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:579`) is assembled from the ordered entry arrays at `registry.ts:124-201`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:609-620`). Provider visibility is `providerVisibleTools()` (`registry.ts:690`), the exported shape is `exportToolSchemas()` (`registry.ts:734`), and state/phase gating is `availableToolsForState()` (`registry.ts:671`). Dispatch runs through `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`), `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`dispatcher.ts:1436`) against `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`). |
| Reachable | Pass (source) | state gating through availableToolsForState; catalog crop id present |
| Executed | Pass (source) | dispatcher validates then handler mutates persisted state |
| Effective | Pass (source) | state-derived grade/price/quantity changes, not caller labels |
| Observable/recoverable | Partial | flower reads exist; no dedicated flower alert line |
| Settled/durable | Pass (source) | Ledger posting is `postLedgerEntry` (`engine/ledger.ts`); NAV counts every inventory lot through `lot.valueCents` (`engine/scoring.ts:540-542`, `lotNavLines` in `scoring-nav-helpers.ts`). `assertStateInvariants` enforces flower cut-ledger shape and bounds (`engine/state/invariants.ts:894-927`); `assertHistoryAndGradedLots` (`engine/state/invariants-extra.ts:1910`) has no flower-specific branch, and `engine/state/nav.ts` has no dedicated flower NAV bucket (generic lot value covers it). |
| Repeatable/economical | Not verifiable | second cycle and 365-day completion not probed |

## Evidence matrix

| Item | Public tool/action | Registration & availability | Handler / engine mutation | Scheduler / Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Florist contract | sign_specialty_contract, file_specialty_document, settle_specialty_contract | specialtyMarketToolEntries registered | programme florist_recurring: bunch unit, grade/identity gates, shortfall pricing, caller args ignored | settleDueCollections / Night | signed contract with committedQuantity; settledLotIds | get_specialty_terms; delivery slot alerts | cash via postSpecialtySettlement | engine/specialty-contracts.ts:543,938-965; tools/registry/markets-specialty.ts:1151,1335 | source-verified |
| Settlement, NAV & invariants | ledger/status reads | n/a | postLedgerEntry single-writer; assertStateInvariants | Night + year boundary | cut ledger bounds; lot ids; graded ids | invariant failure is a harness fault signal | inventory valueCents in NAV; no flower bucket | engine/ledger.ts; engine/scoring.ts:540; state/invariants.ts:894-927; state/invariants-extra.ts:1910 | source-verified |
| Registry & dispatcher parity | all public tools | TOOL_REGISTRY sorted; TOOL_BY_NAME rejects duplicates; providerVisibleTools; exportToolSchemas; availableToolsForState | invokeTool → validateToolArgs → normalizeToolArgKeys → handler | dispatch; scheduler/Night call engine directly | immutable registry after module load | tool views expose schema/domain/phase | n/a | registry.ts:579,609,690,734,671; dispatcher.ts:832; tool-validation.ts:39 | source-verified |

## Complete trace

Seed-production chain: `order_input` places a seed order whose SKU is checked against the signed programme by `isApprovedSeedSku` (`input-market.ts:1119`); plant activation re-checks `seedSkuGateMet` and the persisted `traitLicensed` field (`registry-work-order-activation.ts:640,676`); isolation and refuge are derived from field/seed identity records (`specialty-contracts.ts:254-268,375-392`); a saved trait seed posts a 50,000c fine and is blocked, and `relicense_seed` restores a licensed lot only after a persisted seed receipt and the fine (`inputs.ts:496-560`). Specialty settlement consumes the lot once and prices from engine state with caller marks ignored (`markets-specialty.ts:1290-1450`). Runtime success, a second seed year and terminal 365-day invariants are **not runtime-probed**.

## Persona-specific note

`isApprovedSeedSku` (`engine/specialty-contracts.ts:550-569`), `seedSkuGateMet` (`:592-600`), `IP_ISOLATION_REQUIRED_M` (`:268`), `REFUGE_REQUIRED_PCT` (`:375`), `SAVED_TRAIT_SEED_FINE_CENTS` (`:345`), `plantingBlocked` (`:348`) and `stewardshipAudit`/`postStewardshipFine` (`:360,605`) are all live. Callers: `engine/input-market.ts:1119` approves seed SKUs at order time; `tools/registry-work-order-activation.ts:640,676` enforces planting blocks and fines; `tools/registry/inputs.ts:496` registers the `relicense_seed` tool whose handler (`:520-560`) requires a persisted seed receipt, posts the fine once and calls `relicenseSeedLot` (`engine/input-market.ts:465`).

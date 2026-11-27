# Findings and fixes — The seed-production farmer (seed SKUs as the product)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

Findings are ranked Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), and Low (localized schema/document/helper drift). No fix below was applied during this audit.

## SP-01 — Medium

Source-verified trust gaps: (a) the activation `plantingBlocked` call reads caller flags `usedSavedTraitSeed`/`savedTraitSeed` (`registry-work-order-activation.ts:640`), so a caller can omit them; the independent state-derived `lot.seedLot.traitLicensed === false` branch at `:676` and the planting-creation branch at `registry-work-order-planting.ts:875-885` still fail closed. (b) `postStewardshipFine` has no per-lot idempotency key, so the fine can be posted at both the creation and activation seams if both are reached for one seed lot.

**Fix (exact symbol):** Replace the caller flags in `src/farmbench/tools/registry-work-order-activation.ts#activateWorkOrder` with a state-derived saved-seed lookup, and give `engine/specialty-contracts.ts#postStewardshipFine` a per-seed-lot idempotency key.

**Positive regression:** A saved trait seed lot is blocked and fined exactly once regardless of caller flags.

**Negative regression:** Omitting the caller flag allows activation, or two ledger fines post for one lot.

## SP-02 — Low

No seed-specific NAV bucket: seed lots are valued through the generic `inventory` bucket (`engine/scoring.ts:540-542`); there is no separate certified-seed line in `engine/state/nav.ts`.

**Fix (exact symbol):** Add a certified-seed NAV line in `engine/scoring-nav-helpers.ts#lotNavLines` keyed on `seedLot.specialtyIdentity`.

**Positive regression:** A certified-seed run shows a non-zero seed NAV line.

**Negative regression:** A certified-seed run reports zero outside generic inventory.

## SP-03 — Low

`seedSkuGateMet` returns `true` when no programme id is supplied (`engine/specialty-contracts.ts:592-600`), so an uncertificated purchase is not SKU-gated at activation; the economics rely on the signed programme to activate the gate.

**Fix (exact symbol):** Document the no-programme bypass in `lat.md/plan-prompts.md` or make gate activation explicit in `tools/registry-work-order-planting.ts`.

**Positive regression:** A seed lot with no programme and no approved SKU is refused at activation.

**Negative regression:** A seed lot with no programme passes the SKU gate silently.

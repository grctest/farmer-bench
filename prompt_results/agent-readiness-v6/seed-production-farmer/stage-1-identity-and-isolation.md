# Stage 1 — Identity and isolation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Seed SKUs resolve through approval and gate planting so a seed crop is distinct from commercial grain.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| approved SKU lookup | `engine/specialty-contracts.ts#isApprovedSeedSku` (`:551`) | source-verified | supported |
| SKU gate | `seedSkuGateMet` (`:592-602`) | source-verified | **SP-03 (open)** |
| gate to planting | `tools/registry-work-order-planting.ts` specialty branch (`:875-885`) | source-verified | supported |
| registry/dispatcher parity | `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` | source-verified | supported |

**Trace:** `planting` work order → SKU gate → state-derived `specialtyIdentity` → persisted seed lot → observation. Fail-open default when no programme id is supplied (SP-03).

**Verdict: partial — SP-03 (Low).** Fix and regression scenarios in `findings-and-fixes.md`.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `isApprovedSeedSku`, `seedSkuGateMet`, `SAVED_TRAIT_SEED_FINE_CENTS`, `postStewardshipFine`, `plantingBlocked`. Historical stage analysis above is retained.

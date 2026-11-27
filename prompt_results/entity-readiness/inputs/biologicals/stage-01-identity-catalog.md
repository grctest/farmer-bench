# Stage 1 — Identity and catalog — `mycorrhizal_inoculant / seed_treatment`

`AMENDMENT_PROFILES` carries both biological profiles. Neither has a catalog SKU; `soil_amendment.json` contains only `lime`. The `seed_treatment` profile has no seed-lot or planting caller — it is reachable only as a field amendment id.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `mycorrhizal_inoculant`: 2600¢/ac, 1.12 uptake, 120 d | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:33-41 |
| `seed_treatment`: 1500¢/ac, 1.05 uptake, 60 d | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES:42-50 |
| Catalog has no biological SKUs | source-verified | PASS | src/farmbench/catalog/data/products/soil_amendment.json:4-21 |
| `isAmendmentId` admits both ids | source-verified | PASS | src/farmbench/engine/soil-amendments.ts#isAmendmentId:63 |
| `seed_treatment` referenced only in AMENDMENT_PROFILES (no seed-lot caller) | source-verified | FINDING (High) | grep: src/farmbench/engine/soil-amendments.ts:42-43 only |
| One `apply_soil_amendment` tool, provider-visible | source-verified | PASS | src/farmbench/tools/registry/soil-amendments.ts:21; registry.ts:541 |

## Full trace

- **Public tool/action + exact schema.** `apply_soil_amendment` (field_work, M/A/E) with `fieldId`/`field_id`, `amendmentId`/`amendment_id`; `get_amendment_status` read tool.
- **Registration/availability.** `TOOL_REGISTRY:401`, `TOOL_BY_NAME:453`, `providerVisibleTools:541`, `exportToolSchemas:607`, `availableToolsForState:519`.
- **Handler.** `invokeTool` (`dispatcher.ts:805`) → validate/normalize → `soil-amendments.ts#apply_soil_amendment:27-43`.
- **Engine mutation.** `applySoilAmendment:99` stores record; ledger posted.
- **Scheduler/Night caller.** Night agronomy reads records (`agronomy.ts:1164`).
- **Persisted state/invariants.** `field.amendments`, ledger, cash; caps 6 records / 1.2 uptake; both profiles fit under 1.2 when stacked (1.12 × 1.05 = 1.176).
- **Observation/alert.** `get_amendment_status`, `Observation.amendmentCount`.
- **Ledger/NAV.** One `fertilizer`/`cash` posting; no inventory.
- **Exact source symbols.** `soil-amendments.ts#AMENDMENT_PROFILES:33-50`, `#isAmendmentId:63`, `#applySoilAmendment:99`; `tools/registry/soil-amendments.ts:21,49`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS. Finding: seed-treatment identity has no seed caller.

## Stage verdict

**Partially functional** — engine identity live; seed-treatment identity mislabeled.

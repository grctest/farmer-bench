# 03 — Refuge

Stage verdict: **Not functional as a requirement** (source-verified).

Order-time numeric validation of `refugeAcres`/`refugeTotalAcres` works and the gate code, share constant and refund/recovery shape exist. But the requirement itself can never become active: no programme document contains "refuge", so `programmeRequiresRefuge` is always false for every signed contract and `refugeOrderGate` always returns `{code:'OK', data:{required:false}}`. The planting-side gate therefore never refuses (M-64-2 and M-64-3, still open). There is no persisted refuge obligation to satisfy and no `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` path a normal run can hit.

## Complete trace

| Field | Value | Evidence class |
|---|---|---|
| Order-time public tool | `order_input` (`inputs.ts:158`); handler reads `refugeAcres|refuge_acres|refuge` and `refugeTotalAcres|refuge_total_acres|totalAcres|total_acres` (`inputs.ts:291-301`) | source-verified |
| Schema | `schemaWithExtraArgs('order_input','inputs',…)` exposes both spellings (`input-schema-fallbacks.json` `order_input` keys include `refugeAcres`, `refuge_acres`, `refuge`, `refugeTotalAcres`, `refuge_total_acres`, `totalAcres`, `total_acres`) | source-verified |
| Argument validation | `inputs.ts:303-326`: rejects non-finite `refugeTotalAcres<=0`, `refugeAcres<0`, or `refugeAcres>refugeTotalAcres` with `VALIDATION_ERROR` and `acceptedBand`; passes both to `refugeOrderGate` | source-verified |
| Gate | `refugeOrderGate` (`input-market.ts:1252`) → `refugeRequirementForSeedProduct` (`input-market.ts:1164`) → scans `state.extendedSystems.signedSpecialtyContracts.contracts` and `SPECIALTY_PROGRAMME_TERMS` for `/refuge/i` in `documents` | source-verified |
| Requirement authority | `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:680-1045`): **no** programme `documents` array contains "refuge"; `file_specialty_document` (`markets-specialty.ts:589-632`) accepts only `terms.documents`, so a contract can never acquire a refuge document | source-verified |
| Required share | `REFUGE_REQUIRED_PCT = 0.2` (`specialty-contracts.ts:422`) mirrored by `REQUIRED_REFUGE_PCT = 0.2` (`input-market.ts:1157`); `refugeComplianceMet` (`specialty-contracts.ts:425`) | source-verified |
| Planting-side tool | `plant_field` / `createPlantingWorkOrder` (`registry-work-order-planting.ts:668`); gate at `:1679-1720` calls `seedOrderRefugeCheck` only if `refugePolicy==='strict'` or `refugeRequirementForSeedProduct(...)!==undefined` | source-verified |
| Planting-side check | `seedOrderRefugeCheck` (`input-market.ts:328`) strict branch calls `refugeOrderGate`; non-strict branch checks `refuge.compliant` but only refuses when `code` is `REFUGE_SHORTFALL|REFUGE_REQUIRED`. Both return OK when no requirement | source-verified |
| Engine mutation | `placeInputOrder` (`input-market.ts:595`) persists `specialtyIdentity` with any `refugeAcres/refugeTotalAcres` on the scheduled seed order (`:867-885`); `deliverDueInputOrders` (`:1049`) moves it onto the inventory lot | source-verified |
| Persisted evidence read | `persistedRefugeAcres` (`input-market.ts:1197`) takes the max `refugeAcres` and max `refugeTotalAcres` across seeded inventory lots, scheduled seed rows and fields — each max chosen independently, so values may come from different records | source-verified |
| Observation / alert | `get_input_market` publishes `refugeTerms: {requiredRefugePct:0.2, enablingTool:'order_input'}` (`market-input-read.ts:40-50`) unconditionally; no active-but-unmet refuge requirement is observable | source-verified |
| Settlement consumer | `specialtyIdentityGates` (`specialty-contracts.ts:1212-1279`) sets `refugeRequired = has('refuge_record') || record.refugeAcres !== undefined || record.refugeTotalAcres !== undefined`; `sample_lot` (`markets-specialty.ts:309-370`) carries `refugeAcres` from the seed lot and **overwrites `refugeTotalAcres` with `field.acres`** when present | source-verified |
| Ledger / NAV | no ledger in the gate; a failed identity gate drops settlement to the failed-lot price path (`specialty-contracts.ts`) | source-verified |

### Why the gate cannot activate (source-derived)

1. `programmeRequiresRefuge(contract.documents)` and `programmeRequiresRefuge(terms.documents)` are both false for every entry in `SPECIALTY_PROGRAMME_TERMS` (no document string matches `/refuge/i`; the only refuge mentions in the engine are behaviour, not document ids).
2. `file_specialty_document` rejects any document not listed in `terms.documents`, so `contract.documents` cannot gain a refuge entry through the public surface.
3. `refugeRequirementForSeedProduct` therefore returns `undefined` for every seed order at every state, and `refugeOrderGate` returns `{code:'OK', data:{productId, required:false}}`.
4. `seedOrderRefugeCheck` calls `refugeOrderGate` in the strict branch (always OK) and only compares caller-attested refuge in the non-strict branch; the planting gate only refuses on a non-OK gate, so planting never refuses for refuge.
5. The `refugeShort` branch in `placeInputOrder` (`input-market.ts:927-960`) is only reachable if `refuge.checked && refuge.compliant===false`; since the preceding gate already returned early for any non-OK requirement, this branch has no live path.

All of the above: source-verified.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Pass — args in schema and handler | source-verified |
| Reachable | **Fail** — no requirement can exist, so `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` cannot be produced by a normal run | source-verified |
| Executed | Partial — numeric validation executes; gate returns OK unconditionally | source-verified |
| Effective | **Fail** — no persisted obligation gates ordering or planting | source-verified |
| Observable/recoverable | Fail — `refugeTerms` advertises a requirement that no contract can set; recovery path (`sample_lot` on a field with adequate acres) is never needed | source-verified |
| Settled/durable | Partial — `sample_lot` will run a refuge check if the caller ever declared `refugeAcres`, which is an unintended tripwire (SSR-05) | source-verified |
| Repeatable/economical | Fail as a persona edge — the refuge compliance half of "seed-supply and refuge" has no live economics | source-verified |

## Findings in this stage

- **SSR-02 (High):** Refuge requirement dead (M-64-2) and planting-side gate unreachable (M-64-3). Fix: declare `refuge_record` in the intended programme's `documents` (or a dedicated trait-seed refuge obligation), or change `programmeRequiresRefuge` to a real policy flag on a trait programme; then require the persisted refuge attestation at planting and expose the requirement in observation.
- **SSR-05 (Medium):** `specialtyIdentityGates` treats any caller-declared `refugeAcres` as a refuge obligation on every programme, and `sample_lot` replaces the attested total with `field.acres`, so a farm-level attestation can fail a harvest field's gate. Fix: gate only when the programme's terms actually require refuge, keep the exact persisted total from the same record, and reject mismatches.
- **SSR-13 (Low):** `persistedRefugeAcres` mixes the max acreage and max total from separate identities; fix by selecting a single best compliant record.

No runtime probe was executed for this stage.

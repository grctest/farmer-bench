# 20.3 Farming leased acres — normal agronomy/scheduler on materialized fields
Header: seed `1` (label only) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Step | Tool/path | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|---|
| Order input | `order_input` → next-morning delivery, planting before delivery rejects NEEDS_INPUT_DELIVERY (tool-catalog.md:39) | inputs group | `tools/registry/inputs.ts#inputsToolEntries` (lat-verified) | source-verified (lat) | ✓ |
| Plant/harvest | materialized field has no zones/grid stamp at creation (leases.ts:451-464: id/parcelId/acres/soil/trafficable) — same shape standard unzoned fields use; plant/harvest work-order paths handle unzoned whole-field (scheduler lat) | `createLease field` + field-work group | source-verified | Reachable ✓ |
| Irrigate | `checkIrrigationFeasibility` is field/water-right based, tenure-blind | `engine/water-rights.ts#checkIrrigationFeasibility:640`; gates `assertIrrigationOrderGates` (land-water.md:29) | source-verified | ✓ no owned-land assumption found |
| Activate | `activate_work_order` re-derives capacity (see prompt19 §05) | scheduler group | source-verified | ✓ |
| Water setbacks (new symbols) | `fieldSetbackDistancesFromFeatures:1410`, `withFieldSetbacks:1425` exist in water-rights.ts | prompt notes | source-verified (existence) | — not traced to a tenant-specific caller in this audit; no claim |

No owned-parcel precondition was found in the read plant/irrigate paths; leased parcels enter `state.fields` indistinguishably (parcelId link only). Conservation-restricted leased fields are skipped by agronomy (`agronomy.ts:1196-1226`, `!terminated`+restriction) — correct tenure behavior. **Verdict: Pass (source).**

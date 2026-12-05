# Stage 6 — Pasture terms (80 slice; full grazing audit is prompt 81)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `lease_pasture` (`leases.ts:1163-1367`): REQUIRED groups acres-or-AUM, rate-per-acre-or-per-AUM (`registry.ts:308-316`). No hand schema |
| Registration | order 29.3, one entry |
| Handler | rates clamped to published bands (`:1188-1195` via `clampLeaseRentPerAcreCents`/`clampGrazingRatePerAumCents`); AUM bounded by acres (`clampAnimalUnitMonths`, `lease-engine.ts:129-141`, 1 acre/AUM `:92`); rent via `grazingLeaseCents` exactly-one-basis (`parcel-transfers.ts:228-259+`, both/neither ⇒ VALIDATION_ERROR `:1262-1270`) ✔ mutual exclusivity at engine |
| Mutation | agreement structure `grazing`, basis per_acre/per_aum, `pastureFieldId` bound or new materialized field+parcel (`:1286-1347`); bound field: `pastureAcres=min(field.acres, acres)` (`:1305-1313`) |
| Night caller | grazing is payable structure ⇒ `leaseRentNight` day1/215 (`payableLeaseInstallmentCents:370-371` only flex/crop_share excluded) |
| State/invariants | **no duplicate leaseId check** (Critical F-LEASE-1 applies); second lease on same field ⇒ duplicate `pastureFieldId` invariant (`invariants.ts:1321-1328`); same parcelId ⇒ leased-parcel uniqueness (`:1315-1320`) |
| Observation | returns lease + fieldId + `ignoredArgs` — but `ignoredArgs` **always lists honored inputs** `rateCentsPerAcre/rateCentsPerAum/animalUnitMonths` when present (`:1180-1184`) — agent is told its honored rate was ignored (prompt 81 F2, confirmed here; Low/Medium misleading) |
| Ledger | rent via stage 3 (incl. F-LEASE-2 shortfall-marker bug) |
| File:symbol | `tools/registry/leases.ts#lease_pasture`; `engine/parcel-transfers.ts#grazingLeaseCents`; `engine/lease-engine.ts#GRAZING_ACRES_PER_AUM` |
| Verdict | Partially functional. Bound-field mismatch (Medium): agreement/pasture acres = bound field acres (`:1240`) while per-acre rent computed on caller `rawAcres` (`:1250-1251`) — rent and acres can disagree. Rotation itself is prompt 81's scope. |

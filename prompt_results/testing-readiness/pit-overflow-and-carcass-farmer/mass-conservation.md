# Mass conservation — pit-overflow and carcass farmer

## Verdict

**Unguarded.** The storage invariant is a shape/bounds check and does not detect a double-debit or mass mint on haul.

## Design intent (lat.md)

- `lat.md/invariants.md#Invariants` (`:3-5, :31-37`) promises structural, fail-fast, per-domain checks: "validates shape, bounds, uniqueness, date ordering and cross-field arithmetic, but never repairs state".
- The prompt §3.3 asserts `[[src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState]]` must reject any double-debit or mass mint on haul.

## Source verification (source-verified)

- `src/farmbench/engine/state/invariants-extra.ts:1128-1188` — `assertManureStorageState` checks only:
  - collection caps (≤12 facilities, ≤12 windrows, ≤24 hauls) — `:1132-1137`;
  - `manureStorageLastHerdKg` finite and non-negative — `:1139-1147`;
  - facility ids unique — `:1148-1151`;
  - facility kind ∈ `{pit, lagoon, stockpile}`, `capacityKg >= 1`, `0 <= levelKg <= capacityKg`, `0 <= conditionPct <= 100` — `:1152-1164`;
  - windrow facility id exists, `feedstockKg >= 1`, `turnCount >= 0`, `0 <= temperatureC <= 100` — `:1165-1176`;
  - haul `kg >= 1`, `loads >= 1`, `costCents >= 0`, `revenueCents >= 0` — `:1177-1187`.
- There is no equation tying `sum(facility.levelKg)` to cumulative generation, applications, windrow feedstock and `sum(hauls.kg)`. A haul that debits a facility twice (or mints mass by inflating `levelKg`) within the published bounds is accepted.
- `src/farmbench/engine/state/invariants.ts:70,163` calls the helper from the hub, so the gap applies to every validated tick and snapshot read.
- The *writer* is stricter than the validator: `src/farmbench/engine/manure-storage.ts:586-640` — `haulManure` rejects `kg > facility.levelKg` with `INSUFFICIENT_INVENTORY`, rejects duplicate facility ids at registration, uses a single `facilities[index]` debit with `Math.max(0, ...)`, appends one `ManureHaulRecord`, and records `saleSettled: sell` so the bulk-sale path cannot credit cash twice (`:643-660`). This is single-writer discipline, not an invariant.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** normal haul → one facility `levelKg` reduction by `Math.floor(kg)`, one `HAUL-<year>-<day>-<n>` record, one freight posting, and (when `sell`) one already-settled inventory lot. Rejections: `NOT_FOUND`, `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (`:600-617`).
- **Source-verified:** a corrupt state with, e.g., `levelKg = capacityKg` and a haul record whose `kg` exceeds all historical generation passes `assertManureStorageState` as long as the per-field bounds hold.
- **Score effect:** none at the invariant layer; a successful minted haul would post freight/revenue through `pay` and could distort inventory NAV.

## Gap

The audit's mass-conservation property is enforced by convention in `haulManure` and `drawManureFromStorage` (`:376-391`) only. A second writer or a persisted-state corruption can break it without a fail-fast signal, contrary to `lat.md/invariants.md#Invariants`.

## Fix direction (prose only)

1. Extend `assertManureStorageState` with a bounded mass ledger: track a persisted `manureStorageMassLedger` of cumulative fill, applications drawn, hauls and windrow feedstock, and assert `opening + fill - applications - hauls - windrowFeed ≈ sum(levelKg)` within 1e-8, mirroring `manure-invariants.ts#assertManureApplicationRecords`.
2. Make `haulManure` and `drawManureFromStorage` the only writers of that ledger and stamp each haul record with the pre/post level so a replay can be checked.
3. Add a regression that deliberately double-debits a facility and asserts `assertStateInvariants` throws with a storage-attributed `TypeError`.

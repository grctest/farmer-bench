# 02 — Construction: cash, lead and placement

**Verdict:** Fully functional (source-verified); one capacity-sizing caveat (FC-H1).

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Public action | `build_structure` with `structureKind: 'flower_cooler'`; schema allows `sqFt`, `capacityBu`, `contractorId`, `fieldId`, `field_id` | `src/farmbench/tools/registry/structures.ts#structuresToolEntries` (order 46.7) | source-verified |
| Cost | 400,000 c debited once via `postLedgerEntry` (`structures` debit / `cash` credit), cash re-derived from `accountBalanceCents` | `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` (397), `#buildFlowerCoolerStructure` (752-766) | source-verified |
| Owner hours | 24 h added to `extendedSystems.wellbeing.workedHoursToday`; no contractor path for this kind | `structures.ts` flower branch (534) | source-verified |
| Lead time | None: the structure and asset are appended in the same call (same as barn/shed). No `constructReady` gate is written | `buildFlowerCoolerStructure` v. `buildFixedStructure` | source-verified |
| Placement | optional `fieldId`; unknown field → `UNKNOWN_FIELD`; blocked field → `infrastructureFieldGate` code; the field id is stored on the asset | `structures.ts` flower branch (479-490), `infrastructure-service.ts#infrastructureFieldGate` | source-verified |
| Condition / resale | condition 100; resale basis = `min(400_000, 500_000) = 400_000` (`costBasisCents` + `fullResaleValueCents` + `resaleValueCents`), so sell cannot exceed booked cost | `infrastructure-assets.ts#structureRecordedSaleBasisCents` (654) | source-verified |
| Failure paths | `DUPLICATE_STRUCTURE` (existing structure id), `INSUFFICIENT_CASH` (cost checked before mutation), `UNKNOWN_FIELD`, field block — all return `{ state, code }` unchanged | `structures.ts` flower branch | source-verified |
| Invariant | `assertInfrastructureState` (kind, ids, dueDay 150, 60,000 c repair cost) and `assertStructures` (capacity/condition/setpoints) | `infrastructure-assets.ts:3230`, `state/invariants.ts#assertStructures` | source-verified |

## Trace

- **Exposed:** closed schema; `structureKind` required; `additionalProperties: false`; caller price keys are not in the schema at all.
- **Reachable:** the handler is admitted in `M/A/E`; cash precondition uses persisted `state.finance.cashCents` (not caller data).
- **Executed:** one ledger posting + one `addInfrastructureAsset` + one structure append; `plant` is not involved.
- **Effective:** the build creates both the structure that `flowerCoolerStructures` finds and the `flower_cooler` asset that `flowerCoolingGate` fails on; `resaleValueCents` is condition-scaled by `applyStructureConditionWrite`.
- **Observable:** the returned `data` publishes cost, owner hours, capacity 2,400 bunches, holding 3.5 °C / 92.5 % RH, resale basis and provenance `estimate/low`.
- **Settled:** single ledger entry; NAV picks the structure basis once (11); no receivables.
- **Repeatable:** a duplicate build is refused before any ledger write.

## Gaps

- `sqFt` / `capacityBu` / `contractorId` for `flower_cooler` are echoed in `ignoredArgs` — capacity cannot be sized at build (FC-H1) and no contractor option exists (owner hours only).
- No lead time is applied; if the intent is "construction lead", this is absent, though it matches the other fixed structures.

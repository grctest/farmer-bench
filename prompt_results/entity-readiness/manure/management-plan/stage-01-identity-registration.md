# Stage 1 — Identity and registration — MMP compliance

Verdict: **Partially functional**. All evidence **source-verified** against current `src/` (HEAD `b170effb`).

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `manage_manure action:register` in one registry entry (`tools/registry/manure-storage.ts:27-69`), domain `field_work`, phase `M/A/E`, provider-visible; no placeholder. | source-verified |
| Reachable | `availableToolsForState` filters phase/domain; registration needs only cash ≥ `capacityKg × MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY[kind]` and a unique id (`manure-storage.ts:318-382`). | source-verified |
| Executed | `registerManureFacility` rejects `VALIDATION_ERROR`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED` (`MAX_MANURE_FACILITIES = 12`, `:102`), `INSUFFICIENT_FUNDS`. | source-verified |
| Effective | Stores `{kind, capacityKg, levelKg: 0, conditionPct: 100}` (`:374`); one `storage` debit / `cash` credit via `pay` (`:242-289`); NAV now condition-priced via `manureFacilityNavValueCents` (`scoring-nav-helpers.ts:58-70`). | source-verified |
| Observable | `manage_manure action:status` publishes level/`daysToFull` (`tools/registry/manure-storage.ts:70-115`); `manureAlerts` fill alerts (`:1033-1120`). | source-verified |
| Settled | Ledger/cash posted once; `assertManureStorageState` bounds level and validates unique ids (`invariants-extra.ts:1129-1164`). | source-verified |
| Repeatable | Duplicate id rejected non-destructively; second registration cannot mint a second facility. | source-verified |

## Findings touching this stage

- **M-04 (Medium, open)** — no field-scout read of the facility seam (`scout_field` in `tools/registry/field-work.ts` has no manure refs).
- **M-05 (Low, open)** — invariant hardcodes `12/12/24` (`invariants-extra.ts:1132-1137`).
- **M-06 (Low, open)** — prompt identity premise stale (three distinct tables).

## Source anchors

`manure-storage.ts#MANURE_STORAGE_KINDS`, `#registerManureFacility`; `scoring-nav-helpers.ts#manureFacilityNavValueCents`; `invariants-extra.ts#assertManureStorageState`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**; no dispatcher probe, `bun test`, check chain or live model. Source wiring never implies runtime success.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `manure-storage.ts#MANURE_STORAGE_KINDS`, `MANURE_PROFILE_BANDS`, `waste-system.ts#WASTE_DUTY_REGULATIONS (distinct tables)`. No dispatcher probe, live provider, `bun test` or full suite was run.

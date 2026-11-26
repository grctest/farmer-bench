# Stage 01 — Identity and registration — manure pit

Gate classification: **Exposed Pass; Reachable Partial; Effective Partial (F-01, F-16)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `pit` is a priced storage kind, 12,000¢ overflow fine | `engine/manure-storage.ts#MANURE_STORAGE_KINDS:40-44` |
| source-verified: 1.2¢/kg design capacity (highest band) | `engine/manure-storage.ts#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY:208-214`, `#manureFacilityRegistrationCostCents:217-230` |
| source-verified: `MAX_MANURE_FACILITIES = 12` bounds records | `engine/manure-storage.ts:53`, `registerManureFacility:254-256` |
| source-verified: registration debits `storage` and cash once | `manure-storage.ts#pay:142-188`, `#registerManureFacility:261-279` |
| source-verified/absent: MMP status does not read `manureStorage` | `engine/manure-management.ts#manureManagementStatus:73-88` reads `compliance.manureFacilities` + `housings` only |
| source-verified/absent: no `pit` key in `MANURE_PROFILE_BANDS` | `engine/manure-application.ts:37-66` (four species profiles only) |
| source-verified/absent: scouting tools expose no facility state | `tools/registry/field-work.ts#scout_field`, `tools/registry/wildlife.ts#scout_wildlife`; only `manage_manure action:status` reads `manureStorage` |
| committed-artifact: optional NAV-neutral storage seam | `lat.md/environmental-systems.md#Manure storage and valorization:37-41` |

## Full implementation trace

Public tool/action: `manage_manure` with `action:'register'`, `kind:'pit'`, `capacityKg` (field_work, M/A/E, order 19.1); aliases `verb`, `facility_id` admitted by `fallbackArgKeysFor`/`COMMON_TOOL_ARG_KEYS`.

Schema/registration: one `manureStorageToolEntries` entry at `tools/registry/manure-storage.ts:26-197`; `TOOL_REGISTRY` uniqueness asserted at `tools/registry.ts:452-462`; generated closed schema from `input-schema-fallbacks.json` includes `action`, `verb`, `facilityId`, `facility_id`, `kind`, `capacityKg`.

Availability: no `available` predicate; phase M/A/E via `toolsForPhase`; no opening-state prerequisite, so registration is reachable in a fresh run with cash ≥ cost.

Handler → engine mutation: `registry/manure-storage.ts:44-68` validates `kind ∈ {pit,lagoon,stockpile}`, calls `registerManureFacility`; engine rejects unknown kind/negative capacity/duplicate id/cap cap/insufficient funds with registered codes, then posts a balanced `storage` debit / `cash` credit and appends a `ManureFacilityRecord` with `levelKg:0`, `conditionPct:100`.

Scheduler/Night: no registration scheduler path; `advanceManureStorageNight` reads the registered record at `finance-system.ts:147`.

Observation/alert: `manage_manure action:status` reports id, kind, capacity, level, `daysToFull`; `manureAlerts` emits `manure:full:<id>` at ≥80% fill or ≤7 days to full.

Ledger/NAV/settlement: `postLedgerEntry` at `manure-storage.ts:179`, cash recomputed via `accountBalanceCents(ledger,'cash')`; `navCore` (`engine/scoring.ts:722-743`) has no manure bucket, so the registration cost leaves NAV with no offsetting asset.

Invariants: `assertStateInvariants` → `assertManureStorageState` (`state/invariants-extra.ts:1064-1123`) checks cap 12, unique ids, allowed kinds, `levelKg ≤ capacityKg`.

Evidence class: source-verified; no runtime probe.

## Conclusion

Registration itself is real, unique, priced and invariant-checked. It does **not** gate MMP applicability: `manureManagementStatus` reads only compliance-facility instances and housings, so a 12,000 kg pit contributes zero animal units. The prompt's cross-table identity claim is therefore false as written.

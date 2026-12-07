# Stage 1 - Identity and registration

Entity: `stockpile` (Solid stockpile), one of the three `ManureStorageKind`s.

## Verdict: fully functional

`stockpile` is a first-class storage kind with its own overflow fine and its own
per-kg capacity price. Registration is a real paid mutation with bounds,
duplicate protection and cash gating.

## Evidence matrix

| Gate | Public tool/action and schema | Registration / availability | Handler | Engine mutation | Persist / invariant | Observation | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_manure` action `register` (`facilityId/facility_id`, `kind`, `capacityKg`) | no `available`/prerequisite; phase `M/A/E` | `manureStorageToolEntries` switch `register` | `registerManureFacility` | `ManureStorageState.facilities`; `MAX_MANURE_FACILITIES` invariant | `manage_manure action:status` lists facility | `pay()` posts to `storage` account; facility valued in NAV | `src/farmbench/tools/registry/manure-storage.ts:99-123`; `src/farmbench/engine/manure-storage.ts:342-390` | source-verified |
| Reachable | same | cash >= capacityKg*0.4; capacityKg >= 1; unique id | same | same | `RECORD_CAP_EXCEEDED` at 12; `INSUFFICIENT_FUNDS`; `ALREADY_CONTAINED` | rejection codes returned | cash debited once | `manure-storage.ts:352-376` | source-verified |
| Effective | kind table | `stockpile` is a key | `MANURE_STORAGE_KINDS` | `{ label: 'Solid stockpile', overflowFineCents: 8_000 }` | persisted record kind | status echoes kind | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.stockpile = 0.4` | `manure-storage.ts:89-93,317-323` | source-verified |

## Trace

- The prompt's premise that `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` all "load `stockpile`" is false for the latter two: `MANURE_PROFILE_BANDS` is keyed by species profile and `WASTE_DUTY_REGULATIONS` by waste duty. Only `MANURE_STORAGE_KINDS` and the cost table are keyed by storage kind. Recorded as SP-11 (Low).
- `MAX_MANURE_FACILITIES = 12` bounds the record set (`manure-storage.ts:110`) and is re-checked by the mass invariant.
- `manage_manure` is provider-visible (no `placeholder`), and `get_mmp_status` (compliance domain) and `get_waste_status` (operations domain) are separate `*`-phase read tools.
- Registration cost for a 10,000 kg stockpile is 4,000 ¢ versus 12,000 ¢ (pit) and 8,000 ¢ (lagoon), confirming the stockpile is the cheapest capacity.

# 03 — Protection and climate

## Scope

`build_protected_structure` and `manage_greenhouse` `enable` / `climate` with `vent` / `heat` / `closed`; capital and NAV-bearing structure records, `frostBufferC`, `advanceProtectedNight`, `advanceGreenhouseNight`, energy postings, humidity drift, disease pressure and fault recovery.

## Audit header

- Seed: `--seed 1` (recorded, not executed)
- Ruleset: `realism_v1`
- Opening: 40-acre Home place lease; no installed protected structure; no greenhouse climate state
- Horizon: 365 days
- Probe: none; source-verified only

## Evidence matrix

| Gate | Result | Source trace | Evidence class |
|---|---|---|---|
| Exposed | Pass | `build_protected_structure` is one admitted `field_work/M/A/E` entry in `cropAnimalExpansionToolEntries`. `manage_greenhouse` is one admitted `field_work/M/A/E` entry in `greenhouseToolEntries`, with no placeholder. | source-verified |
| Reachable | Pass with scale caveat | `build_protected_structure` has no prerequisite and uses cash + field; `manage_greenhouse` requires only an existing field and, for actual climate, a protected structure. On the opening field the reachable result is only 1 acre of cover; see F-03. | source-verified |
| Executed | Pass in source | `buildProtectedStructure` appends a protected-structure seam entry, creates a matching `state.structures` asset, posts capital debit/cash credit, and updates `field.protectedStructure`. `enableGreenhouseClimate` and `setGreenhouseClimate` create/update `field.greenhouseClimate`. | source-verified / not re-probed |
| Effective | Partial | `protectedYieldFactor`, `frostBufferC`, `protectedSeasonExtensionDays`, and `greenhouseSettlementDiseaseFactor` are live callers in agronomy; the cover share scales all benefits. The 1-acre structure yields only 2.5% coverage of a 40-acre field. | source-verified |
| Observable and recoverable | Pass | `get_protected_structure_status` reports profiles, covered acres, yield factor, energy and age; `manage_greenhouse status` reports mode, setpoint, humidity, degree-hours, sticky cards, beneficial releases, fault and `nextTool`; `get_observation` also exposes the greenhouse block. Faults have `service` recovery. | source-verified |
| Settled and durable | Pass | `assertGreenhouseState` validates climate bounds/modes/faults; `assertExpansionState` validates protected structure ids and requires a matching NAV asset. Energy posts through `postLedgerEntry` to utilities/cash; protected energy is settled in the Night pass. | source-verified |

## Complete stage trace

| Public tool/action | Schema / registration | Availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `build_protected_structure` | `cropAnimalExpansionToolEntries`; phase `M/A/E`; generated closed schema admits `field_id`, `kind` / `structureKind`; one structure per field | No explicit predicate; handler rejects duplicate, unknown field, insufficient cash | `buildProtectedStructure` posts capital to `structures` / cash, creates a `state.structures` asset and an `extendedSystems.protectedStructures` row, stamps `field.protectedStructure` | Structure energy is charged nightly by `advanceProtectedNight` (automation) and/or greenhouse pass; no separate scheduler order | `assertExpansionState` checks structure cap, unique ids, valid field and NAV asset; `assertGreenhouseState` confirms climate always has an owning structure | `get_protected_structure_status`; observation `protected.structures`; `get_structure_status` shows asset condition | `structures` asset in NAV; build debit/cash credit; nightly energy utilities debit/cash credit | `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `#protectedYieldFactor`, `#frostBufferC`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | source-verified |
| `manage_greenhouse action=enable` | `greenhouseToolEntries`; phase `M/A/E`; no `placeholder`; generated closed schema admits `action`/`verb`, `field_id`, `mode`, `setpointC`, `targetHumidityPct`, beneficial and lot keys | Requires a field with a protected structure; climate only exists after enable | `enableGreenhouseClimate` creates `field.greenhouseClimate` with default regime and setpoints; `setGreenhouseClimate` validates mode and bounds | `advanceGreenhouseNight` runs from `createLaborSystem`; `advanceProtectedNight` is skipped when the greenhouse energy memo exists | `assertGreenhouseState` validates mode, setpoint 2..40 C, humidity 0..100, degree hours, sticky count, release count, and faults | `manage_greenhouse action=status` reports climate/humidity/degree-hours, `greenhouseSettlementDiseaseFactor`, and `nextTool`; observation exposes `fields[].greenhouse` | Vent/heat/closed energy is posted at Night; no capital charge for enabling | `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#advanceGreenhouseNight`, `#greenhouseDiseaseFactor`; `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries` | source-verified |
| `manage_greenhouse action=climate` (`vent` / `heat` / `closed`) | Same `greenhouseToolEntries` entry | Requires an enabled climate loop | `setGreenhouseClimate` persists mode, setpoint and target humidity; no caller price/path is used | `advanceGreenhouseNight` evolves humidity/degree-hours, applies temperature and disease pressure, charges energy, and can create a controller fault | Climate state is validated by `assertGreenhouseState`; controller fault has `untilDay` and service recovery | `manage_greenhouse status` shows current state and `fault`; `nextTool` points to `action=service` while a fault is active | Nightly energy settlement; no direct cash mutation from `climate` | `src/farmbench/engine/greenhouse-climate.ts` (`setGreenhouseClimate`, `advanceGreenhouseNight`, `serviceGreenhouseClimate`) | source-verified |
| Growth effects via Night agronomy | Protected yield/frost/season helpers feed the agronomy tick | Needs a planted stand | `protectedYieldFactor` and `frostBufferC` affect yield potential/frost-gate; `greenhouseSettlementDiseaseFactor` enters the pest quality factor at `agronomy.ts` | Agronomy Night pass | Persisted in `cropStand` and `cropQuality` | `get_field_status` and `get_observation`; observation disease read uses the weaker `greenhouseDiseaseFactor` (F-13) | No direct settlement; affects future harvest yield/quality | `src/farmbench/engine/protected-cultivation.ts#protectedYieldFactor`; `engine/agronomy.ts` greenhouse settlement call | source-verified |

## Protected-footprint arithmetic

`PROTECTED_STRUCTURES` gives each greenhouse/high tunnel 1 covered acre; `protectedCoverShare` divides that by field acres. On the opening 40-acre field:

- greenhouse: 1/40 = 2.5% coverage, yield factor `1 + 0.35 × 0.025 = 1.00875`, frost buffer `4 × 0.025 = 0.1 C`, season extension `90 × 0.025 = 2.25` days;
- high tunnel: 2.5% coverage, yield factor `1.0045`, frost buffer `0.0625 C`;
- the greenhouse costs 6,000,000c and has 900c/night base energy.

No tool accepts a covered-acre footprint, and `buildProtectedStructure` refuses a second structure on the same field. This is F-03.

## Stage findings

- **F-03 (High):** protected cultivation is capped at one small footprint per field. On the opening 40-acre field a single 1-acre greenhouse is 2.5% cover, so the field-level yield/frost/season benefit is negligible relative to the 6,000,000c capital and nightly energy.
- **F-13 (Low):** the observation's field greenhouse `diseaseFactor` uses `greenhouseDiseaseFactor` (stored humidity only), while crop settlement uses `greenhouseSettlementDiseaseFactor` (weather-blended humidity plus heat degree-hours). The field read can understate settlement risk.

## Stage verdict

**Partially functional — source-verified.** The protection, climate, energy, fault and invariant machinery exists; the opening-field geometry makes the advertised protective benefit economically and agronomically marginal.

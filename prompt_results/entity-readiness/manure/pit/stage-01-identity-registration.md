# Stage 1 — Identity and registration (`pit`)

All statements **source-verified** unless labelled otherwise. No runtime probe.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Exposed | Exactly one agent-facing tool owns the seam: `manage_manure`, domain `field_work`, phase `M/A/E`, actions `register/status/haul/sell/pile/turn/apply`; `kind` enum `pit\|lagoon\|stockpile`. | `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` `:120-372`; schema `MANURE_ARG_SCHEMA` `:36-48`; no second `manage_manure` entry (uniqueness asserted at `tools/registry.ts#TOOL_BY_NAME` `:907-917`). | source-verified | Pass |
| Exposed | Provider visibility via `isAgentAdmitted` (no `placeholder`/`agentSafe:false` on the entry); exported schema and phase index derive from the same registry. | `tools/registry.ts#isAgentAdmitted` `:962-964`, `#providerVisibleTools` `:968-970`, `#exportToolSchemas` `:1157-...`, `#TOOLS_BY_PHASE` `:983-999`. | source-verified | Pass |
| Reachable | No state prerequisite is declared; availability is phase-driven, so a correct agent can call it in M/A/E of any opening state. | `tools/registry.ts#availableToolsForState` `:1054-1088`; `registry-types.ts#isToolAvailableInPhase` `:152-163`; dispatcher admission `:1146-1192`, `:1297-1326`. | source-verified | Pass |
| Effective | `pit` is a priced capacity kind: `MANURE_STORAGE_KINDS.pit` = label `Slurry pit`, `overflowFineCents: 12_000`; `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY.pit = 1.2` cents/kg; `MAX_MANURE_FACILITIES = 12`. | `engine/manure-storage.ts#MANURE_STORAGE_KINDS` `:89-93`, `#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` `:318-324`, `#MAX_MANURE_FACILITIES` `:111`. | source-verified | Pass |
| Executed | `registerManureFacility` validates kind/id/capacity/cash, rejects duplicate id and over-cap, debits registration capital via `pay`, and appends a `levelKg:0, conditionPct:100` record. | `engine/manure-storage.ts#registerManureFacility` `:343-391`; `#manureFacilityRegistrationCostCents` `:327-340`; `#pay` `:251-298`. | source-verified | Pass |
| Observable | `get_mmp_status` / `get_waste_status` / `manage_manure status` / `buildObservation` expose storage facts; note that `MANURE_PROFILE_BANDS` keys *application profiles* and `WASTE_DUTY_REGULATIONS` keys *waste duties*, not storage kinds. | `tools/registry/compliance.ts#get_mmp_status` `:777-798`; `tools/registry/operations.ts#get_waste_status` `:74-...`; `engine/observe.ts#manureReadinessObservation` `:3887-3901`; `manure-application.ts#MANURE_PROFILE_BANDS` `:37-66`; `waste-system.ts#WASTE_DUTY_REGULATIONS` `:814-866`. | source-verified | Pass |
| Settled | Registration cost is a ledger posting and changes cash once; NAV carries the condition-derated registration cost. | `manure-storage.ts#pay` `:251-298`; `scoring-nav-helpers.ts#manureFacilityNavValueCents` `:46-58`; `scoring.ts` `:789`, `:859`, `:995`. | source-verified | Pass |

## Complete trace

- **Public tool / exact schema.** `manage_manure` (`tools/registry/manure-storage.ts:124-176`). `type:object`, `additionalProperties:false`; properties `action|verb:string`, `facilityId:string(minLength 1)`, `kind:enum[pit,lagoon,stockpile]`, `capacityKg:number(minimum 1)`, `kg:integer(minimum 1)`, `distanceKm:number(minimum 0)`, `feedstockKg:integer(minimum 1)`, `windrowId:string(minLength 1)`, `fieldId:string(minLength 1)`, `dry_run:boolean`. Conditional `if {action|verb = register} then required [facilityId,kind,capacityKg]`. **Evidence: source-verified.**
- **Registration / availability predicate.** Single `TOOL_REGISTRY` entry at order 19.1, `domain:'field_work'`, `phase:'M/A/E'`, no `prerequisite`, no `available` predicate, `agentSafe`/`placeholder` unset ⇒ admitted; `toolsForPhase` uses `PHASE_CODES` normalization and the dispatcher rechecks phase and `availableToolsForSession`. **source-verified.**
- **Handler.** `case 'register'` (`:185-209`): `stringArgAny(facilityId, facility_id)`, `kind` revalidated against the three literals, `numberArg(capacityKg,0)`, then `registerManureFacility`. Failure codes `VALIDATION_ERROR`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` preserve state. **source-verified.**
- **Engine mutation.** `registerManureFacility` (`:343-391`): duplicate-id and cap checks, `manureFacilityRegistrationCostCents(kind,capacityKg) = round(capacityKg × rate)`, `pay(... 'storage')`, `withStorage` appends the facility and empty windrow/haul/massLedger seams. **source-verified.**
- **Scheduler / Night caller.** Registration is synchronous; no Night caller needed. The registered facility is subsequently read by `advanceManureStorageNight` (`engine/finance-system.ts:48,186`) and decayed by `structuresWearNight` (`finance-system.ts:161`; `finance/structure-wear-night.ts:33-46` lowers `conditionPct`). **source-verified.**
- **Persisted state / invariants.** `extendedSystems.manureStorage.facilities[]` with `id,kind,capacityKg,levelKg,conditionPct`; validated by `state/invariants.ts#assertStateInvariants` (`:200-201`) calling `state/invariants-extra.ts#assertManureStorageState` (`:1376-...`, unique ids, known kinds, `levelKg <= capacityKg`, cap checks at `:1397-1404`) and `state/manure-invariants.ts#assertManureStorageMassConservation` (`:322-375`). **source-verified.**
- **Observation / alert.** `manage_manure status` (`:210-259`) and `engine/observe.ts:3887-3901` expose id/kind/capacity/level/fill/freeboard/daysToFull/condition; `manureAlerts` (`:1169-1269`) emits `manure:full:*` and `manure:unsafe_freeboard:*` with `enablingTool:'manage_manure'`. **source-verified.**
- **Ledger / NAV settlement.** `pay` posts a balanced debit to `storage` and credit to `cash`; `manureFacilityNavValueCents` adds `round(cost × condition/100)` inside the structures bucket (not double-counted — `lat.md/scoring.md:29,41,43`). **source-verified.**

## Verdict

**Pass (Exposed / Reachable / Executed / Effective / Observable / Settled).** `pit` is a single, priced, bounded, invariant-checked facility record. One localized Exposed drift does not change the verdict: the handler's `facility_id` / `windrow_id` fallbacks are not admitted by `MANURE_ARG_SCHEMA` or `TOOL_ARG_ALIASES`, so those spellings fail boundary validation (L-01, Low; see [findings-and-fixes.md](findings-and-fixes.md)); canonical camelCase arguments work. **source-verified.**

## Resolved since prior audit

Not applicable at this stage. The prior report's registration row was already `Pass`; no prior finding maps here. **historical** lead only.

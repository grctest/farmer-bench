# Stage 5 — Health and shearing

Stage verdict: **Partially functional**.

## Scope

`husbandry_task vaccinate`, `manage_livestock treat`, `fec_test`/`drench`/`programme_status`, herd-work `weigh`/`drench`, `shear_wool`, `husbandry_task shear`, shared `woolLastShearYearIndex` and `shearReliefActive`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | both shear paths and parasite/herd-work actions registered once | source-verified |
| Reachable | sheep species and annual gate enforce arrival | source-verified |
| Executed | handlers mutate state and mint lots/records | source-verified |
| Effective | FEC uses state truth; relief only from care stamp | source-verified |
| Observable/recoverable | due/withdrawal data observable; specific ALREADY_SHEARED | source-verified |
| Settled/durable | one WOOL lot per year, inventory value in NAV | source-verified |
| Repeatable/economical | second clip rejected; relief path defective | source-verified |

## Complete trace

- **Public tool / action and schema:** `husbandry_task vaccinate`, `manage_livestock treat`, `fec_test`/`drench`/`programme_status`, herd-work `weigh`/`drench`, `shear_wool`, `husbandry_task shear`, shared `woolLastShearYearIndex` and `shearReliefActive`.
- **Registration and availability predicate:** Parasite actions (`handleParasiteActions`), `husbandry_task`, `manage_herd_work`, `shear_wool` (crop-animal-expansion.ts:148).
- **Handler:** One entry each; FEC aliases normalised; sheep/wool gates enforced in both shear paths.
- **Engine mutation:** `handleParasiteActions` uses state FEC/resistance; treat records withdrawal; `shearWool` mints one integer-lb WOOL lot; `husbandry_task shear` calls `recordCareTask`.
- **Scheduler / Night caller:** `advanceHerdWorkNight` runs sessions; fridge/withdrawal state persists across ticks.
- **Persisted state and invariants:** `shearReliefActive` reads `care.lastShear*`, not `woolLastShearYearIndex`; both shear paths share the annual gate (assertLivestock bounds lots).
- **Observation / alert:** Treatment records, FEC status and shear due dates are observable; both paths reject a second clip.
- **Ledger / NAV / settlement:** Wool lot value sits in inventory and enters NAV; heat relief reaches live condition math when the care stamp exists.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#shearWool; src/farmbench/engine/livestock-husbandry.ts#shearReliefActive; src/farmbench/engine/livestock-husbandry.ts#shearingYield; src/farmbench/engine/care.ts#recordCareTask; src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions; src/farmbench/tools/registry/animal-care.ts.

## Positive path

FEC-directed drench plus `husbandry_task shear` yields one woOL lot, a care stamp and active heat relief.

## Negative / guard path

Shear via `shear_wool` in heat: a WOOL lot appears but `shearReliefActive` stays false and the alternate shear path is blocked by the shared gate (F12-02); shear via `husbandry_task` leaves wool unsaleable until a collect call (F12-03).

## Findings raised in this stage

F12-02, F12-03. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).

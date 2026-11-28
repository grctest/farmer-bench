# Stage 5 — Health and shearing

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope

`husbandry_task vaccinate`, `manage_livestock treat`, `fec_test`/`drench`/`programme_status`, herd-work `weigh`/`drench`, `shear_wool`, `husbandry_task shear`, shared `woolLastShearYearIndex` and `shearReliefActive`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Both shear paths and parasite/herd-work actions registered once. | source-verified |
| Reachable | Sheep species and annual gate enforce arrival. | source-verified |
| Executed | Handlers mutate state and mint lots/records. | source-verified |
| Effective | FEC uses state truth; relief only from care stamp (F12-02). | source-verified |
| Observable/recoverable | Due/withdrawal data observable; specific `ALREADY_SHEARED`. | source-verified |
| Settled/durable | One WOOL lot per year for `shear_wool`; inventory value in NAV. | source-verified |
| Repeatable/economical | Second clip rejected; relief path defective (F12-02); product-clip path has no lot (F12-03). | source-verified |

## Complete trace

- **Public tool / action and schema:** `husbandry_task vaccinate`, `manage_livestock treat`, `fec_test`/`drench`/`programme_status`, herd-work `weigh`/`drench`, `shear_wool`, `husbandry_task shear`, shared `woolLastShearYearIndex` and `shearReliefActive`.
- **Registration and availability predicate:** Parasite actions (`handleParasiteActions`), `husbandry_task`, `manage_herd_work`, `shear_wool` (crop-animal-expansion.ts:148).
- **Handler:** One entry each; FEC aliases normalised; sheep/wool gates enforced in both shear paths.
- **Engine mutation:** `handleParasiteActions` uses state FEC/resistance; `treat` records withdrawal; `shearWool` (animal-enterprises.ts:232-276) mints one integer-lb WOOL lot but only writes `woolLastShearYearIndex` (245,255); `husbandry_task shear` (animal-care.ts:542-569) calls `recordCareTask` at 496 and credits wool to `productUnits`/`productUnitsByProductId` at 557-563.
- **Scheduler / Night caller:** `advanceHerdWorkNight` runs sessions; fridge/withdrawal state persists across ticks.
- **Persisted state and invariants:** `shearReliefActive` (livestock-husbandry.ts:1616) reads `care.lastShearYearIndex`/`lastShearDay` (1621-1622), not `woolLastShearYearIndex`; both shear paths share the annual gate; `assertLivestock` bounds lots.
- **Observation / alert:** Treatment records, FEC status and shear due dates observable; both paths reject a second clip.
- **Ledger / NAV / settlement:** Wool lot value sits in inventory and enters NAV; heat relief reaches live condition math only when the care stamp exists.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#shearWool:232-276; src/farmbench/engine/livestock-husbandry.ts#shearReliefActive:1616; src/farmbench/engine/livestock-husbandry.ts#shearingYield; src/farmbench/engine/care.ts#recordCareTask; src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions; src/farmbench/tools/registry/animal-care.ts:496,542-569.

## Positive path

FEC-directed drench plus `husbandry_task shear` yields one wool lot and a care stamp with active heat relief.

## Negative / guard path

Shear via `shear_wool` in heat: a WOOL lot appears but `shearReliefActive` stays false and the alternate shear path is blocked by the shared gate (F12-02); shear via `husbandry_task` leaves wool unsaleable until a `collect` call (F12-03).

## Findings raised in this stage

F12-02, F12-03. See `findings-and-fixes.md` for the ranked fixes and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624` and `b22a8a34`). The only change to `animal-enterprises.ts` since the prior audit was `pondWaterDeliveredL`; the shearing code is unchanged. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: `--seed 1` (recorded, not executed); ruleset `standard`; livestock detail `herd`; default/base opening; horizon 365 days (1460 ticks).

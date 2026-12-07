# Stage 5 - Health and shearing

Vaccination, treatment withdrawal, FEC/drench, weighing and both shearing paths must share annual and evidence gates without double-clipping.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:344`), `manage_livestock` (`livestock.ts:86`), `manage_herd_work` (`herd-work.ts:92`), `shear_wool` (`src/farmbench/tools/registry/crop-animal-expansion.ts:450`). | source-verified |
| Reachable | Pass | Species, cash, operator, session and annual gates run in handlers. | source-verified |
| Executed | Pass | Shearing writes a wool lot and annual markers; drench writes treatment/resistance state; weigh writes average weight/BCS history (`herd-work.ts:318-400`). | source-verified |
| Effective | Pass | Both shear paths check `woolLastShearYearIndex` (`animal-enterprises.ts:281-283`, `animal-care.ts:628-632`); `shearWool` records the care stamp (`animal-enterprises.ts:290`), and `recordCareTask('shear')` writes `care.lastShearYearIndex/day` (`care.ts:573-577`), which `shearReliefActive` reads (`livestock-husbandry.ts:1823-1833`). | source-verified |
| Observable/recoverable | Pass | `ALREADY_SHEARED`, withdrawal blocks, FEC programme status. | source-verified |
| Settled/durable | Pass | Wool inventory lot, `woolLastShearYearIndex`, care stamps and treatment records persist. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tools/schema: `husbandry_task`, `manage_livestock`, `manage_herd_work`, `shear_wool`.
- Registration/availability: livestock domain, phase-gated.
- Handler: animal-care shearing at `animal-care.ts:625-668`; `shearWool` at `animal-enterprises.ts:268`.
- Engine mutation: wool lot creation, herd annual marker, care records, treatment/withdrawal, drench resistance.
- Scheduler/Night caller: herd-work Night (`herd-work.ts:584`); livestock tick reads shear relief (`src/farmbench/engine/livestock-tick.ts:278`).
- Persisted state/invariants: `woolLastShearYearIndex`, `care.lastShear*`, `treatments`, `procedures`, wool inventory.
- Observation/alert: `get_welfare_report`, `get_herd_status`, FEC programme status.
- Ledger/NAV: care/procedure/vet costs post against cash; wool inventory carries value.
- Source symbol: `src/farmbench/engine/animal-enterprises.ts#shearWool`; `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** F12-02 is no longer reproduced: the care fields `shearReliefActive` reads are written by `recordCareTask`. Runtime not re-probed.

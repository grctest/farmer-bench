# Stage 9: Interaction with the forage enterprise it serves

Verdict: **Functional**. The bale loop produces graded, priced inventory that storage, feeding and sale consume.

Trace: `bale_forage`/`bale_straw` completes → `applyForageWorkOrderCompletion`
(`src/farmbench/engine/forage.ts:1223`) → `baleForage` (`forage.ts:908-1130`)
mints a provenance lot plus one ordinary `hay`/`silage` inventory lot →
`advanceForageNight` (`701-800`) ages/burns stored lots →
`storageCapacityAvailable` gates intake → feeding/sale reads the same lots.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Bale-to-feed loop is not record-only | `forage.ts:1042-1130` | Inventory lot with kg, value/kg, quality, grade, moisture and storage quality | source-verified |
| Safe band and cut moisture govern quality | `forage.ts:84-98, 953-956`; `forageBaleQualityFactor` `895-906` | Moisture above the safe ceiling discounts 25%; quality factor from baler condition/completion |
| Wet bales create a combustion loss or dock at Night | `forage.ts:731-800` | Seeded burn, kg removed, loss posted, notice | source-verified |
| Storage capacity gates where bales go | `storageCapacityAvailable` gate `forage.ts:997-1020` | `STORAGE_FULL` names the next storage or `sell_forage` | source-verified |
| Contractor baling is a reachable priced alternative | `src/farmbench/tools/registry/machinery/hire-contractor.ts:781` (`baling: 'bale_straw'`), `contractorPoolCrewDays`, `bookContractor` (`src/farmbench/engine/contractor-capacity.ts`) | Yes, with its own crew-day pool and quote | source-verified |
| Custom baling is not an alias of owning | contractor booking is a separate priced path; owned baling consumes the baler's wear/fuel | Distinct cost authorities | source-verified |

## Notes

- The hay grade is stamped by `harvestQualityOverlay` plus a mustiness cap
  (`forage.ts:1048-1075`) so a later sale prices the same provenance.

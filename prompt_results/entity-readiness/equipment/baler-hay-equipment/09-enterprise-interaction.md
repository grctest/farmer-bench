# Stage 9 — Interaction with the forage enterprise it serves

**Stage verdict: Fully functional**

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `manage_forage` (`schedule` mow/rake/bale, `test`, `set_budget`, `status`) at order 24.85; `sell_forage` (markets, order 51.9); `hire_contractor {service:'baling'}`; `manage_storage`; `get_observation`. | source-verified |
| Registration / availability | `FORAGE_OPERATIONS = ['mow_forage','rake_forage','bale_forage']`; bale_forage requires the `forage_field` effect from manage_forage; `sell_forage` M/A/E; `hire_contractor` hidden when external labor disabled; `baling` is a published contractor service. | source-verified |
| Handler | `registry-work-order-forage.ts#forageToolEntries`; `forage.ts#applyForageWorkOrderCompletion`, `#baleForage`, `#advanceForageNight`; `markets.ts#sell_forage`; `hire-contractor.ts#hireContractorToolEntry`. | source-verified |
| Engine mutation | `baleForage` mints one inventory lot (`productId 'hay'`/`'silage'`, kg) plus a provenance `ForageLotRecord` with moisture, quality, grade, combustionRiskPct; marks the windrow `baled`; pays storage cost. Straw path in `crop-operations.ts` converts residue to straw-bedding inventory. | source-verified |
| Scheduler / Night caller | `scheduler/index.ts` completion → `applyFieldOperationCompletion` → forage settlement; blocked bale requeues and reverses costs; `forage.ts#advanceForageNight` applies nightly spoilage/combustion/quality/test results. | source-verified |
| Persisted state / invariants | `state.extendedSystems.forage.fields/lots/tests`, `state.inventory` hay/silage lots with `grade`, `storageQuality`, `testedRfv`; invariants bound lots/quantities/grade. | source-verified |
| Observation / alert | `projectForageWindrows`, `combustionRiskReadouts`, `forageAlerts`, `buildObservation` `forage` slice; `FORAGE_COMBUSTION` notice names `manage_forage`/`sell_forage`. | source-verified |
| Ledger / NAV | Intake posts `storage` debit; combustion posts balanced `losses`/`inventory`; `sell_forage` prices from catalog `hay`/`silage` base price × RFV/spoilage, ignores caller prices, enforces hold/lien/contract/wet-bale gates; inventory enters NAV via `collectRawSums`. | source-verified |

## Gate assessment

- **Exposed / Reachable** ✅ — bale lots are visible and sellable; custom baling (`hire_contractor baling`, 1,400¢/acre base, 24 crew-day pool, peak week 30) is reachable and charged, with `manage_forage` as its enabling tool (recorded-only booking + real work via the gated forage tool — not decorative).
- **Executed** ✅ — a `bale_forage` order produces persisted inventory and a graded provenance lot; `bale_straw` converts residue into straw bedding; the windrow is consumed once.
- **Effective** ✅ — 15–18% safe band and 20–30% harvest moisture govern quality and value; wet bales create a nightly combustion loss and quality dock; storage capacity (`storageCapacityAvailable`) gates intake with `STORAGE_FULL` and a next-storage hint.
- **Observable / recoverable** ✅ — combustion risk and blocked-bale notices name the enabling tool; RFV test revalues the lot at sale; `sell_forage` refuses a wet/held/pledged lot with specific codes.
- **Settled / durable / repeatable** ✅ — one lot per bale, single-writer ids (`canonicalForageInventoryLotId`), balanced combustion posting, persisted across ticks; every sale outlet uses the same settled-price/moisture gates.

## Evidence matrix

| Loop step | Source |
|---|---|
| Bale lot + provenance minted | `forage.ts#baleForage:1132–1230` (source-verified) |
| Moisture/quality/grade on lot | `forage.ts#baleForage:1175–1183`, hayGrade `1145–1168` |
| Storage capacity gate | `forage.ts:1087–1117`, `storage-logistics.ts#storageCapacityAvailable` |
| Night combustion loss/quality dock | `forage.ts#advanceForageNight:824–905` |
| Sale path gates + price | `markets.ts#sell_forage:732–807` (wet-bale block `788–795`) |
| Custom baling alternative | `contractor-capacity.ts` (`baling`: 1400¢/ac, 24 crew-days); `hire-contractor.ts:208,794` |
| Feed value | `forage.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG` closure/budget paths (`:732–742,1675`) |

**Core-loop note:** this is a bale-to-feed/sale loop with quality, storage and cash consequences, not a record-only bale counter.

Back to the [pack index](README.md).

# Stage 3 — Hauling, composting and land return (`mmp`)

**Verdict: Partially functional.** Hauling, composting and finished-compost land return are complete, mass-balanced and settled once; `applyFinishedCompost` delegates to `soil-amendments.ts#applySoilAmendment` and applies the shared setback/winter gates. The gap is the **direct** facility→field spread path: `apply_manure` gates on the herd pool, so stored mass whose herd is gone can only return through the 3-turn/60-day compost chain (MMP-M4). No runtime probe was performed.

**Evidence frame:** seed `1`, `standard`, default opening, 365-day horizon (recorded). All current statements **source-verified**.

## Evidence matrix

| Gate | Claim / source symbol | Evidence class |
|---|---|---|
| Exposed | `manage_manure` actions `haul|sell`, `pile`, `turn`, `apply` with per-action required clauses (`tools/registry/manure-storage.ts:156-174`); `apply_manure` (`tools/registry/manure.ts:837-849`), `sell_bulk_lot` (`:924-935`) | source-verified |
| Reachable | Facility must exist with `kg ≤ facility.levelKg` (`manure-storage.ts:764-771,876-883`); windrow must be `cured` and field known (`:997-999`); 24-haul/year and 12-windrow caps (`:111-113`); owner-hour gate for `pile`/`turn` (`tools/registry/manure-storage.ts:76-98`) | source-verified |
| Executed | `haulManure` (`manure-storage.ts:747-859`); `buildCompostPile` (`:862-933`); `turnCompost` (`:936-982`); `applyFinishedCompost` (`:985-1153`) → `applySoilAmendment` (`soil-amendments.ts:222-366`); `apply_manure` (`tools/registry/manure.ts:215-832`) | source-verified |
| Effective | Whole-kg mass drawn from both herd pool and facility (`removeManureFromPool:404`, `drawManureFromStorage:472`); `COMPOST_FINISHED_SHARE=0.55`, `COMPOST_TURNS_REQUIRED=3`, `COMPOST_CURE_DAYS=60` (`manure-storage.ts:102-104`); field `soil` updated with efficacy-scaled N/P/K (`manure-storage.ts:1105-1130`, `tools/registry/manure.ts:702-710`) | source-verified |
| Observable | `manage_manure action:status` windrows/hauls, `turnDue`, `alerts`; `manureAlerts` cured/turn-due; `get_manure_applications` (`tools/registry/observe.ts:1143-1177`); `buildObservation` applications with `efficacyFactor`/`setbackWarnings` (`observe.ts:3928-3950`) | source-verified |
| Settled | Haul `pay(storage, cash, freight, …, revenue)` mints an already-settled zero-book-value lot (`manure-storage.ts:812-848`); `sell_bulk_lot` retires it without a second credit (`tools/registry/manure.ts:66-89`); compost amendment posts `fertilizer`/`cash` (`soil-amendments.ts:319-354`) | source-verified |
| Durable | Mass ledger and cap invariants (`state/manure-invariants.ts:322-375`, `invariants-extra.ts:1376-1465`); windrow ids use cumulative `windrowFeedKg` + active suffix (`:887-896`); haul ids use year/day/count (`:788-799`) | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `manage_manure`: closed `MANURE_ARG_SCHEMA` with `additionalProperties: false`; `haul`/`sell` require `facilityId`+`kg`; `pile` requires `facilityId`+`feedstockKg`; `turn` requires `windrowId`; `apply` requires `windrowId`+`fieldId`; `kg` and `feedstockKg` are integers ≥1, `distanceKm ≥ 0`. The handler also accepts `verb` as an alias for `action` (`tools/registry/manure-storage.ts:36-176,183`).
- **Registration / availability predicate.** Single `manage_manure` entry, domain `field_work`, phase `M/A/E` (`manure-storage.ts:120-128`); dry-run admitted via `field_work`.
- **Handler.** `haul/sell` selects the catalog `manure` product price when its base unit is `kg`, else `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` (`manure-storage.ts:266-282,725`); `pile`/`turn` call `manureOwnerHourGate` then charge 1.5 h each (`tools/registry/manure-storage.ts:31-34,302-342`); `apply` delegates to `applyFinishedCompost` with `context.seed` (`:344-365`).
- **Engine mutation.** `haulManure` checks facility mass (authoritative even after the herd is sold), freight via `freightCostCents`, cash sufficiency `cash + revenue ≥ cost`, debits both pools, posts the net, and appends a `ManureHaulRecord` with `saleSettled: sell` (`manure-storage.ts:747-859`). `buildCompostPile` stamps feedstock species (`dominantManureSpecies:514`), `finishedKg = floor(feedstock × 0.55)` and `lostKg` (`:909-924`). `turnCompost` enforces a ≥7-day interval (`:950-954`). `applyFinishedCompost` validates profile, calls `applySoilAmendment`, then applies setback (incl. unknown-distance penalty), winter and weather-derived frozen/snow assessment, computes nutrients from `windrow.feedstockSpeciesId`, scales by `efficacyFactor`, writes field soil with `applyNutrients`, removes the windrow and returns `finishedKg`/`lostKg` (`:985-1153`).
- **Scheduler / Night.** `advanceManureStorageNight` cures windrows on Night (`manure-storage.ts:626-677`, called at `finance-system.ts:186`); no spread work order exists — direct applications are synchronous handler mutations.
- **Persisted state / invariants.** `ManureHaulRecord`, `CompostWindrowRecord`, `DrawnApplicationRecord`, `ManureMassLedgerState`, `SettledManureLotState` (`manure-storage.ts:66-179`); invariants check windrow feedstock reconciliation and mass conservation (`state/manure-invariants.ts:338-375`).
- **Observation / alert.** cured windrows and turn-due alerts (`manure-storage.ts:1245-1267`); `get_manure_applications`; observation `manureReadiness.applications` (`observe.ts:3928-3950`).
- **Ledger / NAV.** Haul revenue is credited once; `sell_bulk_lot` retires the settled lot with `revenueCents: 0` and a lien guard (`tools/registry/manure.ts:66-101`); compost cash cost is posted once per field/day (idempotency at `soil-amendments.ts:254-263`); no NAV asset is minted for the zero-book-value haul lot.

## Finding on this stage

- **MMP-M4 (Medium):** `applyManure` refuses `manureKg > herd.manureKg` (`tools/registry/manure.ts:255-262`) before any storage draw (`:719`). Because `haulManure`/`buildCompostPile` explicitly treat facility level as the stored-mass authority after the herd is sold (`manure-storage.ts:767-770,879-882`), a full facility behind an empty herd cannot be direct-spread; recovery requires `pile → turn×3 → cure 60 d → apply`. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md#mmp-m4-medium-stored-facility-mass-cannot-be-direct-spread-once-the-herd-pool-is-empty).

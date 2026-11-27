# Stage 9 — Interaction with the forage enterprise it serves

Scope: bale → storage → feed value/sale, moisture/quality band, combustion loss, storage capacity, contractor alternative. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime **not re-probed**.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: a bale-to-feed/sale loop exists from `manage_forage bale_forage` into `hay` inventory, feed reserve top-up and `sell_forage`. The contractor baling alternative is a cash sink that mints no bale; storage capacity and combustion are not enforced.
- Economic result: moisture/quality affect lot value at baling but weakly at sale; profitability not verifiable.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `bale_forage` mints provenance lot and ordinary `hay` inventory lot | source-verified | `baleForage` `engine/forage.ts:496-557`; `applyForageWorkOrderCompletion` `:598-661` | pass |
| Hay lot feeds herd reserve | source-verified | `topUpWinterReserve` consumes product `hay` from inventory `engine/livestock-nutrition.ts:845-866`; `creditCareReserves` requires an inventory lot `engine/care.ts:379-420` | pass |
| Hay lot can be sold at state-derived price | source-verified | `sell_forage` `tools/registry/markets.ts:441-534` uses catalog price × RFV; `sellSpotLot` `engine/markets.ts:654-760` consumes lot and posts cash | pass, but quality dock weak (BALER-005) |
| 15–18% safe band and 20–30% harvest moisture govern quality | committed-artifact intent vs source | `FORAGE_CROPS.alfalfa.targetMoisturePct = 18` `forage.ts:29-36`; cut seeds 55–88% `:263-265` | **partial** (BALER-015) |
| Wet bales create combustion loss / quality dock at Night | source-verified partial | quality dock at baling `:476-484` and spoilage at Night `:368-392`; **no combustion path** | **partial** (BALER-003) |
| `storageCapacityAvailable` gates bale destination | committed-artifact intent vs source | `storageCapacityAvailable` `engine/storage-logistics.ts:229` is called only by `tools/registry/storage.ts:711,717,1128,1156`; `baleForage` charges per-kg storage cost only (`forage.ts:513-520`) | **fail** (BALER-010) |
| Custom-hire contractor is reachable with its own cost and real effect | committed-artifact intent vs source | `hire_contractor service=baling` `tools/registry/machinery.ts:888-1426` maps `baling → bale_straw` (`:1224-1235`) but only harvest/spray/till get field effects (`:1236-1316`); cash/fuel/wear still post (`:1317-1406`) | **fail** (BALER-002) |

## Full trace

- **Public tool/action + exact schema** — `manage_forage action=schedule|status|test|budget` `tools/registry-work-order-forage.ts:33-167`; `sell_forage` `tools/registry/markets.ts:441-534` (keys `product`, `quantityKg`, `lotId`); `hire_contractor` `tools/registry/machinery.ts:888-1426` (keys `service`, `fieldId`, `acres`, `startDay`, `bookOnly`) [source-verified].
- **Registration / availability predicate** — `manage_forage` domain `field_work`; `sell_forage` domain `markets`; `hire_contractor` domain `machinery` and gated by `externalLaborAllowed(state)` at `tools/registry.ts:510-512` [source-verified].
- **Handler** — `applyForageWorkOrderCompletion` settles `forage_field` effectData; `hire_contractor` immediate path books capacity, computes rate, posts cash, and builds a `complete` work order with `operation='bale_straw'` but no forage/bale mutation (`machinery.ts:1192-1426`) [source-verified].
- **Engine mutation** — `baleForage` mints lots, marks windrow `baled`, charges storage; `advanceForageNight` spoils and revalues on lab result (`forage.ts:336-445`) [source-verified].
- **Scheduler / Night caller** — Night `advanceForageNight` via shared pass `labor-system.ts:597`; contractor bookings settle in Night `settleDueContractorBookings` (`lat.md/v6-remediation.md:31-35`) [source-verified].
- **Persisted state + invariants** — `extendedSystems.forage` fields/lots/tests/budget (`forage.ts:170-176`), caps and `assertForageState` (`state/invariants-extra.ts:744-748,1051-1079`); inventory lot ids unique (`state/invariants.ts:807`) [source-verified].
- **Observation / alert** — `manage_forage status` publishes lots, moisture, quality, RFV, cover days and alerts (`tools/registry-work-order-forage.ts:103-163`); `get_contractor_market` exposes eight weeks of rates/capacity (`tools/registry/machinery.ts:844-884`) [source-verified].
- **Ledger / NAV settlement** — storage cost posted at baling (`forage.ts:513-520`); sale posts `cash`/`crop_sales` and consumes lot (`markets.ts:714-754`); NAV inventory bucket includes hay lots (`scoring.ts:452-460`) [source-verified].
- **Exact source symbols** — `baleForage`, `applyForageWorkOrderCompletion`, `availableForageKg`, `forageCoverDays`, `forageAlerts` (`forage.ts:448-560,598-661,743-815`); `sell_forage` (`tools/registry/markets.ts:441-534`); `topUpWinterReserve` (`livestock-nutrition.ts:845-866`); `hire_contractor` (`tools/registry/machinery.ts:888-1426`).
- **Evidence class** — [source-verified] code; [committed-artifact] intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | schedule/status/test/sell/contractor tools registered once [source-verified] |
| Reachable | Pass | windrow state, inventory and contractor capacity are state-derived |
| Executed | Partially | own-baler loop executes; contractor baling produces no bale |
| Effective | Partially | feed and sale consume persisted hay; no combustion or capacity gate |
| Observable + recoverable | Pass | status/alerts disclose lots, cover, contractor market [source-verified] |
| Settled + durable | Pass | hay lots and sale postings persist; NAV inventory bucket includes them |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

BALER-002 (High), BALER-003 (Critical), BALER-005 (High), BALER-010 (Medium), BALER-015 (Low). See `findings-and-fixes.md`.

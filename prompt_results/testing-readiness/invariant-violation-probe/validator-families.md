# Validator families

All statements are **source-verified** in this checkout. Message strings are quoted verbatim from
the throw sites; no runtime probe was executed in this re-run. Docs basis: `lat.md/invariants.md`,
`lat.md/simulation.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/finance.md`,
`lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/livestock.md`,
`lat.md/livestock-systems.md`, `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`,
`lat.md/land-water.md`, `lat.md/community-welfare.md`, `lat.md/error-model.md`.

## Hub gate — `assertStateInvariants`

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 127) is the single
composition root. It first requires `schemaVersion === 1`, then runs ~80 focused checks in a fixed
order (clock, unique ids, non-negative values, memory, finance, insurance, land, leases,
conditions, crop/animal care, power parity, drainage, history, harvest summaries, diversification,
delegation, farm plans, imagery, land enterprise, programs, incidents, sprayer hygiene, standing
duties, security, value-added, operations log, verification, tillage, livestock, apiary, food
safety, events, markets, elevator, storage, structures, ledger, compliance, waste, scheduled
items, aid filings, work orders, soils, chemical state, stands, community, co-op, sensing/water,
foundation seams, advanced systems, grid quality, extended sub-seams, infrastructure, bin entry,
drying, dryer assets, harvest log, upkeep ledger). The delegates are guard functions; source review
found no state writes in the hub or the sampled delegates, and the dispatcher commits only after
the hub returns (`dispatcher.ts:1618-1640`).

Representative guards and the exact code/message they emit:

| Crafted invalid state | Guard that fires | Thrown code / message (source-quoted) |
|---|---|---|
| `schemaVersion = 2` | hub prologue, `invariants.ts:128` | `TypeError: state schemaVersion must be 1` |
| clock/day/phase contradiction | `assertClock` via hub `invariants.ts:131` | `TypeError` (clock guard) |
| cash ≠ ledger cash | `assertSummaryInvariants`, `invariants.ts:247` (every tick) / `assertFinance` via hub | `TypeError: ledger cash must equal the finance cash balance` |
| unsafe `finance.cashCents` | `assertSummaryInvariants`, `invariants.ts:250` | `TypeError: finance.cashCents must be a safe integer` |
| negative/unsafe year, ticks, debt, operating line | `assertSummaryInvariants`, `invariants.ts:253-271` | `TypeError: state contains a negative or unsafe quantity: …` |
| bad work-order coverage | hub wrapper `invariants.ts:178-187` | `TypeError: work order <id> coverage is invalid: <underlying message>` |

Where the hub actually runs (all call sites verified by grep):

- `src/farmbench/engine/tick.ts#runTick:116-118` — after every tick **when `validate` is true**
  (default true). The cheap `assertSummaryInvariants` always runs (line 109).
- `src/farmbench/engine/facade.ts#endPhase:329-342` — `validate = validateAlways || phase === 'night'`;
  the hub runs on the pre-tick state at line 333 and the flag is forwarded to `runTick`.
- `src/farmbench/engine/facade.ts#createRun:218`, `#restoreRun:278`, `#applyFieldZones:382` —
  admission gates on creation, restore and zone commit.
- `src/farmbench/engine/scheduler/index.ts#runScheduler:1578` — **unconditional on every scheduler
  pass, i.e. every phase tick**. See F-1 in `findings-and-fixes.md`.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore:1620` — after every non-read-only dispatch,
  wrapped into `VALIDATION_ERROR` / `reason: 'INVARIANT_VIOLATION'` (lines 1626-1638).
- Persisted reads: `persistence/snapshot-storage.ts#parseSnapshotRow:354`,
  `persistence/run-store.ts:1054`, `persistence/run-manifest.ts:114`,
  `cli/commands/verify-run.ts:28`.
- Other writers: `engine/effects.ts:115`, `tools/registry/machinery-repair.ts:463`,
  `engine/scenario.ts:831`, `src/_elysia/app/src/routes/runs.ts:881`.
- **Not** in `src/farmbench/engine/facade.ts#snapshot:431-439` (see F-4).

## Foundation and org hierarchy — `assertOrgHierarchy`

`src/farmbench/engine/delegation.ts#assertOrgHierarchy` (line 145), reached from
`invariants-extra.ts#assertDelegationState:680-681` (hub line 149). It validates the persisted
`workerSeam.managerId` **before** `managerFor` heals it (`delegation.ts:76-85,153-189`), so
corruption is attributed rather than silently rewritten.

| Crafted state | Guard (source line) | Thrown code / message |
|---|---|---|
| employed worker with owner id | `delegation.ts:146-152` | `TypeError: duplicate owner worker id W-owner` |
| `managerId === self` | `delegation.ts:169-171` | `TypeError: worker <id> manages itself` |
| unknown `managerId` (not owner, not known) | `delegation.ts:172-176` | `TypeError: worker <id> has an unknown manager <managerId>` |
| employed non-foreman as manager | `delegation.ts:177-183` | `TypeError: manager <id> is not a supervisor` |
| reports over span | `delegation.ts:191-198` | `TypeError: manager <id> exceeds span of control (n > max)` |
| cycle A→B→A | `delegation.ts:215-225` | `TypeError: delegation hierarchy contains a cycle` |

Spans: `OWNER_SPAN_OF_CONTROL = 10` (`delegation.ts:34`), `FOREMAN_SPAN_OF_CONTROL = 5`
(`delegation.ts:38`). `assignReport` converts a failed hierarchy check into a coded result
`{ok:false, code:'HIERARCHY_INVALID'}` (`delegation.ts:252-257`) rather than committing.

**By-design exception, not silent corruption:** a manager who left employment but is still a known
worker id is deliberately healed to the owner (`delegation.ts:153-156`); this is documented in
`lat.md/state-seams.md` and is not a "non-foreman supervisor" acceptance.

## Scheduler coverage — `assertCoverageInvariants`

`src/farmbench/engine/scheduler/work-orders.ts#assertCoverageInvariants` (line 1455), called from
`advanceWorkOrder:1327` and wrapped by the hub (`invariants.ts:178-187`) for every persisted order.

| Crafted coverage | Guard (source line) | Thrown code / message |
|---|---|---|
| unsorted runs | `work-orders.ts:1503-1506` | `RangeError: coverage runs must be sorted and non-overlapping` |
| overlapping runs (nested included) | `work-orders.ts:1507-1517` | `RangeError: coverage runs must be sorted and non-overlapping` |
| `doneAcres > acres` or negative/NaN | `work-orders.ts:1458-1464` | `RangeError: coverage doneAcres must be within [0, orderAcres]` |
| `progressPct` inconsistent with `doneAcres` | `work-orders.ts:1465-1468` | `RangeError: progressPct must equal doneAcres/orderAcres*100` |
| more than 512 runs | `work-orders.ts:1472-1474` | `RangeError: coverage runs exceed the run cap` |
| invalid/oversized rectangle or >100,000 cells | `work-orders.ts:1481-1502` | `RangeError: coverage runs must be valid non-empty rectangles` / `… exceed the cell cap` |
| zone progress outside 0..100 | `work-orders.ts:1521-1525` | `RangeError: zone progress for <zoneId> must be within 0..100` |

`WORK_ORDER_MASK_CELL_CAP = 100_000` (`work-orders.ts:896`), `WORK_ORDER_MASK_RUN_CAP = 512`
(`work-orders.ts:899`), `MAX_COVERAGE_COLS = 316` (`work-orders.ts:905-907`). Above the caps,
`advanceWorkOrder` switches to legacy permille bands, stamps `coverage.maskDetail`, and emits the
fallback through the caller-supplied sink (`work-orders.ts:1276-1305`, `noteMaskFallback:917-923`).
In production the sink **is** supplied: `scheduler/index.ts:1116-1131` pushes an effect
`WORK_ORDER_MASK_FALLBACK`; `workOrderCoverageNote:1426` exposes `mapState`/`reason`/`capValue` to
`observe-views.ts#workOrderCoverageSlice:2077-2082`, so the fallback is disclosed rather than
silent. `doneAcres` stays authoritative.

Unknown work-order operations are rejected in two places: `assertWorkOrders`
(`invariants.ts:909-911`, `TypeError: work order <id> has an invalid operation`) and the tool
registry (`tools/registry-work-orders.ts:911`). Effect-data/operation coupling is checked at
`invariants.ts:962-989`. Note two reserved operations, `store_grain` and `draw_grain`, are members
of `WORK_ORDER_OPERATIONS` (`work-orders.ts:96-100`) but have no queue-backed settlement path;
they are not minted by the storage tools, so a crafted state carrying them would pass the hub.

## Ledger — `assertLedgerBalanced`

`src/farmbench/engine/ledger.ts#assertLedgerBalanced` (line 438) is called by `assertLedger` from
the hub (`invariants.ts:172`); `postLedgerEntry` (`ledger.ts:150`) calls `validatePostingEntries`
and its own balance check on every posting.

| Crafted posting | Guard (source line) | Thrown code / message |
|---|---|---|
| global debits ≠ credits | `ledger.ts:447-451` | `TypeError: ledger does not balance: debits … != credits …` |
| single posting debits ≠ credits | `ledger.ts:467-469` | `TypeError: ledger posting <id> is not balanced` |
| empty or duplicate `onceKey` | `ledger.ts:470-480` | `TypeError: ledger posting <id> has an empty once key` / `TypeError: duplicate ledger once key …` |
| forged account row vs journal | `ledger.ts:491-506` | `TypeError: ledger account <id> does not match its journal` |
| posting to unregistered account | `ledger.ts:508-513` | `TypeError: ledger journal posts to unregistered account <id>` |
| posting into a closed period at/before watermark | `ledger.ts:161-168` | `TypeError: ledger period closed at tick <n> rejects further postings` |
| unsafe account total | `ledger.ts:210-211` | `RangeError: <name> must be a safe integer` |

Money guards: `core/money.ts#assertSafeInteger:15-20` rejects non-safe integers and normalises
`-0`; `assertNonNegativeInteger:27-35` rejects negative/fractional physical quantities while
signed money stays legal; `addSafeIntegers:38-46` checks both operands and their sum for overflow;
`allocateMoney:95-154` distributes signed cents by largest remainder with an index tie-break so
splits sum exactly. No off-by-one or wrap path was found in these primitives.

## Livestock, environment, domains

- **Herd/apiary** — `invariants-livestock.ts#assertLivestock` rejects non-negative reserve/output
  fields (`:540-545`), `healthPct` outside 0..100 (`:546-549`), `sowHead` above
  `MAX_SOW_HEAD = 8` (`:552-561`), apiary `healthPct`/`population`/`miteLevel` 0..1/
  `placementFactor` 0..2/`queenStatus === 'recovering'` ⇔ `requeenUntilTick` (`:566-623`),
  and persisted colony/herd high-water marks behind live ids (`:626-658`). `assertApiaryContracts`
  (`:763`) enforces settlement/kind/id rules.
- **Housing caps** — `HERD_HOUSING_CAPS` lives in `engine/livestock-constants.ts` and is enforced
  at the tool/buy boundary by `engine/housing.ts#checkHousingCapacity`, **not** by the hub.
  Over-capacity head is priced through welfare and mortality rather than rejected; this is
  documented in `lat.md/livestock.md` / `lat.md/livestock-systems.md` and is a by-design
  non-rejection, not silent corruption.
- **Waste** — `invariants-waste.ts#assertWasteState` (`:7`) bounds collection day 1..365 and not in
  the future (`:10-25`), requires a spills array (`:27-29`), unique non-empty ids, positive
  quantity, real field id, `reportingThresholdStatus === 'unconfigured'`, and a clock that matches
  `clockAtTick` (`:32-54`).
- **Manure/storage** — `manure-invariants.ts#assertManureApplicationRecords` enforces per-acre ×
  acres = total within 1e-8 (`:82-105`); `#assertManureManagementPlanState` checks filing years and
  five-year retention (`:143-319`); `#assertManureStorageMassConservation` (`:322`) requires
  facility level = filled − applied − hauled − windrow-fed − clamped within 1 kg (`:340-356`),
  collection caps (`:357-364`) and reconciled windrow feedstock (`:365-374`).
- **Water/sensing** — `invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`
  caps collections at `MAX_ROUND5_ENTRIES = 400` (`:67`), forecast horizon 1..3650 (`:336-338`),
  `usedMl ≤ annualLimitMl + 1e-9` (`:368-370`), well `capacityLpm > 0` and
  `pumpingLevelM ≥ staticLevelM` (`:384-391`), and irrigation events naming a real field.
- **Community** — `invariants-community.ts#assertFoodBankIntake` (`:80-85`) requires
  `dailyCapUnits === FOOD_BANK_DAILY_INTAKE_CAP_UNITS` and `remainingUnits ≤ dailyCapUnits`;
  `assertCommunityEquipmentLoans`, `assertSubscriptions` and `assertReputation` are also delegated
  from the hub (`invariants.ts:191-196`).
- **Welfare / "pathway"** — no `assertPathway*` symbol exists under `engine/state/` (source grep).
  Welfare is a derived settlement score (`livestock-welfare.ts#welfareIndex`), not a hub check;
  the hub bounds the seam fields that feed it. Readers should not expect a pathway validator.
- **Domains** — `active-domains.ts#assertDomainCapabilities` (`:155-163`) throws when a domain is
  enabled by state but its proving state is absent. `availableToolsForState`
  (`tools/registry.ts:1066-1067`) filters tools by `prerequisite` via `hasDomain`, so an inactive
  domain's mutation tool is hidden rather than returning a domain error. The guard is called from
  `facade.ts:220,280,334,384` and throws a plain `Error` (F-2).

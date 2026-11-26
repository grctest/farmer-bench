# Verification — skid loader (`skid_loader`) audit

## Contract coverage

| Prompt requirement | Covered where |
|---|---|
| Read all non-test `lat.md/*.md` + root `README.md` + `CHANGELOG.md`; current map used, `plans/`/`deferred/` not used for status | All 50+ non-test `lat.md/*.md` files read directly; `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` treated as implementation map; `plans/` and `deferred/` not consulted |
| SOURCE-FIRST, prior audits only for IDs/probes | Findings derived from current `src/` before any prior-audit lookup; grep of prior audit folders found no `skid_loader` reference; no prior status copied |
| No `bun test`, full `check` chain, live provider, dispatcher probe | Explicitly not run; runtime marked `not re-probed` |
| Seed / ruleset / opening / horizon recorded | Seed 7 anchor, `standard`, canonical opening, 365 days / 1460 ticks — recorded in `README.md` and each stage header |
| 7 gates applied; unwired helpers/notices not loops | Every stage has an evidence matrix with a Gate column; helper callers checked in each stage trace |
| Full trace TOOL_REGISTRY → … → invariants | Repeated per stage: registry/availability, handler, engine mutation, scheduler/Night, persisted state/invariants, observation/alert, ledger/NAV, exact symbols with line numbers, evidence class |
| One overall verdict + separate technical/economic | `README.md`: Partially functional overall; technical Partially functional; economic Not verifiable |
| Ranked findings with fix + positive/negative regression | `findings-and-fixes.md`: 12 findings, each with exact file/symbol fix and two scenarios |
| Deliverables only in the target folder | All writes confined to `entity-readiness/equipment/skid-loader/`; no source/test/catalog/config/lat.md modified |

## Evidence-label ledger

| Label | Used for |
|---|---|
| `source-verified` | Every claim in stages 1–12 and findings, derived by direct reads of `src/farmbench/**` with file:line symbols; source-derived arithmetic in stage 12 |
| `committed-artifact` | Published reference figures quoted only as dated context (`docs/reference/scripted-year-baseline.json` via `lat.md/validity-evidence.md`); explicitly **not** proof of current loader behavior |
| `runtime-probed` | **None** — dispatcher probes were not authorized |
| `historical` | Prior audit status not used; none asserted |

No runtime success is asserted from source-only inspection. No seed's generic profitability is treated as proof of skid-loader profitability.

## Gate-by-gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `skid_loader` catalog identity/prices/tier/lead exact (`equipment.json:410-435`); all named tools registered once, names unique (`tools/registry.ts:380-441`), provider-visible (`:520-522`), schemas admit handler args (`input-schema-fallbacks.json`); `construct` in both operation tables |
| Reachable | Partial | Loader can be bought/leased with cash; status/observation available; 0-day delivery immediate; **but** construct orders require a field and cannot target structures (`SL-001`), and per-machine capability gating is absent (`SL-003`) |
| Executed | Partial | Dispatcher validates, normalizes, deduplicates and routes (`runner/dispatcher.ts:1169,1387,798-846`); handlers mutate state; scheduler/Night systems run (`tick.ts:30,35`); **but** construct completion has no effect (`SL-001`) |
| Effective | Partial | Wear/fuel/breakdown/service/lay-up/repair/resale/auction helpers are exact and consume state; **but** loader construction output never changes structure condition/resale (`SL-001`, `SL-002`), capability scope is fleet-wide (`SL-003`), attachment states absent (`SL-004`) |
| Observable + recoverable | Pass/Partial | Status/condition/hours/fuel/attachment/resale readouts, deadlines, alerts and enabling tools present; specific non-destructive rejection codes; **partial** for cold-start and dry-tank pre-flight gates (`SL-009`, `SL-010`) |
| Settled + durable | Pass | Ledger postings once, cash from ledger, machine/structure ids and money bounded by invariants, resale in NAV buckets, snapshots revalidated on read |
| Repeatable + economical | Partial / Not verifiable | Source-level persistence of hours/condition/calibration/year stamps; guard paths fail safely by inspection; no runtime season; no loader revenue path in source, so economy cannot be established |

## Callers / rollback / duplicates / schema / units / horizon checks

- **Helper callers:** `applyMachineWear` (machinery-system.ts:232,249; scheduler/index.ts:1597), `weatherWearMultiplier` (machinery-system.ts:180,232,249; scheduler/index.ts:1578), `machineFuelBurnL` (machinery-system.ts:198,450; machinery.ts:971), `breakdownHazard` (machinery-system.ts:204), `machineHoursUntilService` (machinery.ts status; observe-views.ts:1020; observe-alerts.ts:718; shop.ts:209), `repairDowntimeDays`/`repairQuoteCents` (machinery-repair.ts:170,181; machinery-system.ts:1154; shop.ts:262,271), `auctionRealisedGrossCents`/`auctionSettlement` (machinery-auction.ts:180,189,224; machinery.ts:1312; structures.ts:106), `calibrationOverdue` (machinery-system.ts:472,477,644,778), `failedStorageSpoilageFactor` (household-night.ts; market-system.ts:308). Helpers with no live production caller were not counted as loops.
- **Rollback:** all rejection branches in the traced handlers return the original `state`; the only state-changing rejection is the covenant marker on lien-blocked sale (`tools/registry/machinery.ts:532`), which posts no money or condition.
- **Duplicate registrations:** `TOOL_REGISTRY` asserts unique names (`registry.ts:432-441`); each skid-loader relevant tool appears once; no placeholder shadow for these names.
- **Schema parity:** generated schemas from `input-schema-fallbacks.json` expose `used`, `financed`, `equipmentId`, `machineId`, `litres`, `grade`, `conditionGain`, `vendor`, `express`, `reservePriceCents`, `ballastKg`, `tyrePressureKpa`, `operation`, `structureId`-family keys where handlers read them; `lay_up_machine` has a hand-written closed schema; `runner/tool-validation.ts#validateToolArgs` enforces the dispatch schema and `registry-types.ts#normalizeToolArgKeys` maps aliases.
- **Caller-controlled economics:** buy/lease prices, diesel quote, repair quote, auction hammer, commission, transport, relist fee and lay-up cost are all engine/catalog-derived; caller `reservePriceCents` is a seller constraint, not a price. Caller `conditionGain` and `litres` are bounded; no caller price reaches cash.
- **Units/integers:** cents are safe integers; refuel litres require `Number.isSafeInteger`; machine condition bounded 0..100; fuel litres rounded to 0.01 L for burn; no fractional-cent NAV seam was found in the traced paths.
- **ID uniqueness:** machine ids from `nextSequenceNumber` with duplicate check (`tools/registry/machinery.ts:83-90,359-363,729-733`); work-order ids from ordered length; auction listing ids from machine + tick; notice ids deduplicated with `uniqueNoticeId`.
- **Phase/horizon:** buy/lease/repair/refuel/configure/calibrate/sell/auction are M/A/E; `schedule_maintenance` is E; Night runs machinery lay-up/cold exposure/maintenance and finance lease payments; 365 days / 1460 ticks from `core/calendar.ts`; no horizon falling outside the year was found for loader mechanics.
- **Tick persistence:** hours, condition, service clock, calibration stamps, lay-up year and cold-exposure counters are state fields written through engine helpers and covered by the invariant hub on tick and persisted reads.

## Explicitly not run / not claimed

- No `bun test`, `bun run check`, `bun run reference:check`, or any other check chain.
- No `createRun` → `createSession` → `invokeTool` dispatcher probe, fixed-seed or otherwise.
- No live model provider or network access.
- No claim of a profitable or terminal-reachable skid-loader season; no claim that a committed artifact proves today's source behavior.
- No modification of source, tests, catalogs, configuration, `lat.md/`, or sibling entity folders.

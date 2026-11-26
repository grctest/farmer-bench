# Stage 13 — Profit, invariants and repeatability (fixed-seed 365-day apiary)

Verdict: **Partially functional / economic result Not verifiable.** Technical loops are largely source-wired; the seed-specific apiary profit cannot be established from source alone and no runtime probe was authorized. Findings: HB-01, HB-03, HB-06, HB-08, HB-09, HB-13.

## Public tool/action and exact schema

Full `manage_bees` action set plus `buy_livestock` (rejection), `sell_product` (honey), contract actions and read tools. All use generated closed schemas from `registry.ts:380-429`; `TOOL_REGISTRY` uniqueness asserted at `:432-441`; `providerVisibleTools` at `:520-522`; `exportToolSchemas` at `:586-644`.

## Registration and availability predicate

No duplicate `manage_bees` registration: `apiaryToolEntries` (`tools/livestock/apiary.ts:41-53`) is the only one; `beesToolEntries` registers only `get_bee_treatment_guard` (`tools/livestock/bees.ts:19-91`); `foundationToolEntries` registers `get_apiary_quality` (`tools/registry/foundation.ts:123-129`). `manage_bees` has no state predicate and is callable in `M/A/E`; `sell_product` is livestock-domain-gated (`registry.ts:485-495`); harvest is evening-only (`registry-apiary-harvest.ts:60-66`).

## Handler

Dispatcher path: `invokeTool` (`runner/dispatcher.ts:798-820`) → `invokeToolInternal` (`:823-869`) → `invokeToolCore` (`:881+`) with phase/availability checks (`:1073-1135`), 3-identical-failure lock (`:1137-1152`), shape and schema validation (`:1154-1179`), then `normalizeToolArgKeys(args)` at `:1384-1389`. Idempotency key = hash(name, args, phase, day, year) + optional `callId` (`:774-793`); replay returns the cached envelope without re-mutating (`:838-842`). Handler exceptions are typed as `VALIDATION_ERROR`/`HARNESS_ERROR` (`:1390-1407`).

## Engine mutation

The canonical 365-day season is `createRun` → `createSession` → `runTick` 1,460 times with `createApiarySystem` assembled (`dispatcher.ts:390`, `systems.ts:145,187-189`, `tick.ts:26-43`). Source-verified arithmetic for the persona:

| Item | Source | Value |
|---|---|---|
| Establishment | `catalog/data/apiary/apiary.json` + `registry-livestock-bees.ts:135-177` | 25,000¢/hive debit, ≤30 hives |
| Winter ration | `bees.ts:76-82,1101-1129` | 15 kg target, syrup/honey draw, deficit accrual |
| Varroa | `bees.ts:986-990`, `apiary-quality.ts:88-99` | 0.001/day catalog base × seasonal gain 26, peak ~day 190 |
| Treatment | `registry-livestock-bees-actions.ts:517-527` | 42+14 days = 56-day withdrawal (224 ticks) |
| Queen | `catalog/data/apiary/apiary.json`, `bees.ts:830-852` | 0.175/yr at days 1/120/240; requeen 25 days |
| Winter loss | `calibrated-livestock.ts:283-321,363+` | 25–35% band, modulated by feed/mites/queen |
| Honey grades | `apiary-quality.ts:123-175` | A/B/C/processing × 1.0/0.9/0.72/0.4 |
| Pollination fee | `calibrated-livestock.ts:283-350`, `registry-apiary-contracts.ts:145-152` | 6,500–9,000¢ band, 7,750¢ baseline, ±10% seeded bid |
| Horizon | `tick.ts:26-43` | 365 days, 4 phases/day |

**These are source-derived identities, not a runtime profitability proof.** No dispatcher call was executed, so no seed-specific apiary NAV, cash path or terminal outcome was observed.

## Scheduler / Night caller

`runTick` validates invariants after every tick (`tick.ts:102-104`); night apiary work (winter loss, contract settlement, storage/taint) runs in `createApiarySystem` (`bees.ts:1143-1163,1230-1441`); all nightly domain passes run on owner-only farms too (`labor-system.ts#runNightDomainPasses`, per `lat.md/machinery-labor.md:23`).

## Persisted state and invariants

`assertStateInvariants` (`invariants.ts:89-119`) composes 12 unique-id collections including apiary colonies (`:815`), safe-integer/non-negative sweeps (`:918-925`), ledger cash == `finance.cashCents`, apiary contract correctness (`invariants-livestock.ts:415-516`) and apiary depth checks (`:343-412`). Persistence revalidates on read (`persistence-formats.md`), and snapshots are hash-chained (`persistence.md`).

## Observation / alert

`buildObservation` (`observe.ts:1669+`) includes apiary slices only when colonies exist (`:1787`), alerts from `apiaryAlerts` via `observe-views.ts:2150`, opportunities with enabling tools (`profit-opportunities.ts:142-145`), and `get_apiary_quality`/`get_bee_treatment_guard` read tools.

## Ledger / NAV settlement

Every apiary money path is a balanced posting: establishment (25,000¢), feed (inventory→apiary), treatment (chemical/inventory), forced-treatment condemnation (losses/inventory), extraction wage (labor/cash), harvest value (inventory/livestock_sales), pollination settlement (cash/livestock_sales). NAV includes the `apiary` asset bucket (`scoring.ts:552`, haircut `:662`) and honey-grade adjustment (`:379-385`). `scoreFarmRun` returns both bases (`:813+`). Published whole-farm reference figures are committed artifacts (`README.md:3-5`: seed 3 profitable; `CHANGELOG.md`), not entity-specific or runtime-probed here.

## Guard-path outcomes (source-derived, not probed)

| Guard | Source outcome |
|---|---|
| `buy_livestock species=bees` | `VALIDATION_ERROR` + redirect, state unchanged (`registry-livestock-sales.ts:1130-1136`) |
| 31st colony | `CAPACITY_EXCEEDED` before any debit (`registry-livestock-bees.ts:128-134`) |
| Treatment with supers on | `LABEL_VIOLATION` unless `force`; forced treatment condemns honey and docks standing (`registry-livestock-bees-actions.ts:440-454,539-602`) |
| Treatment inside withdrawal | `VALIDATION_ERROR` (`registry-livestock-bees-actions.ts:430-439`) |
| Smoke-tainted honey | Taint ≥55 accumulates (`apiary-quality.ts:46,73-85`), ≥25% taint → processing ×0.4 (`honeyGrade:123-175`); **but caller can override at harvest (HB-01)** |
| Sprayed bloom | Drift health loss 5, standing hit, 25% contract dock (`bees.ts:900-930,1351-1369,1442-1490`) |
| Mowed flower strip | 45-day 0.7 nectar multiplier (`apiary-quality.ts:691-720`), no immediate death (HB-09) |
| Dead-colony contract | Delivery requires live colony (`bees.ts:1340-1345`); no-delivery booking fee bounded at 25% |
| Duplicate hive id | `invariants.ts:815` fails at next tick; split path can self-block after losses (HB-03) |

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | One registry, closed schemas, no shadow registration | source-verified |
| Reachable | Pass | All actions reachable with state-derived prerequisites | source-verified |
| Executed | Pass | Dispatcher validation/normalization/idempotency path | source-verified |
| Effective | Partial | Mixed caller input and dock defects (HB-01,HB-06,HB-13) | source-verified |
| Observable + recoverable | Partial | Split readiness can mislead (HB-02) | source-verified |
| Settled + durable | Partial | Settlement truth partly caller-controlled (HB-01) | source-verified |
| Repeatable + economical | Fail/Not verifiable | ID collision (HB-03); no runtime seed proof | source-verified + not re-probed |

## Findings

HB-01, HB-03, HB-06, HB-08, HB-09, HB-13. See `findings-and-fixes.md`.

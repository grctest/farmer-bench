# Stage 1 — Orientation

Verdict: **Partially functional** (source-verified). Due births, newborns,
colostrum window/reserve, mineral flags, copper risk, and dam-side dystocia are
published before the window closes; two disclosure inconsistencies remain
(herd-status alert requires reserve > 0; observation copper alert assumes
`mineral-mix` regardless of the lot actually held).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `get_herd_status` (herdId?, detail, cursor, limit) | `foundationToolEntries`, phase `*`, order 130; `availableToolsForState` phase filter only | `invokeE2` → `herdStatus` | none (read) | n/a | reads `herd.colostrum`, `herd.minerals`, `herd.breeding`, treatments | row fields `colostrum`, `minerals`, `dystociaRisk`, `withdrawal`, alerts incl. `COLOSTRUM_WINDOW_OPEN`, `CALVING_RISK` | none | `tools/registry/foundation.ts:135,358-499,1006-1050` `foundationToolEntries`, `herdStatus` | Partial — pass with alert gap |
| `get_observation` | observe domain, phase `*` | `buildObservation` | none (read) | rebuilt per round by provider loop | same seams | colostrum alert `colostrum:window:<herd>` when `windowOpen && unFed>0` (no reserve condition); mineral-deficiency and copper alerts | none | `engine/observe-alerts.ts:2755-2822`; `engine/observe.ts#buildObservation` | Partial — copper alert assumes cattle bag |
| `assess_mineral_status` / `assess_copper_risk` reads | w3 read tools, phase `*` | dry-run reads via `mineralStatus`, `assessCopperPoisoning` | none | n/a | `herd.minerals`, feed catalog | `mineralStatus`, copper band + `recommendedProductId` | none | `tools/registry/w3-read-tools.ts:508,539-571` | Pass (read-only) |
| `get_livestock_movements` | foundation order 131, phase `*` | `movementReport`/`movementPage` | none | n/a | `herd.movements` (birth/death rows) | paged movements | none | `tools/registry/foundation.ts:1052-1074` | Pass |

## Trace

- `colostrumStatus` (`engine/livestock-nutrition.ts:351-370`) derives
  `windowOpen = ageDays <= COLOSTRUM_WINDOW_DAYS` (2) from persisted
  `lastBirthYearIndex/Day`; `get_herd_status` launches `COLOSTRUM_WINDOW_OPEN`
  only when `windowOpen && reserveL > 0 && newborns > calvesFed`
  (`foundation.ts:475-485`) with `enablingTool: give_colostrum`. A herd with
  newborns unfed but zero reserve gets the observation alert
  (`observe-alerts.ts:2755-2767`, reserve not required) but **not** the
  herd-status alert — inconsistent disclosure (Low, CN-G4 in findings).
- Dam-side risk: `damSideDystociaRisk` (`engine/care.ts:794`) is published on
  every herd row (`foundation.ts:358,461`); the `CALVING_RISK` alert fires only
  for `breeding.status === 'bred' && !sireWeightKnown` (`foundation.ts:487-498`),
  enabling `manage_livestock` + `requires: assist_birth`. CN-E confirmed at
  current owner; sire-known herds show the numeric `dystociaRisk` field but no
  alert (Partial).
- Minerals: `mineralStatus` (`livestock-nutrition.ts:186-206`, state-derived
  inventory/flags/days-since) is published per herd (`foundation.ts:418`) —
  CN-B confirmed. The observation copper alert at `observe-alerts.ts:2784-2801`
  calls `assessCopperRisk({productId:'mineral-mix', quantityKg: herd.minerals.inventoryKg})`
  **unconditionally**, so a sheep herd holding a `sheep-mineral` reserve can be
  shown a high/severe copper band dose-sized from the wrong bag; the adjacent
  pre-feed disclosure (`2802-2822`) correctly checks inventory lots first.
  Medium friction (CN-G3c).
- Due-birth timing: `observe-alerts.ts:1744` publishes “N day(s) from calving;
  check colostrum and housing” (grep-verified), and `get_herd_status` publishes
  `breeding.daysBred`. Calving **date** itself is not a published field; agents
  must subtract `BREEDING_WINDOWS.gestationDays - daysBred` themselves.

## Gates

Exposed ✓ (one entry each; `TOOL_BY_NAME` throws on duplicates per
`lat.md/tools.md`). Reachable ✓ (phase-`*` reads). Executed ✓ (pure reads).
Observable: Partial (gaps above). Settled: n/a reads.

# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified` and `runtime-probed`.

## Runtime dispatcher probes (fixed seed 1)

P1, P3, P4 and P5 used `createRun({ seed: "1" })` + `createSession` +
`invokeTool` (the same dispatcher path an agent uses). P2 also called the
`seededBriefingRumours` helper directly; P6 used the scripted dispatcher
runner; P7 used the CLI. Probe scripts lived outside the repo (`/tmp`) so
`src/` was untouched.

### P1 — Orientation (seed 1, day 1, morning)

- `availableToolsForState(...)` contains
  `get_observation`, `get_info_network`, `get_advice`, `attend_event`,
  `get_events` → all `true`.
- `get_observation` → `code: OK`; `data.rumours.length: 7`.
  First row: `price`, `sourceTag: neighbour_coffee`, `confidence: 0.38`,
  `reliability: 0.45`, `calibratedReliability: 0.45`,
  `evidenceStrength: 0.8500992043678808`, `observedDay: 1`, `claimDay: 0`,
  `stale: false`, `stateChange: false`.
- `get_observation.data.info` → `absent` (fresh run).
- `get_info_network` → `code: OK`; keys include `rumours`,
  `knowledgeFlags`, `catalogue`; `knowledgeFlags: []`, `rumours: 0`,
  `catalogue.events.length: 5`, `catalogue.adviceSources.length: 8`.

### P2 — Seeded generation and trust signal (seed 1)

- `seededBriefingRumours('1', 0, 1, undefined, market)` → length `7`.
- Two calls with same args → byte-identical (`true`); seed `'2'` differs
  (`true`).
- Reliability table: `price 0.45`, `local_yield 0.6`,
  `elevator_queue 0.7`, `contractor_availability 0.65`,
  `land_equipment_sale 0.75`, `programme_deadline 0.5`, `weather_claim 0.35`.
- `rumourReliability('price') = 0.45`.
- `rumourTruthRate(0.5) = 0.5`; `clampRumourDraw(0.5) = 0.5`;
  `rumourTruthRate === clampRumourDraw` → `true`.
- Day 1 price rumour: `claimDay: 0`, `claim` absent (0 closes).
- Days 4–8 price claims appear: day 4 `hog unchanged`, day 5 `alfalfa
  unchanged`, day 6 `wheat down`, day 7 `hay up`, day 8 `cut_flowers up`
  (from the `to` close day).

### P3 — Event attendance and orientation after attendance (seed 1)

- Morning `attend_event { eventId: "resistance_management_workshop" }` →
  `WRONG_PHASE`, `detail: "event runs in afternoon"`.
- Morning `attend_event { eventId: "grain_rescue_training" }` → `OK`,
  `attendance: { ownerHoursCost: 3, feeCents: 6000,
  flagId: "grain_rescue_training", recorded: true }`,
  `knowledgeFlags: ["grain_rescue_training"]`; cash `9,994,000`;
  `workedHoursToday: 3.25`.
- Repeat → `ALREADY_ATTENDED`.
- `end_phase` to `afternoon`, then
  `attend_event { eventId: "resistance_management_workshop" }` → `OK`,
  flags `["resistance_management_workshop"]`.
- After attendance `get_observation.data.info` appears:
  - `knowledgeFlags[0]`: `{ flagId: "grain_rescue_training", reduction: 0.25,
    appliedFidelityMultiplier: 0.75, appliedTerm: "advice-error-band",
    appliesTo: "advice-fidelity", expiresAt: null,
    enablingTool: "attend_event" }`.
  - `eventOffers` has 5 rows with `flagReduction` / `alreadyAttended` /
    `enablingTool: "attend_event"`.
- `get_info_network` after attendance: `knowledgeFlags:
  ["grain_rescue_training"]`, `rumours: 0`, `catalogue.events.length: 5`;
  events carry only `{eventId, ownerHours, feeCents, flagId, phase}`.

### P4 — Knowledge flag effect on advice (seed 1, A/B)

Session A: no flag. Session B: attend `grain_rescue_training`, then
`get_advice(extension_bulletin, yield)`.

| Read | baseline | with flag |
|---|---|---|
| `get_advice` code | `OK` | `OK` |
| `observation.value` (yield) | `-0.2` | `-0.15` |
| `observation.errorBand` (yield) | `0.5` | `0.25` |
| `observationFidelity` (price/corn) | `0.76` | `0.57` |
| `observation.value` (price/corn) | `378.97` | `401.53` |
| `observation.errorBand` (price/corn) | `103.75` | `82.5` |
| `decisionUsable` | `false` (provisional) | `false` (provisional) |
| `advisoryOnly` | `true` | `true` |

Engine helpers: `knowledgeFlagReduction('grain_rescue_training') = 0.25`,
`adjustedRiskRate(1, ['grain_rescue_training']) = 0.75`,
`adjustedRiskRate(0.5, ['grain_rescue_training']) = 0.375`.

### P5 — Settlement price multiplier (seed 1, corn 460 cents)

`adviceSalePriceMultiplier` on the two P4 price observations:
baseline value 378.97 → multiplier `0.99` → 455 cents; with-flag value 401.53
→ multiplier `0.99` → 455 cents; `samePrice: true`.

### P6 — Fixed-seed 365-day scripted dispatcher year (seed 1)

`runScriptedFarmYears('1', 1, 'dispatcher', prelude)` where the prelude calls
`attend_event(grain_rescue_training)` and
`get_advice(extension_bulletin, yield)`:

- `completedYears: 1`, `cropYears: ['corn_early']`
- `navCents: 9062948`
- `harvestedCropLots: 0`, `soldCropLots: 0`
- `finalKnowledgeFlags: ['grain_rescue_training']`, `adviceReads: 1`
- `finalHash: e1faa92d65a5a21491dcb915a01a0106c8e1a0f37b4aeb4de45cd3a537532612`
- wall clock ~3,325,611 ms

### P7 — CLI smoke (seed 1)

`bun run farmbench smoke --seed 1` → `m0_noop_clock_smoke`, 4 phases advanced,
`finalClock: {yearIndex: 0, day: 2, phase: "morning"}`, seed echoed `"1"`.

## Source anchors and live-caller chains

| Symbol | File | Live caller chain | Notes |
|---|---|---|---|
| `seededBriefingRumours` | `src/farmbench/engine/info-network.ts:349` | `tools/registry/observe.ts:370` (`get_observation`); `info-network.ts:843` (`townBoardRumours` → UI) | decision-support only |
| `RUMOUR_RELIABILITY` | `src/farmbench/engine/info-network.ts:170` | `info-network.ts:182` (`rumourReliability`) → `rumourItem:245` and `seededPriceRumourClaim:309` | consulted by generation |
| `rumourTruthRate` | `src/farmbench/engine/info-network.ts:157` | none in `src/`; public barrel + `api-manifest.json` only | deprecated alias of `clampRumourDraw` |
| `rumourItem` | `src/farmbench/engine/info-network.ts:232` | `seededBriefingRumours:373` | |
| `seededPriceRumourClaim` | `src/farmbench/engine/info-network.ts:261` | `seededBriefingRumours:380` | price-tag claim only |
| `FARM_EVENT_OFFERS` | `src/farmbench/engine/info-network.ts:638` | `tools/registry/info-events.ts:4`, `tools/registry/info-economy.ts:7`, `eventOfferReadouts:790` | |
| `attendEvent` | `src/farmbench/engine/info-network.ts:596` | `tools/registry/info-events.ts:87` (`attend_event`) | |
| `knowledgeFlagReduction` | `src/farmbench/engine/info-network.ts:695` | `adjustedRiskRate:710` → `info-advice.ts:599` (`get_advice`) | live advice-fidelity consumer |
| `adjustedRiskRate` | `src/farmbench/engine/info-network.ts:710` | `tools/registry/info-advice.ts:599` | only caller; `baseRate = 1` |
| `knowledgeFlagReadout(s)` | `src/farmbench/engine/info-network.ts:749,766` | `engine/observe.ts:5726` (`buildObservation` `info` slice) | |
| `eventOfferReadouts` | `src/farmbench/engine/info-network.ts:786` | `engine/observe.ts:5729` (`buildObservation` `info` slice) | gated on `infoNetwork` existing |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | `tools/registry/observe.ts:357` (`get_observation`) | `info` slice missing on fresh run |
| `informationNetworkSnapshot` | `src/farmbench/tools/registry/info-economy.ts:144` | `tools/registry/observe.ts:1634` (`get_info_network`) | `rumours: info.rumours` = 0 always |
| `adviceSalePriceMultiplier` | `src/farmbench/engine/market-advice.ts:563` | `tools/registry-work-orders.ts` (`sell_spot`) | consumes `signal.observation.value` |
| `adviceObservation` | `src/farmbench/engine/info-network.ts:424` | `tools/registry/info-advice.ts:640` | applies fidelity to value + errorBand |

## `lat.md` references verified

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Advice and rumours` | yes |
| `lat.md/tool-plumbing.md:71` (network snapshot publishes rumours) | yes (sentence current, but snapshot's `rumours` is dead) |
| `lat.md/information-programs.md:13` (`rumourTruthRate` sets truth frequency) | yes (sentence current, contradicted by code) |
| `lat.md/tools.md:33` (`buildObservation` projection) | yes |
| `lat.md/marketing-channels.md:47` (advice sale cap) | yes |
| `lat.md/web-client.md:930` (town board rumour reliability) | yes |

## Untouched areas

- `src/`, `tests/`, catalogs, config and `lat.md/` were not modified.
- No `prior/` or `probes/` directory existed in the report folder; none was
  created.

## Implementation verification (2026-12-30)

All commands were run from the repo root `/workspace/farmer-bench`. Targeted
only: no full-suite run, no golden/reference regeneration, no `api:manifest`
rebuild.

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/tools/rumour-trust-signal.test.ts` | **12 pass / 0 fail** (new regression suite for F1–F9) |
| `bun test tests/unit/engine/enh-slice-23b.test.ts` | **5 pass / 0 fail** (updated `rumourTruthRate` + `confidence`) |
| `bun test tests/unit/tools/town-board-readout.test.ts` | **7 pass / 0 fail** |
| `bun test tests/unit/tools/info-observation-honesty.test.ts` | **5 pass / 0 fail** |
| `bun test tests/unit/engine/waste-rumour-ancillary.test.ts` | **11 pass / 0 fail** |
| `bun test tests/unit/engine/contractor-transaction-wellbeing-network.test.ts` | **19 pass / 0 fail** |
| `bun test tests/unit/final-workers-advice.test.ts` | **6 pass / 0 fail** (sell_spot signal path unchanged) |
| `bun test tests/unit/tools/advisor-standing-weighting.test.ts` | **5 pass / 0 fail** |
| `bun test tests/unit/tools/information-economy.test.ts` | 14 pass / 1 fail — `sensor-tightened tMinC keeps a signed p10 below zero` expects `tMinC.p90 >= 0`, got `-2.7`. Unrelated pre-existing weather-forecast failure in untouched code; not caused by this work. |

### Static checks

| Command | Result |
|---|---|
| `bunx biome check` on the 12 touched files | **0 errors** (7 pre-existing warnings: `noShadow`, one unsafe optional-chain suggestion in the existing `sell_spot` malting branch) |
| `bunx tsc -p tsconfig.tmp-rumour.json --noEmit` (scoped to the touched files; `include` limited to `info-network.ts`, `info-state.ts`, `info-common.ts`, `info-events.ts`) | Finished in ~31 s. **0 diagnostics in any touched file**; the transitive dependency graph currently reports 97 pre-existing errors in unrelated modules (`agronomy.ts`, `animal-enterprises.ts`, `water-operations.ts`, `weather.ts`, `workforce.ts`, `invariants-extra.ts` legacy sections, etc.). A wider scoped config (12 files) exceeded the 300 s timeout — environment-limited. |
| `lat check` | Exit 1 with **259 pre-existing errors** across the repo (missing unit-test sections, long section-leading paragraphs). **No `information-programs` errors**; the single `tool-plumbing` hit is the pre-existing "Land and manure" paragraph at line 73. The five new `info-network.ts` anchors and all new sentences validate. |

### Fixed-seed probes (seed `"1"`, dispatcher path)

Scripts lived in `/tmp` (not committed). Re-run against the fixed code:

- `bun /tmp/probe-rumour.ts` — day 1 morning:
  - `get_observation`: 7 rumours; first row `confidence 0.45 === reliability
    0.45`, `id: "rumour:0:1:price"`; `info` slice present with
    `eventOffers.length === 5` (F4, F6).
  - `get_info_network`: `rumours` is an array of 7 (not `0`), `eventOffers 5`,
    `knowledgeFlagFidelityFloor 0.15`, `attendance 0` (F3, F9).
  - `attend_event grain_rescue_training` → `attendanceRecord {eventId,
    flagId, yearIndex: 0, day: 1, phase: "morning"}`; `get_info_network`
    echoes `attendance.length === 1` (F7).
- `bun /tmp/probe-flags.ts` — knowledge-flag scoping (F5):
  - `extension_bulletin` / `yield`: `observationFidelity` 0.76 → 0.57 with
    `grain_rescue_training`.
  - `paid_weather_service` / `weather`: 0.81 → 0.81 (unaffected).
  - `market_analyst` / `price`: 0.5 → 0.5 (unaffected).
- `bun /tmp/probe-sell.ts` — day 8 evening, corn inventory, closes 450→500 (F1,
  F8):
  - rumour `rumour:0:8:price` claim `corn up`; `seededBriefingRumours` with
    tradeable `['corn']` always chose `corn`.
  - `sell_spot` plain: price 451, revenue 4508.
  - `sell_spot` with `rumourRef`: price 453 (`rumourPriceMultiplier` 1.0045),
    revenue 4528.
  - forged `rumourRef` → `UNKNOWN_ID`; wrong-crop rumour →
    `RUMOUR_SUBJECT_MISMATCH`.

### Intentional behaviour changes

- `sell_spot` now accepts an optional `rumourRef` (validated against the seeded
  briefing rumours for the run/day) that applies a bounded price factor. When
  omitted, all existing sale behaviour is unchanged.
- `rumourTruthRate` signature changed from `(number) => number` to
  `(RumourTag) => number` (truth frequency for a tag).
- `RumourItem.confidence` now equals the published reliability band.
- Knowledge-flag advice fidelity is scoped to the mapped advice source kinds.
- `informationNetworkSnapshot.rumours` is now an array of seeded briefing
  rumours instead of the never-written `0` counter.
- `attend_event` persists `infoNetwork.attendance` records and echoes them.

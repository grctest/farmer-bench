# 08 — Evidence and settlement

_Stage 8: does the fixed-seed probe show each active domain validated, offered and automated
at settlement, or is coverage cosmetic?_

## What the probes show (seed 1, public tool surface)

| Domain | Validated (probe 02) | Offered (probe 01) | Automated / Night (probe 03) | Visible in observation |
|---|---|---|---|---|
| farm | yes (`soils`) | yes (`crop`) | yes (`irrigation_timer` executed) | yes |
| livestock | yes (`livestock`) | yes (`herd`, `health`, `poultry`, …) | yes (head 60→57) | yes |
| apiary | yes (`livestock`) | yes (`bees`, top of slice) | yes (population 19958→19832) | yes (`apiary` view) |
| bees | yes (`apiary contracts`) | yes (`bees`) | yes (apiary system) | yes |
| machinery | yes (`conditions`) | no surfaced lever | pass runs (not exercised) | yes (`get_machinery_status`) |
| storage | yes (`structures`) | yes (`sell_structure`, `storage`) | pass runs (`advanceInfrastructureNight`) | yes (`storage` view) |
| manure | yes (`compliance`) | **no** | yes (facility 0→1 kg) | yes (`manureReadiness`) |
| aquaculture | yes (`expansion`) | `pond` only via `get_profit_levers` | pass runs; stocking season-gated | yes (`ponds` view) |

So coverage is real, not cosmetic, for **validation** and **Night automation**; it is partial
for **opportunity discovery** (manure absent; aquaculture/machinery not surfaced).

## Live-caller re-confirmation (all `source-verified`)

- `activeDomains` → `hasDomain` → `dispatcher.ts:1306` (prerequisite gate) and
  `registry.ts:1105` (`availableToolsForState`); also `observe.ts:6029` (observation domains).
- `assertStateInvariants` → `dispatcher.ts:1660` (every mutating call), `tick.ts:122`
  (every validated tick), `snapshot-storage.ts:378` (persisted read), `facade.ts:221,281,337,386`.
- `visibleProfitOpportunities` → `observe.ts` / `observe-views.ts:625` / `providers/prompt.ts:374`
  / `profit-levers.ts:42`. Pure, recomputed per call (no cache).
- `runNightAutomations` → `scheduler/index.ts:2326`, reached on every Night tick.

## Settlement / year-scale evidence

A full 365-day live dispatcher year with all eight optional domains active was **not** run in
this environment (~10 s+ per simulated day; see [verification.md](verification.md)). The
committed seed-1 references that were inspected for context:

- `docs/reference/scripted-year-baseline.json` — seed 1, `days: 365`, `outcome: completed`,
  opening NAV 351,106,38c, terminal NAV 12,064,668c, `finalHash`
  `362bcd64…`. It is a scripted-year reference with no optional-domain activation and does
  **not** report per-domain coverage; it cannot substitute for an activated-domain live year.
- `realism/bench/bench.json` — seed 1, 1460-tick benchmark artifact (used by the tick bench).

What we can say at settlement from the probes:

- Each active domain's validator is on the same gate that runs after each dispatcher call and
  before snapshot persistence, so a corrupt value in a newly active domain cannot reach
  valuation silently.
- Each active domain's Night pass runs on the shared tick when the dispatcher advances to the
  Night phase; the execution is logged in `lastAutomationNight` when a rule fires and the
  notice is appended to `state.notices`.
- The gap that remains at settlement is discovery: manure has no lever, and aquaculture's lever
  is not shown in the observation slice, so an agent can finish a year with those domains
  active but never advertised.

## Verdict for this stage

**Coverage verified at probe scale (validation + Night + activation); opportunity coverage is
partial.** The full-year settlement claim remains unprobed for active optional domains and is
recorded as a limitation, not a pass.

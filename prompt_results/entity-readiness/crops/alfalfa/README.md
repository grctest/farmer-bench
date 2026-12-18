# alfalfa — FarmBench individual-entity readiness audit

Entity: `alfalfa` ("Alfalfa (perennial forage)"), the only perennial annual-catalog
forage crop. Task: `prompts/plan-prompt/crops-14-alfalfa.md`. Re-run against
current source with no runtime probe.

## Persona / evidence record

- Fixed seed declared: **`1`** (declared only; no dispatcher run performed).
- Ruleset: **`realism_v1`** — single realism mode; `SPATIAL_DEFAULTS` has
  `zonesEnabled: true`, `gridEnabled: true`, `cellM: 1`.
- Opening: **`standard`** canonical opening.
- Horizon: **365 days / 1 crop year** (benchmark scored horizon). Multi-year
  statements are source-derived counterfactuals, not probed runs.
- No live provider, no `bun test`, no fixed-seed dispatcher probe (operator
  forbids tests and did not authorize a probe). All claims are
  **source-verified**, **committed-artifact**, **source-derived (analytic)**,
  or **historical**; none is **runtime-probed**.

## Verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** Identity, catalog, soil/pH,
  N-free nutrition, weather/moisture, planting calendar, bale safety, storage
  and the shared sale/ledger layer are live. The defining perennial loop —
  four cuts and a stand that ages — is broken in the default path: zoned stands
  (every field in the realism mode) are planted as annual, 1-cut stands and are
  returned to `fallow` after the first cut, and a 1,000 °C-day per-cut target
  puts a mature cut outside a fresh late-summer planting's 365-day horizon.
- **Economic viability: not verifiable.** The 6 t/ac × 15,000¢/t figure is a
  paper gross; no fixed-seed 365-day alfalfa run was executed and the
  technical gaps above prevent the advertised four-cut realization.

## Stage index (section 3)

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | fully functional | [stage-01-identity.md](stage-01-identity.md) |
| 2 | Site and soil: best and worst ground | fully functional | [stage-02-site-soil.md](stage-02-site-soil.md) |
| 3 | Nutrition: good and bad | fully functional | [stage-03-nutrition.md](stage-03-nutrition.md) |
| 4 | Weather and climate | fully functional (advisory caveat) | [stage-04-weather.md](stage-04-weather.md) |
| 5 | Management practices | partially functional | [stage-05-management.md](stage-05-management.md) |
| 6 | Planting calendar | fully functional | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | partially functional | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) |
| 8 | Harvest timing | partially functional | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) |
| 9 | Harvest execution and grading | partially functional | [stage-09-harvest-grading.md](stage-09-harvest-grading.md) |
| 10 | Sale economics by quality grade | fully functional | [stage-10-sale-economics.md](stage-10-sale-economics.md) |
| 11 | Storage: ideal, rot, spoilage-to-price | fully functional | [stage-11-storage.md](stage-11-storage.md) |
| 12 | Unsellable and failed output | partially functional | [stage-12-unsellable.md](stage-12-unsellable.md) |
| 13 | Profit, invariants, repeatability | not verifiable | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | AF-26-01 |
| High | 1 | AF-26-02 |
| Medium | 4 | AF-26-03, AF-26-04, AF-26-05, AF-26-06 |
| Low | 2 | AF-26-07, AF-26-08 |

## Top findings

1. **AF-26-01 (Critical)** — the default realism path plants and harvests
   alfalfa as an annual, one-cut crop (`crop-zones.ts#zoneValuationFor`,
   `#harvestZone`); the whole-field perennial regrowth branch is unreachable.
2. **AF-26-02 (High)** — 1,000 °C-days per cut with a `mature` harvest gate
   puts the first cut outside a fresh late-summer planting's 365-day horizon
   and makes four cuts in one season arithmetically unreachable.
3. **AF-26-03 (Medium)** — grain moisture grading is applied to hay lots, so
   a safe 16–18 %-moisture US No. 1 alfalfa lot is stamped `high moisture`.

## Resolved since prior audit

Verified in current source and **not** re-reported as open:

- `alfalfaEstablishmentFactor` is consumed at planting
  (`crop-completion.ts:1066-1072`).
- Stand-age decay is 8 %/yr to a 0.65 floor and is live in both the daily
  agronomy quality channel (`agronomy.ts:2047-2052`) and forage grading
  (`crop-quality.ts#alfalfaStandAgeFactor`).
- The +2 % preceding-alfalfa legume quality credit is consumed at harvest
  (`refinedRotationQualityFactor`) and in the agronomy quality channel.
- The catalog price is 15,000¢/t (`alfalfa.json`) — the prior AF-02 "wrong
  reference price" lead was a prompt-reference error, not a source defect.
- The 0.5 final-stand fraction now reaches realised yield
  (`crop-completion.ts:1025-1026`, `crop-zones.ts:504-528`); prior AF-02's
  "stand fraction does not reach yield" is resolved.
- `waterStressKyDiagnostics`, `weather.cropCoefficient`, `cropCoefficientStageBand`s
  and the ET-deficit Ky path are exported and consumed as described in the
  prompt's post-remediation notes.

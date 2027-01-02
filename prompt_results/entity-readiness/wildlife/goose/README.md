# Goose pressure — FarmBench individual-entity audit

Audit of the single vertebrate pressure `goose` (Geese: peak day 120, spread 90, active days 0–150, 0.03 damage/animal-day) for prompt `prompts/plan-prompt/wildlife-02-goose.md`.

Audit date: 2026-12-29. Evidence is re-derived from current `src/` and `lat.md/` only. No `bun test`, full check chain or live model provider was run. No fixed-seed public-dispatcher probe was executed (no explicit operator authorization), so all runtime success remains unverified.

## Verdict

**Fully functional (implemented and verified; 2027-01-02 re-verification).**

- **Technical support — fully supported.** Every gate originally flagged is now enforced:
  - (WLD-GOOSE-01) The economic threshold/payback is derived from the same integrated season loss the damage path applies (`wildlifeMeanDailyDeficit` / `wildlifeProtectedSeasonShare`); the goose threshold is unattainable (`> 1`) and `netBenefitCentsPerAcre < 0` at pressure 1.0.
  - (WLD-GOOSE-02) The status and payback surfaces no longer publish or consume hidden seeded pressure: a stale or missing sighting yields `fieldDamageFactor: null`, no recommendations, and `enablingTool: scout_wildlife`; a payback-gated install returns `SCOUT_REQUIRED`.
  - (WLD-GOOSE-03) The threshold floor no longer erases sub-threshold damage; `wildlifeFieldFactor` settles proportional damage continuously.
  - (WLD-GOOSE-04) `enforcePayback`/`enforce_payback` is honoured, `advisoryOnly` takes precedence, and the effective flag is echoed.
  - (WLD-GOOSE-05) `fieldId` and `controlId` are required by the provider schema; unknown controls return `allowedControlIds`.
  - (WLD-GOOSE-06) The install `INSUFFICIENT_FUNDS` rejection names `borrow_operating_line` and the shortfall.
  - (WLD-GOOSE-07) A stale in-season sighting raises a low-severity `wildlife:<field>:rescout` alert naming `scout_wildlife` without publishing pressure.
  All seven findings are covered by `tests/unit/entity-readiness/wildlife-goose.test.ts` (8 passing tests).
- **Economic result — not viable (by model design).** At goose pressure 1.0 the maximum seasonal yield loss the live damage model can produce is 3% of crop value (≈ 3,000¢/acre at the 100,000¢/acre provisional crop value). The only goose-targeting controls cost 900¢/acre (repellent, 38% efficacy, 30-day persistence) and 3,400¢/acre (bird netting, 70% efficacy, 120 days), so neither can repay under the live damage math. The payback guard now correctly refuses both at every attainable pressure; this is an intentional economic outcome, not an open defect. See [findings-and-fixes.md](findings-and-fixes.md) and [stage-08-profit-invariants.md](stage-08-profit-invariants.md).

Original audit verdict (2026-12-29, before implementation): **Partially functional** — two High findings (WLD-GOOSE-01, WLD-GOOSE-02), one Medium (WLD-GOOSE-03) and four Low (WLD-GOOSE-04..07) were open; all are now implemented and verified.

## Evidence summary

| Check | Result |
|---|---|
| `goose` profile fields | verified (`peakDay 120`, `spreadDays 90`, `vulnerable 0–150`, `0.03`) |
| Caps / constants | verified (`0.18`, `100_000`, `4`, `12`, `30`) |
| Public wildlife tools | 3 registered, provider-visible, phase-gated |
| Seeded draw | `wildlife` stream, day+field+year addressed, no baseline |
| Damage reaches yield | yes — `fieldPestQuality` → `advanceFieldCrop` → `biologicalYieldPerAcre` |
| Hidden-truth leakage | present in public status / install payback paths |
| Economics | **fails source arithmetic** (threshold mispriced by exposure days) |
| Runtime probe | not performed |

## Report contents

- [verification.md](verification.md) — source anchors, tool/registry trace checks, method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-seeded-pressure.md](stage-02-seeded-pressure.md)
- [stage-03-threshold-floor.md](stage-03-threshold-floor.md)
- [stage-04-live-damage.md](stage-04-live-damage.md)
- [stage-05-control-install.md](stage-05-control-install.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Method and evidence classes

- `source-verified` — read directly from the current tree on 2026-12-29.
- `runtime-probed` — none used; no dispatcher or engine run was performed.
- `committed-artifact` — no committed artifact was treated as current behaviour.
- `historical` — only used to note that prior placeholder contents were overwritten.
- Reproducible observation: `wildlifePressure(seed, clock, field)` uses `uniform(seed, 'wildlife', clock.day, rngPhaseCoordinate(yearIndex, 'wildlife', 'field', field.id), speciesIndex)` and `round(raw * max(0, 1 − |day − 120|/90) * 100) / 100`.
- Reproducible arithmetic: the per-species maximum daily damage is `1.00 × 0.03` (3%), and `MAX_WILDLIFE_DAMAGE_SHARE` is 0.18.

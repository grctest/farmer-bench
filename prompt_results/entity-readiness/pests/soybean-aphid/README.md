# `soybean_aphid` — FarmBench individual-entity readiness audit

Entity: the `soybean_aphid` insect pest (`8/30 °C`, `420` degree-days, `2,200¢/acre`
control, `0.8` efficacy, `0.2` max loss) on its host crop `soybean`.
Prompt: `prompts/plan-prompt/pest-02-soybean-aphid.md`.
Re-run: current source only; previous files in this folder treated as historical leads.

**Persona record (declared, not executed):** fixed seed `1`, ruleset `realism_v1`,
canonical opening `standard`, horizon 365 days / 4 phases per day. No live model
provider and no fixed-seed dispatcher probe (no operator authorization), so every
runtime claim is explicitly **not re-probed**.

## Overall verdict

- **Overall: Partially functional**
- **Technical support: Partially functional.** The profile, seeded pressure,
  scouting/threshold gate, spray work order, harvest lot haircut, beneficial
  release seam and live same-mode resistance are all present in current source.
  Two material gaps remain in the *actionable* surfaces: the threshold alert
  prices crop value with a flat proxy because its only caller passes no catalog
  (SA-01), and the harvest `pestSettledValueFactor`/`pestSettlementEconomics` block
  is driven by the disease-pressure variable, so a pure aphid outbreak contributes
  no extra settlement factor and its published economics are misleading (SA-02).
  A single-guild settlement selection can also mask aphid pressure when another
  soybean pest guild dominates (SA-03).
- **Economic viability: Not verifiable.** Source-only arithmetic cannot establish
  a profitable 365-day aphid season; no fixed-seed treated-vs-untreated lens was
  run. Generic reference profitability is not entity profitability.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | SA-01, SA-02 |
| Medium | 1 | SA-03 |
| Low | 2 | SA-04, SA-05 |

## Stage index (one document per stage)

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and profile | Fully functional (Low note) | [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) |
| 2 | Pressure and infection model | Fully functional (advisory caveat) | [stage-02-pressure-and-infection.md](stage-02-pressure-and-infection.md) |
| 3 | Advisory-only separation | Fully functional (documented gap) | [stage-03-advisory-separation.md](stage-03-advisory-separation.md) |
| 4 | Live settlement path | Partially functional | [stage-04-live-settlement.md](stage-04-live-settlement.md) |
| 5 | Economic threshold and treatment | Partially functional | [stage-05-threshold-and-treatment.md](stage-05-threshold-and-treatment.md) |
| 6 | Crop loss and quality | Partially functional | [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) |
| 7 | Resistance across seasons | Fully functional | [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md) |
| 8 | Beneficial and wildlife interaction | Fully functional | [stage-08-beneficial-and-wildlife.md](stage-08-beneficial-and-wildlife.md) |
| 9 | Observation and alerts | Partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | Failure modes and recovery | Fully functional | [stage-10-failure-and-recovery.md](stage-10-failure-and-recovery.md) |
| 11 | Profit, invariants and repeatability | Not verifiable | [stage-11-profit-and-repeatability.md](stage-11-profit-and-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.soybean_aphid` (354–367): insect,
  `cropIds: ['soybean']`, `baseTempC: 8`, `upperTempC: 30`,
  `degreeDayThreshold: 420`, `actionThreshold: 0.18`,
  `treatmentCostCentsPerAcre: 2200`, `treatmentEfficacy: 0.8`,
  `maxYieldLossPct: 0.2`, `susceptibleStages: ['vegetative','flowering']`.
- `src/farmbench/engine/pests.ts#pestSettlementEconomics` (820–847) and
  `#pestLossBand` (1234–1286) are the live settlement economics authority.
- `src/farmbench/engine/agronomy.ts#pestPressureComponents` (889–997) seeds the
  per-day insect pressure and `#fieldPestQuality` (1021–1108) folds it into the
  stand's persisted quality; `#fieldMoaResistance` (623–732) is the live
  same-mode resistance path.
- `src/farmbench/engine/beneficials.ts#beneficialSuppression` (356–379) is the
  live aphid-suppression seam for lady beetle / lacewing releases.

## Resolved since prior audit

See the dedicated subsection in [findings-and-fixes.md](findings-and-fixes.md).
V-04 and V-05 are resolved at the helper level in current source; SA-01 and SA-02
are *new residual caller/input gaps*, not re-openings of V-04/V-05.

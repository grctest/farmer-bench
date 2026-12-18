# `potato_pvy` / `potato_blackleg` (provisional) — FarmBench individual-entity readiness audit

Entity: the two provisional potato disease profiles `potato_pvy` and `potato_blackleg`.
Prompt: `prompts/plan-prompt/pest-07-potato-provisional-diseases.md`.
Report folder: `prompt_results/entity-readiness/pests/potato-provisional-diseases/`.

## Persona / configuration record

- Seed: `1` (declared, not executed).
- Ruleset: `realism_v1`.
- Opening scenario: canonical `standard` opening.
- Horizon: 365 days / 4 phases per day / 1,460 ticks (single season), plus a
  second-season persistence question.
- Runtime behaviour: **not re-probed**. No dispatcher probe, no `bun test`, no
  full check chain, no live model provider. All current findings are
  **source-verified** (or **committed-artifact** where a test/parent report is
  quoted). The prior report in this folder was treated as a historical lead only.

## Overall verdict

**Partially functional.**

- Technical support: the two profiles resolve as **distinct keys** with their
  published bands (PVY 10/30 °C, 420 DD, no wetness threshold, 3,800¢/acre,
  0.55 efficacy, 0.30 max loss; blackleg 7.2/27 °C, 360 DD, 14 h wetness,
  3,200¢/acre, 0.50 efficacy, 0.28 max loss), both `provisional: true`, and the
  provisional flag is disclosed on one advisory observation seam. However,
  **no live pressure, quality, settlement or treatment-cost channel consumes
  either profile**: `potato_late_blight` wins every production profile
  resolution, `potato_blackleg` is never selected at all, `sclerotiniaHarvestSettlement`
  is dry-bean/sunflower only, and the potato disease settlement branch is
  late-blight-specific.
- Economic viability: **not established / not verifiable**. There is no runtime
  season to reconcile, and source alone shows no path by which 3,800/3,200¢/acre
  is charged from state or 30/28 % loss is realised at any sale outlet. The
  generic resistance, scouting and spray work-order machinery is live but is not
  bound to these entity profiles.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|-------|--------|----------|
| 1 | Identity and profile | Partially functional | [stage-01](stage-01-identity-and-profile.md) |
| 2 | Pressure and infection model | Partially functional | [stage-02](stage-02-pressure-and-infection-model.md) |
| 3 | Advisory-only separation | Fully functional | [stage-03](stage-03-advisory-only-separation.md) |
| 4 | Live settlement path | Not functional (entity-specific) | [stage-04](stage-04-live-settlement-path.md) |
| 5 | Economic threshold and treatment | Partially functional | [stage-05](stage-05-economic-threshold-and-treatment.md) |
| 6 | Crop loss and quality | Not functional (entity-specific) | [stage-06](stage-06-crop-loss-and-quality.md) |
| 7 | Resistance across seasons | Fully functional (generic, not profile-bound) | [stage-07](stage-07-resistance-across-seasons.md) |
| 8 | Beneficial and wildlife interaction | Not functional (entity-specific) | [stage-08](stage-08-beneficial-and-wildlife-interaction.md) |
| 9 | Observation and alerts | Partially functional | [stage-09](stage-09-observation-and-alerts.md) |
| 10 | Failure modes and recovery | Partially functional | [stage-10](stage-10-failure-modes-and-recovery.md) |
| 11 | Profit, invariants and repeatability | Not verifiable | [stage-11](stage-11-profit-and-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md) · [stages.md](stages.md) (historical lead)

## Findings at a glance

| ID | Severity | Summary |
|----|----------|---------|
| PP-01 | High | `potato_blackleg` can never be selected by any production path (insertion-order tie-break). |
| PP-02 | High | No live pressure/quality channel; `crop-zones.ts` excludes provisional and yields 0 at emergence. |
| PP-03 | High | No harvest/settlement consequence; potato settlement is late-blight-specific; `pestValueFactor` forced to 1 for diseases. |
| PP-04 | Medium | Beneficial-release and wildlife recovery inert for these diseases. |
| PP-05 | Medium | Spray-window and threshold alerts name late blight only; no stage window for these profiles. |
| PP-06 | Medium | Treatment priced at late blight's 4,200¢/acre, not 3,800/3,200¢/acre. |
| PP-07 | Low | Advisory `pestTreatmentDecision` / `pestLossBand` accept caller-supplied cost and efficacy overrides. |
| PP-08 | Low | Provisional provenance only partly visible (no register rows; scouting treatment lacks the flag). |

Resolved-since-prior-audit items are recorded in
[findings-and-fixes.md § Resolved since prior audit](findings-and-fixes.md#resolved-since-prior-audit).

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES` at lines 339–507; `potato_late_blight`
  427–441, source comment 442–444, `potato_pvy` 445–459, `potato_blackleg` 460–475.
- `src/farmbench/engine/pests.ts#profileForCropState` 517–564 (single selection
  authority; skips provisional unless `includeProvisional` or `persistedProfileId`).
- `src/farmbench/engine/pests.ts#pestAdvisoryPressure` 1027–1046,
  `#pestEpidemiologyAdvice` at `src/farmbench/tools/registry/field-work-advisory.ts:116`
  (`advisoryOnly: true` at line 267).
- `src/farmbench/engine/agronomy.ts#pestPressureComponents` 889–997,
  `#fieldPestQuality` 1021–1108, settled profile resolution 1663–1678 and stamp
  2067–2078.
- `src/farmbench/engine/crop-zones.ts` 1913–1946 (`diseaseInfectionPressure` caller).
- `src/farmbench/engine/crop-completion-harvest.ts` 1106–1122 (blight pressure),
  1165–1188 (potato disease branch), 1348–1398 (settlement economics), 1580 (lot stamp).
- `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` 1351–1383 (potato → late blight only).

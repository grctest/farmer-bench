# Stage 3 — Economic threshold floor

## Scope

Verify that `economicThresholdPressure` (via `economicThresholdForSpecies`) sets the
vertebrate pressure floor, that the floor is live in the damage/decision path, and that a
below-threshold rabbit observation does not silently command a control purchase.

## Evidence

| Claim | Source symbol | Evidence class |
|---|---|---|
| Generic threshold = cost / (value × maxLoss × efficacy) | `src/farmbench/engine/pests.ts#economicThresholdPressure` (line 1146) | source-verified |
| Single wildlife threshold authority | `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (line 411) | source-verified |
| Cheapest targeting control chosen by default | `src/farmbench/engine/wildlife.ts#cheapestControlForSpecies` (line 556) | source-verified |
| Exposure days for rabbit | `src/farmbench/engine/wildlife.ts#wildlifeExposureDaysForSpecies` (line 400): `min(120, 90-0) = 90` | source-verified |
| Threshold is a live damage floor | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` lines 612–614 (`if (speciesPressure < pressureFloor) continue`) | source-verified |
| Threshold drives the purchase decision | `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision` line 468 (`treat: effectivePressure >= economicThreshold && netBenefitCentsPerAcre > 0`) | source-verified |
| Default install enforces the decision | `src/farmbench/tools/registry/wildlife.ts` line 160 (`requireEconomicPayback: input['advisoryOnly'] !== true`), guard in `installWildlifeControl` lines 819–821 | source-verified |
| Observation publishes the threshold | `src/farmbench/engine/observe.ts` line 891 and `observe-alerts.ts` line 4653 | source-verified |

## Trace

- **Public surface**: `install_wildlife_control` → `installWildlifeControl(...,
  { requireEconomicPayback: advisoryOnly !== true })` → `wildlifeTreatmentDecision`.
  `get_wildlife_status` reports per-control threshold/net benefit from the same helper;
  `get_observation` publishes `wildlife.species[].economicThreshold` and
  `wildlifeObservation.species[].threshold`.
- **Engine mutation**: install refusal returns `BELOW_ECONOMIC_THRESHOLD` before any
  ledger posting; no state change.
- **Persisted state**: none for the threshold itself; derived from the catalog tables
  and field crop/stand/clock.
- **Scheduler/Night caller**: not required (synchronous decision).
- **Ledger/NAV**: none on refusal; a successful install debits `crop_protection` and
  credits `cash`.
- **Invariants**: install guard runs before `postLedgerEntry`; failure returns the
  unchanged state.

## Source arithmetic (rabbit @ steady-state 100,000¢/ac)

```
cheapest rabbit-targeting control = repellent (900¢/ac, efficacy 0.38)
maxLossPct = min(0.18, 0.035 * 90) = 0.18
preventable = 100000 * 0.18 * 0.38 = 6,840¢/ac
threshold   = 900 / 6840 = 0.13158 -> published 0.132
```

So a rabbit observation below ~0.132 yields `treat: false`: on an unseamed field
`targetObservedPressure` is 0 and the default install is refused; with a fresh
below-threshold sighting, `effectivePressure >= economicThreshold` is false and the
install is refused before cash moves. This is the correct direction for the floor.

## Gate result

- **Exposed / Reachable** — Pass.
- **Executed** — Pass (source): the guard fires before `postLedgerEntry`.
- **Effective** — Partial: the threshold is live both as a floor on damage and as the
  purchase gate, but the arithmetic does not match the settlement path (RAB-03).
- **Observable** — Pass: every readout uses the same helper and names the control it
  priced (`threshold.controlId`, `controlName`, `controlCostCentsPerAcre`,
  `controlEfficacyPct`, `controlTargetsOnlySpecies`).

## Findings

- RAB-03 (Medium): the `0.18 × 90-day` assumption is not the live per-day compounding
  damage path; the reported `preventableLossCentsPerAcre` / `netBenefitCentsPerAcre` and
  the break-even do not correspond to the realised settlement loss.
- RAB-02 (High): the default guard can read hidden pressure on a stale sighting rather
  than the observed floor (see stage 5).

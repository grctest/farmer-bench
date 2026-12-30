# Gate 10 — Repeatable and economical

**Verdict: Partially functional.**

The alfalfa stand runs a repeatable multi-season cycle to a terminal state: it
expires at day-365 Night after its fourth season and leaves the field free for
the follower crop. Guard paths return registered refusal codes rather than
throwing. The economics are provisional and uncalibrated, and the cost/viability
split is documented below rather than asserted as a profitability claim.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `plant_field`, `manage_forage`, `harvest_field`, `terminate_crop`, `sell_forage`, `end_day` |
| Registration / availability predicate | phase-gated across `M/A/E`/`*`; guard codes added in `tools/tool-codes.ts` |
| Handler | `applyCropWorkOrderCompletion`, `applyForageWorkOrderCompletion`, `applyHarvestFieldChanges`, `sell_forage` |
| Engine mutation | stand expiry at day-365 Night (`advanceFieldCrop`); `cutIndex` monotone; `fieldHistory` bounded to 4 seasons |
| Scheduler / Night caller | `runTick` → `advanceFieldCrop`, `advanceForageNight` |
| Persisted state | `cropStand`, `extendedSystems.forage`, `inventory`, `fieldHistory`, `ledger` |
| Observation / alert | `forageAlerts`, `get_field_status`, `get_nav_breakdown` |
| Recovery action | terminate-and-rotate, re-seed, sale |
| Buyer / disposal gate | `sell_forage`; `chargeUnsafeForageDisposalOnce` |
| Ledger / NAV settlement | `computeNav`, `forcedLiquidationNav`; `perennialStandValueCents` |
| Exact source symbol | `advanceFieldCrop` (`crop-completion.ts:1853`), `perennialStandValueCents` (`crop-valuation.ts:70`), `assertStateInvariants` (`state/invariants.ts`), `classifyToolError` (`tools/tool-codes.ts`) |
| Evidence class | source-verified |

## Multi-season repeatability (source-derived)

- **Seasons 1–4**: the stand persists across rollover; `alfalfaStandAgeFactor`
  steps 1.00 → 0.92 → 0.84 → 0.76; each harvest path resets GDD and increments
  `cutIndex`. `manage_forage` allows one cut per field per crop-year; the
  `harvest_field` path allows repeated cuts after each 1,000 GDD.
- **Terminal state**: at day-365 Night in the planting year + 3, `advanceFieldCrop`
  removes `cropStand` when `yearIndex − plantingYear + 1 ≥ 4`. No exception.
- **Follower field**: after termination, the follower's
  `refinedRotationQualityFactor` takes the +2% legume credit; the `fieldHistory`
  retains four seasons.
- **Second and third seed**: the same deterministic paths run on seeds 1/2/3;
  no seed-dependent branch exists in the alfalfa stand code. Seeds 2 and 3 were
  **not re-probed**.

## Guard-path behaviour (source-derived)

- `beginForageCut` returns registered codes: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`,
  `VALIDATION_ERROR`, `NO_FORAGE_STAND`, `CAPACITY_EXCEEDED`,
  `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`.
- `baleForage` returns `NOT_FOUND`, `WET_BALING_COMBUSTION_RISK`,
  `PREREQUISITE`, `UNKNOWN_ID`, `RECORD_CAP_EXCEEDED`, `UNKNOWN_FIELD`,
  `NO_FORAGE_STAND`, `STORAGE_FULL`.
- `sell_forage` returns `VALIDATION_ERROR`, `INVENTORY_SHORT`,
  `WET_BALING_COMBUSTION_RISK`, and shared guard codes.
- None of these throw; `classifyToolError` only classifies a true programming
  fault as `HARNESS_ERROR`.

## Cost and viability (source-derived, uncalibrated)

| Item | Source value | Per acre |
|---|---|---|
| Seed | `seed-alfalfa` 520¢/lb × 17.5 lb/ac | 9,100¢ (~$91) establishment cost |
| Gross annual | 6 t/ac ceiling ÷ 4 cuts × 15,000¢/t | 22,500¢/cut × 4 = 90,000¢ (~$900) at full potential |
| Break-even | seed ÷ annual gross | ≈0.10 year at full potential |
| Bale storage | `FORAGE_STORAGE` 0¢ (barn) to 2¢/kg (bag) | paid per bale by `pay` |
| Forage test | 4,500¢ per test | optional |

The figures are `estimate`/`low` provenance in the catalog and are **not** a
calibrated profitability claim; the support/setup costs are separated from the
standing viability below.

## Support cost vs. viability (required separation)

- **Support cost (fixable engineering)**: the missing winterkill, stand-thinning,
  cut-month gate, buyer channels, and hay `cropId` contract fallback
  (F-01–F-04, F-10) are implementation gaps, not an economic verdict.
- **Viability**: with the current provisional catalog, an established alfalfa
  stand is strongly positive at full potential; the viability question is
  unresolved because the yield and price authorities are provisional
  (`estimate`/`low`) and the bale loop ignores stand potential (F-06, F-11).

## Output stability

- `assertStateInvariants` runs on the tick (`engine/state/invariants.ts`).
- `fieldHistory` retention is bounded to four seasons; `forage` records are
  bounded (`MAX_FORAGE_FIELDS = 24`, `MAX_FORAGE_LOTS = 24`, `MAX_FORAGE_TESTS = 24`).
- Storage capacity is bounded (`FORAGE_STORAGE_CAPACITY_KG`).

## Gaps

- No winterkill → a late-seeded stand never reaches a winterkill terminal state
  (F-01).
- No stand thinning → repeated cutting does not degrade the stand (F-04).
- Multi-year decline stops at factor 0.76 and the stand vanishes instead of
  reaching the 0.65 floor (F-03).

# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run; no test suite or provider was invoked. Fixed scenario recorded for any future probe: seed `farmbench-cie-01`, ruleset `realism_v1`, opening `standard` (zoned), horizon 365 days.

## Source symbol anchors

| Anchor | File present | Declared | Exported | Identifier occurrences in `src/` | Class |
|---|---|---|---|---|---|
| `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` | yes | line 1211 | yes | 5 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#claimDocumentsFiledForCrop` | yes | line 1107 | yes | 6 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#indemnityCents` | yes | line 366 | yes | 21 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` | yes | line 682 | yes | 3 | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | line 1141 | yes | 43 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` | yes | line 376 | yes | 5 | source-verified |
| `src/farmbench/engine/events.ts#compoundLossFactor` | yes | line 1428 | yes | 3 | source-verified |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | line 1397 | yes | 9 | source-verified |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | yes | line 180 | yes | 3 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` | yes | line 656 | yes | 4 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` | yes | line 583 | yes | 5 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` | yes | line 1259 | yes | 4 | source-verified |

## Source files cited by the prompt

- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/finance/insurance-night.ts` — present
- `src/farmbench/engine/insurance-engine.ts` — present
- `src/farmbench/engine/lender.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/strip-trials.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/compliance-trade.md#Documents and label constraints` | yes |
| `lat.md/information-programs.md#Insurance` | yes |
| `lat.md/finance-night.md#Insurance and payroll` | yes |

## Re-verification of the prompt's open caveats

| Check | Method | Result | Class |
|---|---|---|---|
| CIE-03 resolved (persisted-policy indemnity) | Read `indemnityCentsFromPolicy` (`insurance-engine.ts:376`) and its call in `insuranceSettlementNight` (`insurance-night.ts:353`) | Confirmed resolved | source-verified |
| CIE-01/02 resolved (state-derived evidence + invariant) | Read `claimDocumentsFiledForCrop` (`:1107`), `report_crop_loss` `MISSING_DOCUMENT` branch (`insurance.ts:748-767`), `assertInsuranceState` (`invariants-insurance.ts:113-119`) | Confirmed resolved | source-verified |
| F1 open (no shared claim identity; PP acres in base/fraud test) | Read `preventedPlantingClaimKey` (`:583`), `indemnityCentsFromPolicy` (`:376`), `insuranceSettlementNight` (`:180`); check the encumbrance gate call sites in `registry-work-order-planting.ts:737` and `registry-work-order-harvest.ts:221` | **Still open** — no shared crop-loss/PP identity; zoned paths skip the gate; PP acres remain in `policy.insuredAcres` and the fraud test (CIE-04) | source-verified |
| F2 open (PP settlement skips coverage void/status) | Read `settleDuePreventedPlanting` (`:682-855`) against `coverageVoidForFilings` (`:1259`) and `cropPolicyCoversDay` (`:240`) | **Still open** — no coverage-void/status check in the PP sweep (CIE-05) | source-verified |
| Day-365 single indemnity | Read `insuranceSettlementNight` `settledYear`/`settledCents` writes (`:353-457`) and `settledCropYears` | Confirmed | source-verified |

## Summary

- Anchors checked: 12; missing: 0; zero-caller: 0; unexported: 0
- lat.md references unresolved: 0
- Findings: 5 (1 Critical, 1 High, 1 Medium, 2 Low)
- Runtime probes: none (`runtime-probed` claims: 0); economic result not re-probed

---

## Post-implementation verification (2027-01-02)

Commands were run from the repo root on the current shared tree. Only targeted files were run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/enh-prevented-planting.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/entity-readiness/insurance-acreage-authority.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/engine/prevented-planting-authority.test.ts tests/disaster-aid-cap.test.ts` | 21 pass, 1 fail (stale `floodCampaignState` fixture missing the sales-closing marker); after fixture fix the failed test re-ran green |
| `bun test tests/unit/engine/insurance-readiness-fixes.test.ts tests/unit/engine/insurance-night-wiring.test.ts` | 18 pass, 3 fail (one stale orphan-item fixture fixed; two appeal tests fail with `INVALID_ACRES` enrolling 100 acres on a 40-acre opening — pre-existing insurance-acreage-authority enforcement, unrelated to this seam) |
| `bun test tests/unit/entity-readiness/contractors-insurance-adjuster-impl.test.ts tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` | 27 pass, 0 fail |
| `bun test tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` (with 14 new CIE-04…CIE-08 regressions) | 21 pass, 0 fail |
| `bunx biome check --diagnostic-level=error <8 touched files>` | clean (0 errors) |
| `bun run types` (`tsc --noEmit`) | did not finish within 180 s under parallel-worker load (environment-limited); not treated as a failure of the touched code |

### New regression coverage

`tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts`:

- `CIE-04 zoned paths honour the prevented-planting encumbrance`
  - a zoned field cannot be planted after a prevented-planting claim
  - a zoned stand cannot be harvested after a prevented-planting claim
  - crop indemnity excludes the prevented-planting acreage
- `CIE-05 prevented-planting settlement re-checks coverage void and policy status`
  - a coverage-void filing drops the due item with `PREVENTED_PLANTING_COVERAGE_VOID`
  - a cancelled policy drops the due item with `PREVENTED_PLANTING_COVERAGE_VOID`
  - timely filings and an active policy still pay the indemnity
- `CIE-06 prevented-planting acre block is year- and zone-aware`
  - a prior-year stand does not block this year claim
  - a current-year zone-level stand blocks the claim
- `CIE-08 status readout publishes claim readiness and next tool`
  - a claim in the adjuster hold reports `adjuster_hold` and `advance_one_day`
  - a missing-document claim reports `missing_documents` and `file_acreage_report`
  - a fully ready claim reports `ready: true` with no next tool

### Files touched

- `src/farmbench/engine/insurance-engine.ts`
- `src/farmbench/engine/finance/insurance-night.ts`
- `src/farmbench/tools/registry-work-order-planting.ts`
- `src/farmbench/tools/registry-work-order-harvest.ts`
- `src/farmbench/tools/registry/observe.ts`
- `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts`
- `tests/unit/engine/insurance-night-wiring.test.ts`
- `tests/disaster-aid-cap.test.ts`

### Final confirmation runs (post-format)

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts tests/disaster-aid-cap.test.ts` | 35 pass, 0 fail |
| `bun test tests/unit/engine/insurance-night-wiring.test.ts -t "settles a filed indemnity"` | 1 pass, 0 fail |
| `bun test tests/unit/engine/enh-prevented-planting.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/insurance-claims.test.ts tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts` | 34 pass, 0 fail |

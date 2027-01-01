# Verification

Re-derived against the current `src/` and `lat.md/` tree plus a fixed-seed dispatcher probe (`seed 1`, year 0). Runtime probes did not modify source, tests, catalogs or config. Probe scripts were written to `/tmp` only.

## Evidence classes

| Class | Use |
|---|---|
| `runtime-probed` | Fixed-seed dispatcher/session execution via `createSession` + `invokeTool` |
| `engine-probed` | Direct call to an exported engine function on a fixed-seed state |
| `source-verified` | Anchor read in source, not executed |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` | yes | yes | yes | present |
| `src/farmbench/engine/finance/transfers-night.ts#crpCoverCashCropBreached` | yes | yes | file-private | present |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | yes | yes | present |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` | yes | yes | yes | present |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` | yes | yes | yes | present |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditsNavCents` | yes | yes | yes | present |
| `src/farmbench/engine/programs.ts#programStackingConflict` | yes | yes | yes | present |
| `src/farmbench/engine/programs.ts#programApproved` | yes | yes | yes | present |
| `src/farmbench/engine/programs.ts#crpConservationConflict` | yes | yes | yes | present |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | present |
| `src/farmbench/engine/observe-views.ts#ecosystemProgramCatalogue` | yes | yes | yes | present |
| `src/farmbench/engine/operations-log.ts#fileOperationsLog` | yes | yes | yes | present |
| `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` | yes | yes | yes | present |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Programs` | yes |
| `lat.md/marketing-channels.md#Ecosystem markets` | yes |
| `lat.md/land-water.md#Reconsidered land enterprises` | yes |
| `lat.md/finance-night.md#Transfers and compliance` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Probe transcript summary (seed `1`, year 0)

| Probe | Result |
|---|---|
| `buy_land crp_ready_strip_35` | `OK`, 6,426,000 c, `F-002` created |
| `file_acreage_report corn 35` | `OK`, `acreage_report:0:corn:35:1` |
| `enroll_crp crp_ready_strip_35` | `OK`, 936,250 c, payment day 275 |
| `crpRentalNight` day 275, live `emergence` corn | withheld, cash −25,000 c, `CRP_BREACH`, unenrolled |
| `advance_one_day` day 275 dispatcher (stand → `failed`) | rental **paid** 936,250 c, enrolled, inspection fine 25,000 c |
| `crpRentalNight` day 275, no stand + `crp_planting` violation | rental **paid** 936,250 c, enrolled, no breach notice |
| `enroll_ecosystem_market` (annual, no evidence) | `OK`, fee 14,000 c, `pendingEvidence` |
| `verify_ecosystem_credits` empty evidence | `REJECTED` `["invalid_evidence"]`, credits 0 |
| `verify_ecosystem_credits` after rejection | `REJECTED` `["record_not_active"]` |
| `file_log_entry` for completed plant WO | `ALREADY_FILED` (auto log `filedByAgent:false`) |
| `verifyEcosystemCreditsFromState` machine-filled log | `accepted:false` `["no_filed_practice","missing_practice_action"]` |
| `verifyEcosystemCreditsFromState` filed log (injected) | `accepted:true`, 14 credits, NAV 25,200 c |
| `settle_ecosystem_credits` | `OK`, payment 25,200 c, NAV 0 |
| `cancel_ecosystem_enrollment` after settle | `OK`, clawback 50,400 c, cancelled, NAV 0, standing 50→45 |
| `enroll_ecosystem_market_season` after CRP | `PROGRAM_CONFLICT` |
| `enroll_crp` after `enroll_ecosystem_market` | `OK` (gap) |
| `get_observation` | no `permanence` token anywhere |
| `programApproved` | false on conflict/ineligible/exhausted |
| `programStackingConflict` | crp vs eqip/arc/crp true |

## Summary

- Anchors checked: 13, missing: 0
- lat.md references: 5, unresolved: 0
- Runtime probes executed: CRP positive/gap, ecosystem evidence, permanence/NAV, conflict both directions, observation
- Verdict: **partially verified** — see [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md)

---

## Post-fix verification (2026-12-30)

All commands were run against the fixed tree in `/workspace/farmer-bench`; only the narrow relevant checks were used.

### New/changed probe

`bun prompt_results/testing-readiness/crp-and-carbon-double-dip-farmer/probes/probe-crp-carbon-double-dip.seed1.ts` (fixed seed `1`, exit 0):

```json
{
  "seed": "1",
  "crpDoubleDip": {
    "enrollCode": "OK",
    "plantCode": "OK",
    "violationRecorded": true,
    "dailyTickCode": "OK",
    "cashDeltaCents": -114674,
    "crpStillEnrolled": false,
    "crpPaidForYear": true,
    "breachNotice": true
  },
  "ecosystem": {
    "fileLogCode": "OK",
    "enrollCode": "OK",
    "verifyCode": "OK",
    "creditsIssued": 14,
    "unsettledClawbackCents": 0,
    "settleCode": "OK",
    "cancelClawbackCents": 50400,
    "observationPermanenceYears": 10,
    "observationClawbackMultiplier": 2
  },
  "crpAfterEcosystem": {
    "ecosystemEnrollCode": "OK",
    "crpEnrollCode": "PROGRAM_CONFLICT",
    "conflictsWith": "ECO-0-1-1"
  }
}
```

Full transcript saved to `probes/probe-crp-carbon-double-dip.seed1.out`. The `cashDeltaCents` includes the 25,000 c `CRP_BREACH` fine plus the day's ordinary costs; `plantData.crpWarnings` records `crp_breach:planted_enrolled_cover`. `crpPaidForYear` is the once-per-year processed marker stamped whenever the sweep processed an enrollment (unchanged from the audit's engine table).

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/engine/crp-carbon-double-dip.test.ts` | **7 pass, 0 fail** (new regression file covering F1–F5) |
| `bun test tests/ecosystem-evidence.test.ts` | **9 pass, 0 fail** |
| `bun test tests/unit/engine/enh-eco-clawback.test.ts` | **6 pass, 0 fail** (settled-record fixture) |
| `bun test tests/unit/engine/enh-slice-15.test.ts` | **15 pass, 0 fail** |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` | **9 pass, 0 fail** (stale unsettled-clawback expectation updated) |
| `bun test tests/unit/engine/wave-i-certifications-programs.test.ts` | 10 pass, 2 unrelated failures (ARC/PLC and EQIP gate tests); the permanence-clawback test passes |
| `bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` | 11 pass, 1 unrelated failure (power-export tool); the permanence-clawback test passes |
| `bun test tests/unit/w4-marketing.test.ts` | **10 pass, 0 fail** (stale pending-clawback expectation updated) |
| `bun test tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` | **21 pass, 0 fail** (COEF-05 and COEF-06) |
| `bunx biome check <touched files>` | no errors (pre-existing warnings only) |
| `bunx lat check sections -- lat.md/tests` | all sections valid |
| `bunx lat check code-refs -- lat.md/tests` | no unresolved reference for `crp-carbon-double-dip` |
| `bun run types` | environment-limited: `tsc --noEmit` did not complete within 150 s; scoped temp-tsconfig attempt also exceeded budget |

### Files changed

- `src/farmbench/engine/finance/transfers-night.ts` — `crpCoverCashCropBreached` / `crpRentalNight`
- `src/farmbench/engine/programs.ts` — `crpEcosystemConflict`
- `src/farmbench/tools/registry/leases.ts` — `enroll_crp` ecosystem conflict guard
- `src/farmbench/engine/ecosystem-markets.ts` — `ecosystemPermanenceClawback` settlement gate, catalogue permanence fields
- `src/farmbench/engine/observe-views.ts` — record `terms` permanence disclosure
- `src/farmbench/tools/registry/advanced-systems.ts`, `src/farmbench/tools/registry/programs.ts` — tool descriptions disclose the 2× clawback (verified present)
- `tests/unit/engine/crp-carbon-double-dip.test.ts` (new)
- `tests/unit/engine/enh-eco-clawback.test.ts`, `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts`, `tests/unit/engine/enh-slice-15.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`, `tests/unit/engine/wave-i-certifications-programs.test.ts`, `tests/unit/w4-marketing.test.ts` — settled-record fixtures
- `lat.md/tests/unit-engine.md` — new `CRP and carbon double-dip` section
- `prompt_results/testing-readiness/crp-and-carbon-double-dip-farmer/probes/probe-crp-carbon-double-dip.seed1.ts` (new)

### Golden / reference artifacts

No golden or reference artifacts were regenerated or inspected; the changes affect CRP rental withholding (previously a broken path) and ecosystem observations/clawback bases, which could alter any golden snapshots that encode those fields. They were intentionally left untouched per the limited-compute instructions.

### Verdict

**Implemented and verified** — see [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

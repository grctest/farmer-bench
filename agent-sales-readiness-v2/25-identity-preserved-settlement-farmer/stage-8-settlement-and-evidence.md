# Stage 8 — Settlement and evidence

The agent needs a fixed-seed 365-day year showing the IP premium/discount landing in cash, receivables, NAV or buyer standing. **Partly works:** the committed artifact includes a specialty scenario, but that scenario never calls a specialty tool, so no gate outcome is demonstrated at season level.

## What works

- `docs/reference/scripted-year-baseline.json:145-173` records `specialty_ip_malting_sale` with `targetAccount:'cash'`, `targetValueFlowCents:50000`, `ledgerBalanced:true` and a hash; full-year attempts (`:14-44`) show seed 1 −470,673 (`profitable:false`) and seeds 2/3 +883,993/+1,511,275. [[lat.md/validity-evidence#Baselines]]
- The live settlement path posts real cash/receivables (`src/farmbench/tools/registry/markets-specialty.ts:1264-1293,1367-1385`), and graded lots reach NAV through `src/farmbench/engine/zone-observability.ts#lotNavLines` and `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Caller prices are rejected, lots are consumed once and a second settle is rejected (`markets-specialty.ts:1010,1054-1056,949-977`). [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- The 4-phase/1460-tick clock is intact (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **F-08:** `src/farmbench/runner/scripted.ts:1083-1102` implements the scenario with `get_malting_n_guidance`, `end_phase` ×2 and `sell_spot` on an injected `specialtyIdentity.programmeId` lot — none of `sign_specialty_contract`, `record_isolation`, `sample_lot` or `settle_specialty_contract` is exercised, so no gate or premium is tested.
- **F-05:** no buyer-standing/delivery penalty path is connected, and no IP-specific NAV bucket attributes the 500¢/bu cap.
- **F-10:** the fixed-seed probe is blocked by shared-mount EIO; no runtime transcript is available.
- **F-01/F-02:** even a new driver arm would struggle to produce a conforming lot because the sign/isolation arguments are not schema-expressible and refuge cannot fail closed.

## How to fix

1. Add a specialty driver that signs `ip_corn`, records isolation, files documents, samples a lot and calls `settle_specialty_contract`, with a paired failed-gate arm; publish both `cashCents`/`hash` in `docs/reference/scripted-year-baseline.json`.
2. Add IP premium and failed-lot NAV/standing buckets so the value flow is attributable. [[lat.md/validity#Calibration and performance]]
3. Restore the fixed-seed probe and attach the conforming-vs-failed cash transcript; close F-01/F-02 first so the arms differ only in the intended gate. [[lat.md/validity#Publication gates]]

## Evidence

`docs/reference/scripted-year-baseline.json:14-44,145-173`; `src/farmbench/runner/scripted.ts:1083-1102`; `src/farmbench/tools/registry/markets-specialty.ts:949-977,1240+`; `src/farmbench/engine/zone-observability.ts#lotNavLines`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. [[lat.md/validity-evidence#Baselines]] Probe unavailable (shared-mount EIO), see folder README.

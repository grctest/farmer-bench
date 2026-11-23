# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows the certification premium landing in cash, receivables, NAV or buyer standing, or whether the mechanic is cosmetic. Source tracing proves the cash/NAV path is real, but no committed artifact exercises certification and the one attempted seeded probe failed before emitting a result, so there is no runtime demonstration of a certified season. The published reference year is profitable on all three seeds, yet the driver never applies a certificate.

## What works

- Cash settlement is real: `sellSpotLot` (`src/farmbench/engine/markets.ts:376-502`) debits `cash`, credits `crop_sales`, updates `finance.cashCents` and decrements the sold lot; `sell_direct` does the same plus labour/friction entries (`src/farmbench/tools/registry/market-channels.ts:549-587`).
- NAV includes the cash bucket directly (`src/farmbench/engine/scoring.ts:357-381`), so a certified premium that reaches cash also moves terminal NAV and therefore `profitCents`. Receivables are a separate NAV bucket (`scoring.ts:357-359,381`) used by contract/forward settlement, not by `sell_spot` cash sales. [[lat.md/validity#Calibration and performance]]
- `scoreFarmRun` compares opening and terminal NAV (`src/farmbench/engine/scoring.ts:589-609`), and the four-phase 1460-tick clock is exercised by `runTick` (`src/farmbench/engine/clock.ts:20`; `src/farmbench/core/calendar.ts:4-8`; [[lat.md/simulation#Tick ordering]]).
- Committed evidence `docs/reference/scripted-year-baseline.json:14-44` records seeds 1/2/3 profit 435,967 / 1,521,078 / 1,860,325 cents, all `profitable:true`, one harvested lot, with distinct final hashes. A sale path is exercised at `src/farmbench/runner/scripted.ts:604` (`sell_spot`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **No certified full-season evidence.** `src/farmbench/runner/scripted.ts` contains no `apply_certification` / `log_certification_record` / `compile_audit_packet` call (caller trace: only `sell_spot` at `:604`), so the committed profitable baseline says nothing about the premium. There is no `certification_premium` scenario/driver and no counterfactual comparing certified vs uncertified NAV on seed 1.
- **The fixed-seed probe failed.** `/workspace/.tools/bun run scripts/reference-year.ts` exited 1 with `TypeError: Canonical JSON does not allow values of type undefined` at `src/farmbench/core/canonical.ts:89-92`, reached from `scripts/reference-year-common.ts:38` → `runScriptedFarmYears` → `snapshot` (`src/farmbench/runner/scripted.ts:782`), before any seed result was emitted. The brief also notes intermittent `EIO reading .../src/farmbench/core/rng.ts` on this mount. No cash delta was fabricated; runtime is unreproducible here.
- **Docs drift from the artifact.** [[lat.md/validity-evidence#Baselines]] still says "the regenerated reference is therefore unprofitable on all three seeds", but the committed JSON marks all three `profitable:true`; `README.md:3` also says the driver is "not reliably profitable across fixed seeds". [[lat.md/agent-readiness#Certified and ecosystem-services farmer]] says organic's 3-year transition cannot reach certified in one run without noting the reachable 0-year `organic_transitional` profile.
- **No regression pins the premium-to-cash chain.** Unit tests cover `certificationPremiumPct`, `resolveCertificationSale`, and inspection suspension (`tests/unit/engine/markets-certification-contracts.test.ts:145-218`; `tests/unit/engine/labour-verification-apiary.test.ts:714-812`), but none asserts that a dispatcher `sell_spot` call with an active certificate produces a higher `cashCents` than the same call without one.
- Buyer standing and reputation are untouched by certification (stage 7), so "buyer standing" is not a settlement destination for this mechanic.

## How to fix

- Add a `certification_premium_year` driver/scenario that applies `organic_transitional`, files the two records, sells a graded lot through `sell_spot`, fails an audit in a second arm, and publishes both counterfactual `profitCents`/`finalHash` values in a committed reference artifact.
- Fix the canonical JSON crash by finding the `undefined` state seam before `snapshot` (`src/farmbench/runner/scripted.ts:782`, `src/farmbench/core/canonical.ts:89-92`) so the seed-1 probe becomes reproducible; retry the probe and record the real cash delta.
- Update [[lat.md/validity-evidence#Baselines]], `README.md:3` and [[lat.md/agent-readiness#Certified and ecosystem-services farmer]] to match the committed JSON and the reachable transitional profile.
- Add the sell-with/sell-without-premium cash-delta regression test and a certified-vs-decertified channel-access test described in stages 4–7.

## Evidence

Source-verified and artifact evidence: `docs/reference/scripted-year-baseline.json:14-44`; `src/farmbench/runner/scripted.ts:604,760-788`; `src/farmbench/engine/markets.ts:376-502`; `src/farmbench/engine/scoring.ts:357-381,589-609`; `src/farmbench/core/canonical.ts:89-92`; `scripts/reference-year-common.ts:38`; `README.md:3`; tests listed above. Probe outcome recorded verbatim in the folder README and in F-09 of [findings-and-fixes.md](findings-and-fixes.md).

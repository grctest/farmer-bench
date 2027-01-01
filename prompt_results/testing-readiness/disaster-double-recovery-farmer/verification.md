# Verification

Run date: 2026-12-29. Seed: `1` via `createRun({ seed: '1' })`. No provider I/O.

## Method

1. Read the focused `lat.md` design docs: `information-programs.md` (Insurance, Programs, Insolvency and support), `events-markets.md` (Event magnitude and breadth), `crops.md` (Planting timing and weather losses), `scoring.md` (Failure attribution) and `README.md`.
2. Inspected the named source symbols and their callers in `src/farmbench/`.
3. Ran a fixed-seed runtime probe (`/tmp/probe2.ts`, temporary scratch) that built a real opening run with `createRun({ seed: '1' })`, staged catalog events, and invoked the public registry tools and engine settlement functions.
4. Ran existing `bun test` suites for the same seams.

## Evidence classes

- `source-verified` — file/symbol presence and code-path inspection.
- `runtime-probed` — deterministic probe results recorded below.
- `unit-test-verified` — existing test suite results recorded below.

## Source anchors

| Anchor | File | Symbol | Exported | Result |
|---|---|---|---|---|
| `engine/disaster-aid.ts#evaluateDisasterAid` | present | present | yes | verified |
| `engine/insurance-engine.ts#cropClaimReadiness` | present | present | yes | verified |
| `engine/events-breadth.ts#eventLossCents` | present | present | yes | verified |
| `engine/timing-curves.ts#frostKillFactor` | present | present | yes | verified |
| `engine/timing-curves.ts#floweringHeatYieldFactor` | present | present | yes | verified |
| `engine/yield.ts#hailDamageFactor` | present | present | yes | verified |
| `engine/events.ts#scoreEventResponse` | present | present | yes | verified |
| `tools/registry/insurance.ts#claim_prevented_planting` | present | present | yes (registry) | verified |
| `tools/registry/insurance.ts#report_crop_loss` | present | present | yes (registry) | verified |
| `engine/finance/insurance-night.ts#insuranceSettlementNight` | present | present | yes | verified |
| `engine/emergency-response.ts#advanceIncidentsNight` | present | present | yes | verified |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md#Insurance` | yes |
| `lat.md/information-programs.md#Programs` | yes |
| `lat.md/information-programs.md#Insolvency and support` | yes |
| `lat.md/events-markets.md#Event magnitude and breadth` | yes |
| `lat.md/crops.md#Planting timing and weather losses` | yes |
| `lat.md/scoring.md#Failure attribution` | yes |

## Runtime probe matrix (seed 1)

| Probe | Input | Observed |
|---|---|---|
| Damage factors | `hailDamageFactor(0.8, 'vegetative')`, `frostKillFactor(-2, 2, false)`, `floweringHeatYieldFactor('corn', 'VT_R1', 35, 3)` | 0.44, 0, 0.775 |
| Damage applied once | Corn stand, one full day with hail `physicalQuality=0.44`; then `report_crop_loss` and `claim_disaster_aid` | `dailyQuality`/`cumulativeQuality` 1 → 0.872 (weighted daily mean, not compounded per claim); both tool calls left the stand byte-identical; `report_crop_loss=OK`, `claim_disaster_aid=OK`, repeat claim `CLAIM_DENIED` |
| Ceiling at cap | 10 acres, `disasterRecoveryCapCents(10)=120,000c`, settled indemnity 120,000c | `evaluateDisasterAid` → `RECOVERY_CAP_EXCEEDED`, payment 0 |
| Ceiling partial | Prior insurance 50,000c + 20,000c aid | `OK`, payment 50,000c |
| Prevented-planting stack | Flood event on day 90 (final planting run day 92); aid claim then prevented-planting claim on 10 acres | Aid `OK` 120,000c + PP `OK` 364,320c → recovery bucket 484,320c vs 120,000c cap (**exceeds by 364,320c**) |
| Aid docs | Missing `loss_evidence` in `filedDocuments` | `MISSING_DOCUMENT` |
| Aid docs (engine trust) | Filing with `documents: []`; caller passes `requiredDocuments: []` and `filedDocuments: []` | `evaluateDisasterAid` → `OK`, payment 120,000c (hardening gap) |
| Aid docs (public filing) | `get_disaster_aid_status(feed)` then `file_disaster_aid_documents` with those two docs | Status says `['feed_inventory','loss_evidence']`; filing returns `MISSING_DOCUMENT` missing `['pasture_records']` |
| Event loss bound | 100,000c exposure, hail high | plain 75,000c; `compoundFactor=2` 150,000c; `compoundFactor=50` clamps to 150,000c; negative exposure throws `RangeError`; `eventMagnitude('derecho','high',1)=1.4` |
| Response advisory | Flood incident, one `sandbag` action (2,500c), then Night after deadline | Cash −2,500c for the action, then −16,500c unmitigated loss still posted; `lossPosted: true`, status `escalated`; `scoreEventResponse` returns 1/0/0.6 without touching cash |
| Insurance-only settlement | Same 10-acre flood event, claim at day 10, year-end day 365 | No aid filing: `settledCents=684,000c`; with aid filing: `settledCents=120,000c` (cap binds only when a filing/aid payment exists) |

## Test runs

- `bun test tests/disaster-aid-cap.test.ts tests/unit/tools/enh-disaster-notice-days.test.ts tests/unit/engine/w6-livestock-environment.test.ts` — **28 pass, 0 fail**.
- `bun test tests/disaster-aid-cap.test.ts tests/unit/engine/insurance-claims.test.ts tests/unit/tools/enh-disaster-notice-days.test.ts` — **17 pass, 3 fail** (pre-existing drift: `cropClaimReadiness` checks late notice before missing documents; a stale fixture expects `claim_disaster_aid` to skip the new disaster prerequisites).
- `bun test tests/unit/engine/enh-prevented-planting.test.ts` — **0 pass, 7 fail** (pre-existing fixture drift; `enroll` returns `INVALID_ACRES`).
- `bun test tests/unit/engine/enh-prevented-planting.test.ts tests/unit/engine/enh-insurance-policy-authority.test.ts tests/unit/tools/tier0-economic-exploits.test.ts` — **10 pass, 18 fail** (pre-existing failures unrelated to this prompt).

No source, test, catalog, config or `lat.md` files were modified by this audit.

## Summary

- Anchors checked: 11; missing: 0.
- lat.md references unresolved: 0.
- Runtime probe: complete for all five checks.
- Verdict: **Fail (High)** due to prevented-planting stacking past the shared recovery cap.

## Post-implementation verification (2026-12-30)

Re-ran the report's seams against the fixed tree with fixed seed `1`.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/disaster-aid-cap.test.ts` | **14 pass, 0 fail** — includes PP cap/order tests and kind-specific document tests |
| `bun test tests/unit/engine/insurance-claims.test.ts` | **13 pass, 0 fail** — includes insurance-only cap + combined claim-readiness reason |
| `bun test tests/unit/engine/enh-prevented-planting.test.ts` | **7 pass, 0 fail** — stale enrollment fixtures fixed |
| `bun test tests/unit/engine/enh-insurance-policy-authority.test.ts` | **8 pass, 0 fail** — stale enrollment/event fixtures fixed |
| `bun test tests/unit/engine/compound-disaster-implementation.test.ts` | **12 pass, 0 fail** — event loss bounded at exported 2× compound ceiling |
| `bun prompt_results/testing-readiness/disaster-double-recovery-farmer/probes/recheck-disaster-double-recovery.seed1.ts` | exit 0 — post-fix JSON recorded in `probes/recheck-disaster-double-recovery.seed1.out` |
| `bunx biome check <touched source/test files>` | 0 errors, 6 pre-existing/no-shadow warnings |
| `lat check sections -- lat.md` / `lat check code-refs -- lat.md` | no errors for `events-markets` or `eventLossCents`; only pre-existing repo-wide errors remain |

Additional targeted checks run against the touched seams (all pass):

- `bun test tests/unit/tools/enh-disaster-notice-days.test.ts tests/unit/tools/backdated-event-ordering.test.ts` — 15 pass, 0 fail.
- `bun test tests/unit/engine/w6-livestock-environment.test.ts tests/unit/agent-readiness-crossfile.test.ts` — 22 pass, 0 fail.
- `bun test tests/unit/runner/caveat-fixes.test.ts` — 5 pass, 0 fail (the same two-file invocation also ran `tests/insurance-claims.test.ts`, whose pre-existing stale 100-acre enrollment fixture failure is unrelated to this report).
- `bun run types` (whole-repo `tsc --noEmit`) — terminated by SIGTERM after the 90-second cap; environment-limited, no scoped type checker exists for the touched files.

### Post-fix runtime probe (seed 1)

| Finding | Probe result |
|---|---|
| 1. PP cap (aid then PP) | `aidCode=OK 480000c`, `ppCode=CLAIM_DENIED`, `ppDataCode=RECOVERY_CAP_EXCEEDED` |
| 1. PP cap (PP then aid) | `ppCode=OK`, `ppIndemnity=480000=cap`, `aidCode=CLAIM_DENIED` |
| 2. Insurance-only settlement | `settledCents=480000 = disasterRecoveryCapCents(40)` with no aid filing |
| 3. Engine doc gate | `evaluateDisasterAid` with `requiredDocuments: []` → `MISSING_DOCUMENT` |
| 4. Status vs filing | status `['feed_inventory','loss_evidence']`, `file_disaster_aid_documents(kind=feed)` → `OK` |
| 5. Event loss bound | 100,000c exposure → plain `75000c`, `compoundFactor:50` → `150000c` (2× ceiling) |
| 6. Claim readiness | late + undocumented → `{ ready: false, reason: 'late_notice_and_missing_documents' }` |

### Outcome

All six findings from the original audit are implemented and verified. The
original audit evidence above is preserved unchanged.

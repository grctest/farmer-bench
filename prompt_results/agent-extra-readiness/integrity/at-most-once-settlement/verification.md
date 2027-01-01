# Verification

Verification run on 2026-12-29 against the current `src/`, `catalog/` and `lat.md/` tree.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | The symbol and its live-caller chain were read in the current source tree. |
| `runtime-probed` | Observed through the public dispatcher with fixed seed `1` (or an engine pass invoked on dispatcher-produced state). |
| `committed-artifact` | Read from the shipped seed-1 reference JSON in `docs/reference/`. |

## Probe

- Script: `probes/probe-at-most-once.seed1.ts`
- Output: `probes/probe-at-most-once.seed1.out`
- Command: `bun prompt_results/agent-extra-readiness/integrity/at-most-once-settlement/probes/probe-at-most-once.seed1.ts`
- Fixed seed: `1`

### Probe stages and observed results

| Stage | Observation |
|---|---|
| Orientation | `get_ecosystem_markets` → `OK`; catalog programs `eco-carbon-cover` (5y), `eco-water-quality` (3y), `eco-biodiversity` (5y). |
| Practice evidence seam | Completed `WO-001` (`fertilize`, `F-001`, 1 acre) produced an auto operations-log entry with `filedByAgent: false`; manual `file_log_entry` against `WO-001` → `ALREADY_FILED`. |
| Season enrollment | `enroll_ecosystem_market_season` → `FIELD_PRACTICE_INELIGIBLE` (`no_filed_practice:nutrient_management`, `missing_practice_action:fertilize`). |
| Catalog enrollment + verify | `enroll_ecosystem_market` → `OK`; `verify_ecosystem_credits` → `REJECTED` with the same reasons and `creditsIssued: 0`. |
| Verified fixture | Engine helper `verifyEcosystemCredits` on `ECO-0-2-1` produced `creditsIssued: 1296`, `settlementQuoteCents: 1,166,400`. |
| Explicit settlement | `settle_ecosystem_credits` → `OK`, `paymentCents: 1,166,400`; `cash` and `other_income` each moved `+1,166,400`; one posting `POST-000039`; record marker `note: 'credits settled'`, `settledYearIndex: 0`, `settledDay: 2`. |
| Duplicate explicit call | `ALREADY_SETTLED`; posting count unchanged. |
| One Night after explicit settle | Settlement posting count remains 1; record stays `verified` (`endsYearIndex 3`), not expired. |
| Auto-settlement first (forced expiry) | `expireEcosystemRecordsForState` posted `Auto-settle ecosystem credits ECO-0-2-1` = `+1,166,400` `cash`/`other_income`; marker written; `NOTICE-ECOSYSTEM-SETTLED-ECO-0-2-1` emitted; record status `expired`; explicit tool afterwards → `NOT_VERIFIED`; ledger balanced. |
| Explicit first, then forced expiry through both Night passes | Additional cash delta `0`; settlement posting count stays 1; marker retained; ledger balanced. |
| Committed seed-1 reference | `energy_biogas_ecosystem_credits` scenario: `outcome: completed`, `ledgerBalanced: true`, `settle_ecosystem_credits` → `OK`, `finalHash cd561f45…`. |

## Source symbol anchors and live-caller chains

| Anchor | File / symbol present | Live caller chain |
|---|---|---|
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | `ecosystemSettlementCents` → explicit tool and both Night paths; also `verifyEcosystemCredits`/`verifyEcosystemCreditsForYear` quote, `ecosystemNavCents`, `ecosystemPermanenceClawback`. |
| `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` | yes | `src/farmbench/tools/registry/insurance.ts` `get_non_crop_insurance` (quote, line 1423) and `claim_non_crop_loss` (claim, line 1840). |
| `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` | yes | `src/farmbench/tools/registry/diversification.ts:316` tool and `src/farmbench/engine/systems.ts:180` year-end Night pass. |
| `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` | yes | `financialLifecyclesNight` in `finance/lifecycle-night.ts:30` → Night composer `finance-system.ts:158`. |
| `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` | yes | `sweepComplianceFilings` in `compliance.ts:346` ← `settlementSweepsNight` in `finance/lending-night.ts:167` ← Night composer. |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md#Ecosystem markets` | yes |
| `lat.md/finance-night.md#Lifecycle and structure wear` | yes |
| `lat.md/enterprise-economics.md#Diversified enterprises` | yes |
| `lat.md/invariants.md` (ecosystem record invariants) | yes |
| `lat.md/finance.md` (`advanceFinancialLifecycles` caller) | yes |

## Tests run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts` | 0 pass / 3 fail — `TypeError: failed to file evidence` from `fileOperationsLog` (the same evidence seam reported as F1) |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` | 4 pass / 5 fail — same `failed to file evidence` fixture failure |
| `bun test tests/unit/engine/credit-insurance-specialty-contracts.test.ts tests/unit/engine/diversified-enterprises.test.ts` | 21 pass / 1 fail — the failure is an unrelated `INSUFFICIENT_CASH` vs `INSUFFICIENT_FUNDS` expectation in `diversified-enterprises.test.ts` |

## Fixture disclosure

The public enrollment/verification path was proven blocked before the settlement seam was exercised. To test settlement at-most-once without touching finance or ledger state, the probe:
1. enrolled `ECO-0-2-1` through the public `enroll_ecosystem_market` tool,
2. replaced that record with the output of the engine's documented `verifyEcosystemCredits` helper (same record id, same fields, no ledger or finance mutation),
3. exercised the public `settle_ecosystem_credits` tool and both Night engine passes.

Forced expiry in the Night tests sets only the record's `endsYearIndex`/`endsDay` to the current clock; `finance`, `ledger` and `clock` are unchanged. This is the only record-level fixture in the probe.

## Limitations

- A full live 365-day dispatcher year was not run; the simulator costs approximately 10+ seconds per simulated day here. Year-scale evidence is limited to source verification plus the committed seed-1 reference artifact.
- The committed seed-1 reference `seed1Attempt` is not profitable (`profitCents: -23,045,970`, `harvestedCropLots: 0`); that is outside this narrow settlement lens and is recorded only for completeness.
- The committed `energy_biogas_ecosystem_credits` scenario exercises explicit settlement on a synthetic verified state, not public verification or Night auto-settlement.
- The Night auto-settlement guard was tested with a forced expiry because no public contract reaches its end in year 0.

## Post-implementation verification (2026-12-31)

Re-run against the current tree after implementing F1–F7 and the `NOT_VERIFIED` hint. The original audit evidence above is preserved.

### New probe

- Script: `probes/probe-public-loop.seed1.ts` (fixed seed `1`)
- Output: `probes/probe-public-loop.seed1.out`
- Command: `bun prompt_results/agent-extra-readiness/integrity/at-most-once-settlement/probes/probe-public-loop.seed1.ts`

Observed:

| Stage | Observation |
|---|---|
| Plant work order | `plant_field` → `OK`; auto operations-log entry `plant`/`WO-001` with `filedByAgent: false` |
| Season enrollment | `enroll_ecosystem_market_season` → `OK`, `endsYearIndex: 0`, `endsDay: 365` |
| Public verification | `verify_ecosystem_credits` → `OK`, `accepted: true`, `creditsIssued: 14`, `settlementQuoteCents: 25200` |
| In-season expiry | record `expiredAtClockAfterVerify: true` at day 365 |
| Night auto-settlement | cash +25,200 and `other_income` +25,200; one posting `Auto-settle ecosystem credits ECO-0-120-1` with once key `ecosystem:F-001:0`; notice `NOTICE-ECOSYSTEM-SETTLED-ECO-0-120-1`; record `expired` with `note: 'credits settled'`; ledger balanced |
| Explicit tool after auto-settle | `NOT_VERIFIED` with `{ status: 'expired', enablingTool: 'enroll_ecosystem_market_season' }` |

### Re-run of the original probe

- Command: `bun prompt_results/agent-extra-readiness/integrity/at-most-once-settlement/probes/probe-at-most-once.seed1.ts`
- Observed: `manualLogCode: "OK"`, `seasonEnrollCode: "OK"` with `endsYearIndex: 0` / `endsDay: 365`; explicit settle `OK` once with once key `ecosystem:F-001:0`; duplicate `ALREADY_SETTLED`; auto first pays once and subsequent explicit `NOT_VERIFIED`; explicit first then both Night passes adds 0; ledger balanced.

### Targeted tests run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts` | 6 pass / 0 fail (includes the 3 new regression tests: public in-season loop, smaller-work-order coverage rejection, typed-marker scoring fallback) |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` | 9 pass / 0 fail |
| `bun test tests/ecosystem-evidence.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/engine/crp-carbon-double-dip.test.ts` | 7 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-15b.test.ts` | 15 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` | 21 pass / 0 fail |
| `bun test tests/unit/admin-fixes-certification.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` | 11 pass / 1 fail — unrelated power-export assertion (pre-existing) |
| `bun test tests/unit/engine/w9-environmental-externalities.test.ts` | 11 pass / 1 fail — unrelated invalid-evidence status expectation (pre-existing) |
| `bun test tests/unit/fail-closed-evidence.test.ts` | 6 pass / 1 fail — unrelated appeal reputation test (pre-existing) |
| `bun test tests/unit/agent-readiness-v2-crossfile.test.ts` | 13 pass / 2 fail — unrelated sheep tests (pre-existing) |
| `bunx biome check src/farmbench/engine/ecosystem-markets.ts src/farmbench/engine/scoring.ts src/farmbench/tools/registry/advanced-systems.ts tests/unit/engine/ecosystem-settlement-once.test.ts` | 0 errors, 6 pre-existing warnings in `advanced-systems.ts` |

### Notes

- `lat.md/marketing-channels.md#Ecosystem markets` was not edited: its claim that the one-year short-term option makes settlement reachable in a season is now true, and its evidence claim remains accurate.
- Golden/reference artifacts were not regenerated; the changes do not alter the committed seed-1 settlement scenario's contract terms (that scenario uses explicit settlement on a synthetic record).

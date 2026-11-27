# Verification — `crop insurance policy`

## Evidence classes

- **source-verified** — read directly from current `src/` in this audit.
- **committed-artifact** — dated root README/CHANGELOG statement, not runtime proof.
- **runtime-probed** — none (no dispatcher probe, `bun test`, check chain, or live provider; no operator authorization).
- **historical** — prior audit/design claims, not used to establish status.

## Declared frame

seed `1` (declared only), ruleset `standard`, shipped opening finance/insurance state, 365 days / 1,460 ticks. No probe executed.

## Symbol status

| Prompt-cited symbol | Status | Evidence |
|---|---|---|
| `createInsurancePolicy` | present | `engine/insurance-engine.ts:140-204` |
| deadlines 15/137/200 | present only as defaults; live path 74/196/227 | `insurance-engine.ts:171-175`; `calibrated-finance.ts:215-225`; `tools/registry/insurance.ts:207-229` — CI-01 |
| `indemnityCents` | present, live at settlement | `insurance-engine.ts:228-236`; `finance/insurance-night.ts:233-238` |
| `preventedPlantingCents` factor 0.55 | present | `insurance-engine.ts:239-258` |
| `finance/insurance-night.ts` | present | `engine/finance/insurance-night.ts:60-341` |
| `lienSaleGuard` / `COVENANT_CHECK_DAY` / thresholds | present | `engine/lender.ts:34,66-88,661-691,795+` |
| `COUNTERPARTY` / reputation multipliers / `recordDefaultReputation` | present but not wired to insurance | `engine/reputation.ts:18-42,106-126,255-266`; `INSURANCE_ADJUSTER_SERVICE.standingNeutral` — CI-04 |
| `get_insurance_status` | present, no caller overrides | `tools/registry/observe.ts:1133-1208` |
| `runTick` / `postLedgerEntry` / `computeNav` / `assertStateInvariants` | present | cited in stage files |
| `scoreEventResponse` payout | advisory-only per prompt guardrail; not treated as payout | `engine/events.ts` |

## Cross-checks performed

Read relevant lat.md design docs and root README/CHANGELOG; traced registry → schemas → availability → dispatcher validation → handlers → engine → Night finance composer → observation → ledger/NAV → invariants; searched callers for every named helper; confirmed `indemnityCents` has a live Night caller, insurance-maintained covenant evaluated, adjuster standing-neutral, fraud fine conditionally skipped.

## Not done

No runtime calls, tick advances, seed playthrough, tests, full check chain, live provider, or writes outside this output folder.

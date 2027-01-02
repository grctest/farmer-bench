# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. **No runtime
dispatcher probe was executed**; the evidence class for every claim is
`source-verified` unless labelled otherwise. Read-only helper introspection was used
only to enumerate registered tool definitions and confirm pure-function outputs; it is
not a dispatcher probe.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench/` |
|---|---|---|---|---|
| `src/farmbench/engine/finance.ts#borrowOperatingLine` | yes | yes | yes | 9 |
| `src/farmbench/engine/finance.ts#repayOperatingLine` | yes | yes | yes | 6 |
| `src/farmbench/engine/finance.ts#accrueInterest` | yes | yes | yes | 6 |
| `src/farmbench/engine/finance.ts#requestEmergencyMicro` | yes | yes | yes | 3 |
| `src/farmbench/engine/credit.ts#creditDecision` | yes | yes | yes | 13 |
| `src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT` | yes | yes | yes | 18 |
| `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` | yes | yes | yes | 9 |
| `src/farmbench/engine/credit.ts#creditProductAvailable` | yes | yes | yes | 11 |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/credit.ts#applyOverdraftDistress` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/lending-night.ts#operatingLineRateBps` | yes | yes | yes | 6 |
| `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/finance/lending-night.ts#covenantsNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/lender.ts#OPERATING_LINE_DUE_DAY` | yes | yes | yes | 20 |
| `src/farmbench/engine/lender.ts#COVENANT_CHECK_DAY` | yes | yes | yes | 17 |
| `src/farmbench/engine/lender.ts#COVENANT_THRESHOLDS` | yes | yes | yes | 12 |
| `src/farmbench/engine/lender.ts#CURE_WINDOW_DAYS` | yes | yes | yes | 3 |
| `src/farmbench/engine/lender.ts#checkLenderCovenants` | yes | yes | yes | 3 |
| `src/farmbench/engine/lender.ts#rolloverOperatingLine` | yes | yes | yes | 3 |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 |
| `src/farmbench/engine/lender.ts#lienSaleStatusForLot` | yes | yes | yes | 17 |
| `src/farmbench/engine/lender.ts#recordCollateralPledge` | yes | yes | yes | 5 |
| `src/farmbench/engine/lender.ts#recordLienRelease` | yes | yes | yes | 3 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 149 |
| `src/farmbench/engine/reputation.ts#LENDER_REPUTATION_KEY` | yes | yes | yes | 9 |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | 12 |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | 16 |
| `src/farmbench/engine/reputation.ts#reputationServiceFeeMultiplier` | yes | yes | yes | 12 |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | yes | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 29 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 24 |
| `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | yes | yes | yes | 4 |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | — |

## Source files cited

- `src/farmbench/engine/finance.ts`
- `src/farmbench/engine/credit.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/finance/obligations-night.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/calibrated-finance.ts`
- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/tools/registry/finance-credit.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/settlement-guard.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`

## lat.md references

`lat.md/tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`,
`finance.md`, `finance-night.md`, `information-programs.md`, `events-markets.md`,
`enterprise-economics.md`, `marketing-channels.md`, `scoring.md`, `invariants.md`,
`simulation.md`, `state-model.md`, `persistence.md`, `error-model.md`,
`architecture.md`, `compliance-trade.md`, `community-welfare.md`, `catalog-domains.md`,
`runner-internals.md`, `runner-scripts.md`, `scripts-and-tooling.md`, `validity-evidence.md`
all exist and were read for this audit; no unresolved path was found.

## Registration / exposure checks (pure introspection)

- `TOOL_REGISTRY` contains exactly one entry each for `borrow_operating_line`,
  `repay_operating_line`, `get_credit_status`, `get_lender_status`, `pledge_collateral`,
  `release_lien`, `pay_off_lien`, `file_lender_package`, `request_emergency_micro`.
- None is marked `placeholder`; none carries an `available` state predicate.
- `availableToolsForState(standardOpening, 'morning')` includes all of the above;
  `availableToolsForState(standardOpening, 'night')` exposes only the read tools from this
  set (`get_credit_status`, `get_lender_status`), matching the declared `M/A/E` phases.
- `providerVisibleTools()` includes the three principal line tools.

## Pure-arithmetic proofs (source-verified)

- `operatingLineRateBps` for every rating `A|B|C|D` and lender score `0|50|100` on the
  standard opening returned `875` bps (pure helper evaluated; no dispatcher run). The
  source algebra is conclusive: the smallest possible pre-clamp value is
  `8.0 + 2.5 × 0.9 = 10.25%`, above `CALIBRATED_LENDERS.commercialOperating.maxRatePct`
  `8.75`, so `[min 7.75, max 8.75]` always returns the ceiling.
- `accrueInterest` integer-cent arithmetic: `1,000,000¢` at `875 bps` posts
  `round(1,000,000 × 875 / (10,000 × 365)) = 240¢` per Night; 365 Nights = `87,600¢`.

## What was NOT verified

- No `bun test`, no full check chain, no live model provider.
- No fixed-seed public-dispatcher probe (not authorized); therefore no claim that a
  dispatcher call succeeds, that a 365-day run reaches a terminal state, or that the
  opening-to-year-end hash is stable.
- No committed artifact was used to establish today's status.

## Implementation pass (targeted commands)

Run after the OL-11 … OL-19 fixes. All commands were scoped to the touched files; no
whole-repo check, build or golden regeneration was run.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/finance-operating-line.test.ts` | 17 pass, 0 fail (new regression file) |
| `bun test tests/credit-authority.test.ts` | 21 pass, 0 fail (line-rate expectations updated to the charged formula) |
| `bun test tests/unit/backlog-agent2.test.ts` | 25 pass, 0 fail |
| `bun test tests/collateral-receipt.test.ts tests/warehouse-receipt-implementation.test.ts` | 20 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-lender-covenant-collateral-farmer.test.ts` | 22 pass, 0 fail |
| `bunx tsc --noEmit -p <scoped tsconfig>` | exit 0, no diagnostics |
| `bunx biome check <touched files>` | no errors (2 pre-existing warnings) |

### Fresh source-derived numbers

- `operatingLineRateBps` on the standard opening: `A` 831 bps, `B` 850 bps, `C` 875 bps
  (previously a flat 875 for every rating); a `lender_spread_step_up_pts: 1` state is
  strictly higher than the unstepped baseline and is capped at `crisisMaxRatePct` 1075 bps.
- `borrow_operating_line` at rating `D`: `NO_NEW_CREDIT`, `enablingTool: get_credit_status`,
  state object unchanged. At rating `C`: `OK`, `debtCents` +100,000¢.
- `repay_operating_line`: no debt → `NOTHING_TO_REPAY`; zero cash with a live line →
  `INSUFFICIENT_FUNDS` (`cashCents`, `requiredCents`, `shortfallCents`,
  `enablingTool: sell_spot`); capped payment → `OK` with `partial: true`.
- `buildObservation(drawn).lender.operatingLineDueDay` is `275` for a plain borrower;
  `buildObservation(base).lender` stays `undefined` when no debt is carried.

### Not re-run

- No fixed-seed 365-day or second-year run (structural invariance only; `OL-05` stays an
  evidence note).
- No `bun run types` (whole-repo) — a scoped `tsc --noEmit` covered the touched files.
- No golden/reference regeneration.

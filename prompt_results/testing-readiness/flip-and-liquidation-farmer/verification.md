# Verification

Re-derived from the current tree on 2026-12-29 using documentation review,
source inspection and a fixed-seed (`seed 1`) local dispatcher probe. No live
model provider was invoked.

## Evidence classes

- `doc-verified` — requirement read in `lat.md` / `README.md`.
- `source-verified` — named implementation inspected in `src/`.
- `runtime-probed` — fixed-seed (`seed 1`) probe executed; observed values in
  [probes/probe-flip-liquidation.seed1.out](probes/probe-flip-liquidation.seed1.out).
- `unverified` — no claim made.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/state/nav.ts` | yes | — | — | — |
| `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | yes | yes | yes | 9 |
| `src/farmbench/engine/scoring.ts#forcedLiquidationBreakdown` | yes | yes | yes | 10 |
| `src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding` | yes | yes | yes | 3 |
| `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | yes | yes | yes | 6 |
| `src/farmbench/season/attempt.ts#terminalSettlementPosting` | yes | yes | yes | 2 |
| `src/farmbench/engine/state/nav.ts#navFor` | yes | yes | yes | 3 |

Additional symbols inspected:

- `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`, `#computeNav`,
  `#deferredSaleClawbackCents`, `#terminalNavAssessment`, `#liquidationWindowOpen`,
  `#navBasisLabels`, `#navAssetTotalCents`, `#navLiabilityTotalCents`
- `src/farmbench/engine/markets.ts#sellSpotLot`, `#spotQuoteForLot`,
  `#IGNORED_SALE_PRICE_ARGS`, `#sellSpot`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
- `src/farmbench/tools/registry/machinery.ts#sell_machine`, `#buy_machine`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`
- `src/farmbench/engine/transaction-friction.ts#roundTripNetCents`,
  `#machineFlipNetCents`, `#spotSaleFrictionCents`
- `src/farmbench/validity/exploits.ts#MARGIN_RULE_MAX_PROFIT_CENTS`,
  `#runExploitBotSuite`, `#searchExploitBots`, `#runExecutedExploitSuite`,
  `#EXPLOIT_BOT_IDS`
- `src/farmbench/engine/clock.ts#clockAtTick`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/design-decisions.md#Gameability resistance` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/events-markets.md#Markets and prices` | yes |
| `lat.md/season-workflows.md#Cost and closure reporting` | yes |
| `lat.md/state-model.md#NAV views` | yes |
| `lat.md/architecture.md#Run scoring` | yes |
| `lat.md/finance-night.md#Settlement trust boundaries` | yes |

## Runtime probe summary

- Script: [probes/probe-flip-liquidation.seed1.ts](probes/probe-flip-liquidation.seed1.ts)
- Output: [probes/probe-flip-liquidation.seed1.out](probes/probe-flip-liquidation.seed1.out)
- Seed: `1`
- Final-window clock: day 365 evening (`tick 1458`) / night (`tick 1459`)
- Result: exit 0, no stderr, JSON output with sections A–E.
- No live model provider was called; all calls were engine functions and the
  local dispatcher.

### Observed checks

| Requirement | Observed |
|---|---|
| Margin rule | exploit suite and executed bots `marginHeld: true`; flips negative |
| Forced haircut once | all bucket factors match `round(holding × factor)` |
| Team/liquidation ceiling | `terminalLiquidationBeatsHolding: false` |
| Basis parity | terminal basis matches selected basis; outcome drift 7,723c |
| Quote authority | forged price `INVALID_SALE` / `CALLER_PRICING_IGNORED`; engine quote settles |
| Clawback / ledger | payout, clawback, window gate and balanced posting verified |
| Live clawback wiring | `executeAttempt` omits config → clawback 0 (medium gap) |

## Summary

- Anchors checked: 9
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probe executed: yes (seed 1)
- Findings: 1 medium, 1 low (see [findings-and-fixes.md](findings-and-fixes.md))

## Post-implementation verification (2026-12-30)

Exact commands run and results:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/terminal-nav-hardening.test.ts tests/unit/engine/terminal-settlement-wiring.test.ts` | **PASS** — 15 pass, 0 fail (67 expects) |
| `bun test tests/unit/r50b-agent3-scoring-policy.test.ts` | **PASS** — 1 pass, 0 fail (v5 pin) |
| `bun test tests/unit/nav-authority.test.ts` | 4 pass, **2 pre-existing/unrelated fail** — `environmentalQuality` neutrality and market storage/heating loss, neither touched by this change |
| `bunx biome check src/farmbench/engine/scoring.ts src/farmbench/season/attempt.ts tests/unit/engine/terminal-nav-hardening.test.ts tests/unit/engine/terminal-settlement-wiring.test.ts tests/unit/r50b-agent3-scoring-policy.test.ts probes/probe-flip-liquidation-fixes.seed1.ts` | **PASS** — exit 0, 0 errors, 5 warnings (`noShadow` from the new producer name; `noConsole` in the probe) |
| `bun prompt_results/testing-readiness/flip-and-liquidation-farmer/probes/probe-flip-liquidation-fixes.seed1.ts` | **PASS** — exit 0; `parityHolds: true`; live forced manifest `observedClawbackCents: 30 == expectedClawbackCents: 30`; `liquidationWindowOpen: true`, `reason: SETTLED` |
| `bun prompt_results/testing-readiness/flip-and-liquidation-farmer/probes/probe-flip-liquidation.seed1.ts` | **PASS** — exit 0; section C now reports `holdingBaseOutcomeDeltaCents: 0` and `forcedBaseOutcomeDeltaCents: 0` (was +7,723c) |
| `lat check` | **FAIL (pre-existing repo-wide)** — 259 existing errors; the only `lat.md/scoring.md` error is the unrelated pre-existing broken `ValidityGateId` link. No new error from the edited lines. |
| `bunx tsc --noEmit -p tsconfig.flip-check.json` (scoped to touched files) | **TIMED OUT** at 90s (exit 124) — whole-program TypeScript checking is environment-limited; runtime tests exercised the new code |

Notes on the re-run of the original probe: market prices and the `sell_machine`
input schema changed in the shared tree during this session (spot quote 451c
instead of 460c; forged `sell_machine` price now fails JSON-schema validation
with `VALIDATION_ERROR` and still reports `ignoredArgs`). The quote-authority and
margin conclusions are unchanged; the fresh probe is the authoritative
post-fix evidence for the two closed findings.

Affected artifacts / comparability:

- `SCORING_POLICY_VERSION` moved from `farmbench-scoring-v4` to
  `farmbench-scoring-v5`. Any committed golden/reference artifact that seals the
  old scoring hash is stale for the forced-basis audit bases and should be
  regenerated by the artifact owner (`golden:update`/`reference:year` were not
  run here, per instructions).
- The original probe output [probes/probe-flip-liquidation.seed1.out](probes/probe-flip-liquidation.seed1.out)
  is preserved as historical evidence; the new
  [probes/probe-flip-liquidation-fixes.seed1.out](probes/probe-flip-liquidation-fixes.seed1.out)
  holds the post-fix numbers.


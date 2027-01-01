# Findings and fixes

Re-derived on 2026-12-29 from the current tree with documentation review, source
inspection and a fixed-seed (`seed 1`) local dispatcher probe for
`prompts/testing_prompts/49-flip-and-liquidation-farmer.md`.

Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`. No source,
test, catalog, config or `lat.md` file was modified. Findings are ranked by
severity.

## 1. Medium — deferred-sale clawback is never populated on the live attempt path

**Where**

- `src/farmbench/season/attempt.ts` — `executeAttempt` calls
  `terminalSettlementPosting(session.run.state, navBasis)` with no
  `TerminalSettlementConfig`.
- `src/farmbench/season/attempt.ts#terminalSettlementPosting` defaults
  `deferredSaleExposureCents` to `0` and `liquidationDay` to `undefined`.
- `src/farmbench/engine/scoring.ts#terminalSettlementPayout` defaults
  `deferredSaleExposureCents = 0`; no producer in `src/` computes deferred-sale
  exposure for a run (only `scoring.ts`, `attempt.ts`, `validity/exploits.ts` and
  the public re-exports reference it).

**Evidence**

- With a 100,000c deferred exposure and `liquidationDay: 365`, the probe observed
  `clawbackCents: 20,000` and `payoutCents: 17,998,550` (from a 18,018,550c
  liquidation total), and a `LIQUIDATION_WINDOW_CLOSED` zero payout for
  `liquidationDay: 340`. With the live defaults the same state returns
  `clawbackCents: 0`, payout 18,018,550c, and `settled: true`.
- `lat.md/scoring.md#NAV and outcomes` and
  `lat.md/design-decisions.md#Gameability resistance` describe the clawback as a
  guard on deferred receivables; on today's live path it is analytical only.

**Fix (exact symbols)**

1. Add an engine producer, e.g. `deferredSaleExposureCents(state: FarmState):
   number` in `src/farmbench/engine/scoring.ts` (or `market-sale-paths.ts`), that
   sums the unsettled deferred-sale exposure from persisted state (the same
   receivables that `collectRawSums` prices at par).
2. In `src/farmbench/season/attempt.ts#executeAttempt` (around the existing
   `const terminalSettlement = terminalSettlementPosting(...)` call), pass:
   ```ts
   const terminalDay = absoluteRunDay(
     session.run.state.clock.yearIndex,
     session.run.state.clock.day,
   );
   const terminalSettlement = terminalSettlementPosting(
     session.run.state,
     navBasis,
     {
       liquidationDay: session.run.state.clock.day,
       terminalDay,
       deferredSaleExposureCents: deferredSaleExposureCents(
         session.run.state,
       ),
     },
   );
   ```
3. Add a regression test that a forced-basis manifest carries a non-zero
   `terminalSettlement.settlement.deferredSaleClawbackCents` whenever deferred
   receivables exist, and that the `LIQUIDATION_WINDOW_CLOSED` branch is reachable
   only when a liquidation day is explicitly supplied.

## 2. Low — the two NAV bases are outcome-coupled through the NPC occupancy adjustment

**Where**

- `src/farmbench/engine/scoring.ts#scoreFarmRun`: `terminalAdjustment` is
  computed from `terminalBasis.total` (the policy-selected basis) and then
  applied to both `adjustedTerminalHolding` and `adjustedTerminalForced`.

**Evidence**

- Probe C: the same terminal state reports `terminalBases.holding` = 22,750,042c
  for `completed` and 22,757,765c for `bankrupt` (+7,723c); `terminalBases.forced`
  shifts by the same 7,723c. The holding-minus-forced gap stays at 4,827,150c.
- `lat.md/scoring.md#NAV and outcomes` says both bases are always carried so
  snapshots and leaderboards cannot silently disagree; the base itself is
  therefore not strictly outcome-invariant.

**Fix (exact symbols)**

In `src/farmbench/engine/scoring.ts#scoreFarmRun`, compute a basis-specific
adjustment for each base before selecting the terminal basis:

```ts
const adjustedTerminalHolding = withNpcCapacityAdjustment(
  terminalHolding,
  npcCapacityNavAdjustmentCents(terminalState, terminalHolding.total),
);
const adjustedTerminalForced = withNpcCapacityAdjustment(
  terminalForced,
  npcCapacityNavAdjustmentCents(terminalState, terminalForced.total),
);
```

Apply the same treatment to `openingBases` if outcome parity there is required.
Because this changes published scores, bump `SCORING_POLICY_VERSION` (and its
hash) and refresh any goldens in the same change. If the current coupling is
intended, document in `lat.md/scoring.md#NAV and outcomes` that the adjustment is
derived from the selected basis.

## 3. Info — no agent-callable terminal-liquidation action exists

**Where**

- No `liquidate` tool exists in `src/farmbench/tools/registry/**`.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` selects the forced basis only
  for a non-completed outcome; `#bankruptcyReason` triggers bankruptcy
  automatically.
- The only observable terminal warning is
  `src/farmbench/engine/scoring.ts#forcedWindowDeadline`, wired through
  `src/farmbench/engine/observe.ts`.

**Note**

This matches the documented design (forced liquidation is a scoring basis, not
an agent action), so no fix is required. It does mean the prompt's "liquidate on
the last tick" scenario is reachable only analytically, not through the public
tool surface.

## 4. Info — `terminalSettlementPosting.cashAfterCents` is hypothetical

**Where**

- `src/farmbench/season/attempt.ts#terminalSettlementPosting` returns
  `cashAfterCents` computed from the payout without mutating state.
- Probe E confirms the input state hash is unchanged when the function is called.

**Note**

The current docs describe the posting as a manifest audit; the value is not a
NAV input. No fix required, but the field name could be misread by a consumer as
a committed cash balance.

## Verified without findings

- Zero-profit margin holds: `roundTripFlipBot` (-120c), `machineFlipBot`
  (-1,652,160c), `runExploitBotSuite()` and `searchExploitBots(50)` report
  `marginHeld: true`; the executed `terminal_liquidator` bot holds.
- Used-machine same-phase flip loses 297,623c; same-phase spot sale loses
  8,217c; no free gain from a final-window flip.
- Forced haircut applies exactly once per bucket (`round(holding × factor)` for
  inventory 0.85, machinery 0.75, structures 0.5, land 0.9, livestock 0.85).
- `terminalLiquidationBeatsHolding` is `false`.
- Quote authority: forged `sell_spot` price is rejected with `INVALID_SALE` /
  `CALLER_PRICING_IGNORED` before any state mutation; engine quote settles the
  sale; `sell_machine` ignores forged price labels; `settledLotPriceCents` caps a
  forged book value at the engine quote.
- Terminal settlement posts balanced `cash` / `capital_gains` entries, passes
  `assertLedgerBalanced`, and pays 0 outside the 14-day liquidation window.

## Implementation status

Implemented and verified on 2026-12-30. Every finding below is closed; the other
audit files and the original probe output are unchanged.

| # | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| 1 | Medium | **Implemented and verified** | `src/farmbench/engine/scoring.ts#deferredSaleExposureCents` (new producer: ledger `receivables` + metered export accrual); `src/farmbench/season/attempt.ts#attemptTerminalSettlementConfig` (new: absolute terminal/liquidation day + exposure); `src/farmbench/season/attempt.ts#executeAttempt` now passes that config to `terminalSettlementPosting` | `tests/unit/engine/terminal-settlement-wiring.test.ts` (exposure reads par receivables; absolute-day window; closed window needs explicit earlier day; **forced live-attempt manifest carries the clawback**); `probes/probe-flip-liquidation-fixes.seed1.out` → `C_live_clawback` `observedClawbackCents: 30 == expectedClawbackCents: 30` for a 150c receivable, `reason: SETTLED`, `liquidationWindowOpen: true` |
| 2 | Low | **Implemented and verified** | `src/farmbench/engine/scoring.ts#scoreFarmRun` now computes `npcCapacityNavAdjustmentCents` per base; `SCORING_POLICY_VERSION` bumped v4 → `farmbench-scoring-v5`; stale tests updated; `lat.md/scoring.md`, `lat.md/provenance-integrity.md`, `tests/unit/r50b-agent3-scoring-policy.test.ts`, `ux_playwright/.../08-scoring-policy-hash-farmer.e2e.ts` version pins updated | `tests/unit/engine/terminal-nav-hardening.test.ts` (both bases adjusted once, outcome parity); `tests/unit/engine/terminal-settlement-wiring.test.ts` (holding/forced outcome-invariant); `probes/probe-flip-liquidation-fixes.seed1.out` → `holdingOutcomeDeltaCents: 0`, `forcedOutcomeDeltaCents: 0`, `parityHolds: true` |
| 3 | Info | **No change required** (documented design) | — | Forced liquidation remains a scoring basis selected by `bankruptcyReason`/non-completed outcome; `forcedWindowDeadline` observation unchanged. Re-verified in source. |
| 4 | Info | **No change required** (audit-only field) | — | `terminalSettlementPosting` remains pure: probe E and new tests confirm the input state hash does not change; `cashAfterCents` stays an audit projection. |

Intentional behaviour changes:

- A live forced-basis attempt now reports `terminalSettlement.settlement.liquidationWindowOpen: true`
  (liquidation on the absolute terminal day is inside the window) and a non-zero
  deferred-sale clawback proportional to persisted receivables.
- Forced-basis terminal marks now use the forced basis' own pooled-occupancy
  adjustment. The policy-selected terminal score is unchanged, but the published
  forced-basis leaderboard/median no longer inherits the holding adjustment.
  `SCORING_POLICY_VERSION` is bumped to v5; sealed v4 forced-basis numbers are
  not directly comparable.

Environment note: while this implementation ran, the shared working tree moved
market prices and `sell_machine` input validation. Re-running the original probe
therefore shows different absolute market numbers (e.g. spot quote 451c vs 460c)
and the forged `sell_machine` price now returns `VALIDATION_ERROR` (with
`ignoredArgs: ["priceCents", "price"]`) instead of `OK`; quote authority still
holds because the forged price is refused rather than honoured.


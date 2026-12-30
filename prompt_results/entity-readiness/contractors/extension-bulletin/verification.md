# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe (fixed-seed dispatcher run) was executed. All evidence
in this pass is **source-verified** or **committed-artifact**.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | yes | yes | yes | line 51; `extension_bulletin` line 63 |
| `src/farmbench/engine/info-network.ts#adviceSource` | yes | yes | yes | line 135 |
| `src/farmbench/engine/info-network.ts#adviceObservation` | yes | yes | yes | line 432 |
| `src/farmbench/engine/info-network.ts#adviceQualityMultiplier` | yes | yes | yes | line 549 |
| `src/farmbench/engine/info-network.ts#MIN_ADVICE_ERROR_BAND_MULTIPLIER` | yes | yes | yes | line 405 = 0.15 |
| `src/farmbench/engine/info-network.ts#adviceBiasScore` | yes | yes | yes | line 530 |
| `src/farmbench/engine/info-network.ts#adviceConflictDiscount` | yes | yes | yes | line 538 |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | line 271; `get_advice` only entry |
| `src/farmbench/engine/market-advice.ts#advanceAdviceNight` | yes | yes | yes | line 394 |
| `src/farmbench/engine/market-advice.ts#adviceSaleDecision` | yes | yes | yes | line 527 |
| `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` | yes | yes | yes | line 563 |
| `src/farmbench/engine/market-advice.ts#chargeAdviceHours` | yes | yes | yes | line 204 |
| `src/farmbench/engine/market-advice.ts#adviceOwnerHoursToday` | yes | yes | yes | line 197; never reset |
| `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` | yes | yes | yes | line 87 = 100 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | line 79; `completedClock` line 96 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `infoView` line 5632 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | not reached at 0¢ |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | hub |
| `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` | yes | yes | yes | line 1682 |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | yes | sensor-fidelity authority |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | unrelated to advice path |

## Guide-symbol check (prompt-specific helper names)

| Name cited by prompt | Result |
|---|---|
| `advisorAdvice` | present in `src/farmbench/engine/advisories.ts`; used by `get_advice` for the no-source report |
| `adviceObservation` | present (`info-network.ts` line 432) |
| `adviceQualityMultiplier` | present (`info-network.ts` line 549) |
| `rumourItem` | present (`info-network.ts`); not on the extension_bulletin read path |

## Source files cited

- `src/farmbench/engine/info-network.ts` — present
- `src/farmbench/engine/info-state.ts` — present
- `src/farmbench/engine/info-sensors.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present
- `src/farmbench/engine/market-advice.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present
- `src/farmbench/engine/scenario.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | resolved as `tool-plumbing.md` |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |

## End-to-end route trace (extension_bulletin)

| Stage | Public tool / action | Handler | Engine mutation | Persistence / observation | Evidence |
|---|---|---|---|---|---|
| Exposed | `get_advice` | `infoAdviceToolEntries` | — | registry line 145, provider-visible line 223 | source-verified |
| Reachable | `get_advice` (no preconditions) | `availableToolsForState` no predicate | — | phase `*`, domain `observe` | source-verified |
| Zero-fee | `get_advice source=extension_bulletin` | `visitCostCents=0` skips `INSUFFICIENT_FUNDS` | `chargeAdviceHours` +0.25 h | `adviceOwnerHoursToday` | source-verified |
| Generation | `get_advice` | `adviceObservation` + `adviceQualityMultiplier` | — | `AdviceRead` recorded | source-verified |
| Lag staging | `get_advice` (market topic) | `makePendingAdviceRequest` | `pendingAdviceRequests` | `dueAt = D+3`, `signalRef` | source-verified |
| Lag delivery | `advanceAdviceNight` (Night) | `finance-system.ts` line 183 | `deliveredSignals` | `get_advice signalRef` | source-verified |
| Decision use | `sell_spot` / contract rails | `adviceSaleDecision` + `adviceSalePriceMultiplier` | price, ±100 bps cap | `adviceSaleMemo` | source-verified |
| Observation | `buildObservation` | `info` slice | — | `adviceSources`, `adviceReads`, `pendingAdvice`, `enablingTool` | source-verified |
| Invariants | `assertStateInvariants` | `assertAdviceState` | — | caps, dedupe, non-negative counters | source-verified |
| Settlement | — | no ledger posting at 0¢ | none | — | source-verified |

## Runtime status

- Fixed-seed dispatcher probe: **not run**. The prompt allowed a minimal probe
  only with explicit operator authorization; none was given, so no runtime
  behavior is claimed.
- Committed artifact cross-checks read (not executed):
  - `tests/unit/midfixes-contract-advice.test.ts` — zero-cost read on negative
    cash succeeds and charges owner time; paid read refused.
  - `tests/unit/engine/enh-advice-journal-outcomes.test.ts` — `extension_bulletin`
    read rendered in `buildObservation` with confidence and outcome matching.
  - `tests/unit/engine/contractor-transaction-wellbeing-network.test.ts` —
    `adviceSource('extension_bulletin').accuracy > 0.5`.

## Summary

- Anchors checked: 21
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Findings: 2 High, 5 Medium, 5 Low open; 2 resolved (EB-R1, EB-R2)

# Stage 4 — Compounding (Partially functional)

Night compounding charges are balanced and clamped, but the ladder is ruleset-gated and undisclosed.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Partial | source-verified | `advanceDisposalCompounding:1490`, `disposalCompoundCharge`, `DISPOSAL_COMPOUND_CAP_CENTS`, `DISPOSAL_COMPOUND_PATHOGEN` |
| Executed | Pass | source-verified | Night caller `finance/lifecycle-night.ts#disposalCompoundingNight:47` → `finance-system.ts:136` |
| Effective | Pass (realism_v1 only) | source-verified | gate at `livestock-husbandry.ts:1496-1500`; `standard` returns state unchanged |
| Settled | Pass | source-verified | balanced `fines` debit / `cash` credit, fine clamped to available cash (`:1504+`) |
| Observable | Fail | source-verified | no in-tool or observation disclosure of the active ladder |

## Trace

`staleDisposalClock` returns a stale record from `pairedDisposalClear`; `disposalCompoundCharge(daysLate)` is capped by `DISPOSAL_COMPOUND_CAP_CENTS` and clamped to `finance.cashCents`. Neighbour complaints/outbreak use the isolated `disposal.avian` RNG stream (ruleset-gated). Standard ruleset is byte-neutral by design; the gap is disclosure (DS-03), not a broken charge.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Live Night caller | source-verified | `finance-system.ts:136` |
| Realism gate / standard no-op | source-verified | `livestock-husbandry.ts:1496-1500` |

Finding DS-03 (medium). No runtime probe.

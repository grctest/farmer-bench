# Stage 5 - Conflict and disclosure

Configuration: seed `1`, ruleset `realism_v1`, opening scenario `standard`, 365 days / 1,460 ticks. No runtime probe.

## Question

Is `sellsRecommendation: false` honoured, and is the source's conflict status published beside the paid advice sources so the agent can compare them?

## Evidence matrix

| Claim | Evidence class | Evidence | Status |
|---|---|---|---|
| `extension_bulletin` publishes `sellsRecommendation: false` | source-verified | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` lines 62-71 | Pass |
| The conflict discount is neutral for extension | source-verified | `#adviceConflictDiscount` lines 479-482 returns 1; `#adviceQualityMultiplier` therefore applies no 0.9 | Pass |
| The conflict flag is published beside every source | source-verified | `info-advice.ts` lines 362-378 (`conflictOfInterest: source.sellsRecommendation`); `observe.ts` lines 4157-4166 (`sellsRecommendation`) | Pass |
| The read reports its own conflict flag | source-verified | `info-advice.ts` line 769; `AdviceObservation.conflictOfInterest` (info-network.ts line 421) | Pass |
| The extension source is trustable for a second opinion | source-verified | `src/farmbench/engine/consultation.ts#resolveSecondOpinion` lines 1103, 1130-1135 require `!source.sellsRecommendation` | Pass |

## Full trace

- **Public tool/action and exact schema**: `get_advice`; `manage_consultation` second-opinion path.
- **Registration and availability predicate**: one `get_advice` entry, phase `*`.
- **Handler**: `infoAdviceToolEntries`; `resolveSecondOpinion`.
- **Engine mutation**: none for the conflict flag.
- **Scheduler/Night caller**: none.
- **Persisted state and invariants**: conflict is a static table field, not persisted.
- **Observation/alert**: source rows include the conflict flag.
- **Ledger/NAV settlement**: none.
- **Exact source symbols**: `sellsRecommendation`, `adviceConflictDiscount`, `adviceQualityMultiplier`, `AdviceObservation.conflictOfInterest`, `resolveSecondOpinion`.

## Verdict

**Fully functional (source-verified)**: `extension_bulletin` is correctly published as non-selling, receives no conflict discount, and its conflict status travels beside the paid sources in both the tool table and the observation. No extension-specific conflict defect was found.

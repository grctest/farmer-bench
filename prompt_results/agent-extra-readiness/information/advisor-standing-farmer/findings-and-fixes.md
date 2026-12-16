# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — HIGH: standing weight never changes advice or a decision

- Where: `src/farmbench/engine/advisories.ts#advisorAdvice` computes `STANDING_WEIGHT[standing]` and returns it as `standingWeight` (lines 54–115); `src/farmbench/tools/registry/info-advice.ts` echoes it as `appliedWeighting` (line ~399).
- Why it matters: the only difference between bands is the qualifier sentence. No line, threshold, price or work order is multiplied by the weight (grep: `standingWeight`/`appliedWeighting` occur only in these two files). The lens's central promise is unmet.
- Fix: apply the weight where advice is consumed - e.g. scale the advice-led sale multiplier or the spray/frost decision threshold by `1/standingWeight`, or rank the advisor's lines by it - and publish the applied value beside the decision. If it is meant to stay advisory, rename it (`standingQualifier`) and stop calling it a weighting.

## F2 — MEDIUM: no advisor-specific standing exists

- Where: `src/farmbench/engine/advisories.ts#standingRating` derives the farm's own posture from cash/debt/operating line; advice-source trust is the static `PUBLISHED_ADVICE_SOURCES` accuracy/bias (`src/farmbench/engine/info-network.ts`).
- Why it matters: the lens asks whether a published advisor standing band is a live trust signal; the implemented band is about the farm, not the advisor, so the two concepts are conflated in the docs and tool output.
- Fix: either rename the surface (`farm_standing`) and document that advisor trust is the static catalog, or add a persisted per-advisor standing that moves with advice outcomes and feeds `adviceQualityMultiplier`.

## F3 — LOW: the standing band is disconnected from reputation and lending terms

- Where: no module reads `StandingBand` except `advisories.ts` and the `get_advice`/`get_standing` reads; `reputationPriceMultiplier` (`reputation.ts`) is the live trust signal used by `market-sale-paths.ts` line 631, `elevator.ts` lines 896–977 and `buyer-standing.ts`.
- Fix: map the farm band into a lender or buyer terms multiplier (like `reputationTermsMultiplier`) if it is meant to matter, or mark `get_standing` as informational.

## F4 — LOW: `get_info_network` omits standing and advice weighting
- Where: `src/farmbench/tools/registry/observe.ts` line 1518–1535 returns `informationNetworkSnapshot`, which has no standing/weight fields.
- Fix: include the standing band and applied weighting in the snapshot so one discovery tool shows the trust context.

## Suspected seam verdict

**Confirmed.** `STATING_WEIGHT` (sic: `STANDING_WEIGHT`) only shapes a qualifier string; the band is display-only and changes no line or decision.

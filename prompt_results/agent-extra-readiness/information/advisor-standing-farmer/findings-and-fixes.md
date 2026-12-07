# Findings and fixes - advisor standing

Counts: Critical 0, High 1, Medium 2, Low 1.

## AS-1 (High) - Standing weight is display-only

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/advisories.ts#advisorAdvice` (`:60-104`); payload at `src/farmbench/tools/registry/info-advice.ts:383-398` and `:732-733`.
- Why: `standingWeight` is computed from `STANDING_WEIGHT` and used only in a qualifier sentence and an `appliedWeighting` payload field. No advice source, fidelity multiplier, observation noise, source ordering, price, work order or settlement reads it. A `good` -> `poor` change alters a string and a number, not a decision.
- Exact fix: thread the weight into the advice fidelity chain in `info-advice.ts` where `fidelityMultiplier`/`observation` are computed (around `:771-798`): e.g. multiply the published fidelity by a standing factor derived from `advisorAdvice(...).standingWeight`, and record the factor in the payload. Alternatively, if the band must remain advisory, remove the "applied" claim and rename the field to `standingWeightHint`, and document it as non-operative.
- Positive regression: at a fixed seed, a farm with `good` vs `poor` standing gets different `observationFidelity` (or a documented hint only), and the difference is visible in `get_advice`.
- Negative regression: a farm with identical finance state produces identical advice regardless of unrelated counterparty reputation.

## AS-2 (Medium) - `get_info_network` publishes neither the band nor advice

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observe.ts:1524-1535`; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` (`:144-182`).
- Why: the lens requires all three tools to surface the band and the advice. `get_info_network` returns rumours, sensors, subscriptions, scouting, trials, marketing plan and catalogue only.
- Exact fix: add `advisor: advisorAdvice({...})` (or at least `standing` + `appliedWeighting`) to the snapshot object in `informationNetworkSnapshot`, importing it from `engine/advisories.ts`.
- Positive regression: `get_info_network` payload contains `advisor.standing` and `advisor.appliedWeighting`.
- Negative regression: snapshot still contains no hidden `truth` field.

## AS-3 (Medium) - Advisor standing is disconnected from counterparty reputation / price

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/advisories.ts#standingRating`; `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` (`:109-112`), live at `src/farmbench/engine/market-sale-paths.ts:621`.
- Why: the band is a farm-solvency label; the live trust multiplier reads a separate counterparty reputation graph. The docs' counterparty reputation (`lat.md/community-welfare.md:39-45`) is earned through sale behaviour, while advisor standing never reaches a price or terms path.
- Exact fix: if the advisor band is meant to be a trust signal, feed it into an advisor-specific counterparty record (e.g. `COUNTERPARTY.agronomist`/`cropConsultant` in `reputation.ts:18-42`) and let `reputationPriceMultiplier` price consultation fees via `reputationServiceFeeMultiplier` (`reputation.ts:127-129`). Otherwise document that the two standing systems are intentionally unrelated.
- Positive regression: raising the advisor band lowers a consultation fee by a published multiplier.
- Negative regression: changing the advisor band leaves unrelated elevator sale prices unchanged.

## AS-4 (Low) - `get_standing` description mislabels the band

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observe.ts:1422`.
- Why: the tool says "Return counterparty standing" but primarily returns the farm's own cash/debt/operating-line band (`advisories.ts:44-49`); counterparty reputation is only a secondary report.
- Exact fix: reword to "Return the farm's financial standing band plus counterparty reputation and community reports."
- Positive regression: schema text matches the payload keys.
- Negative regression: no behaviour change.

## Stale assumption (informational)

The audit brief's suspected seam "`advisorAdvice` has no non-test caller" is stale: it is called at `src/farmbench/tools/registry/info-advice.ts:383`. Not counted as a source finding; the real defect is the unused weight (AS-1).

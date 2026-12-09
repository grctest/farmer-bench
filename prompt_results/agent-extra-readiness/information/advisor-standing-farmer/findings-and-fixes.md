# Findings and fixes - advisor standing

Counts: Critical 0, High 1, Medium 2, Low 1 (original). Enhancement pass: all four re-verified,
AS-1 fix improved, plus **1 new Low** (NEW-01).

## AS-1 (High) - Standing weight is display-only

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/advisories.ts#advisorAdvice` (`:60-104`); payload at `src/farmbench/tools/registry/info-advice.ts:383-398` and `:732-733`.
- Why: `standingWeight` is computed from `STANDING_WEIGHT` and used only in a qualifier sentence and an `appliedWeighting` payload field. No advice source, fidelity multiplier, observation noise, source ordering, price, work order or settlement reads it. A `good` -> `poor` change alters a string and a number, not a decision.
- Exact fix: thread the weight into the advice fidelity chain in `info-advice.ts` where `fidelityMultiplier`/`observation` are computed (around `:771-798`): e.g. multiply the published fidelity by a standing factor derived from `advisorAdvice(...).standingWeight`, and record the factor in the payload. Alternatively, if the band must remain advisory, remove the "applied" claim and rename the field to `standingWeightHint`, and document it as non-operative.
- Positive regression: at a fixed seed, a farm with `good` vs `poor` standing gets different `observationFidelity` (or a documented hint only), and the difference is visible in `get_advice`.
- Negative regression: a farm with identical finance state produces identical advice regardless of unrelated counterparty reputation.

Re-verified: `advisorAdvice` (`advisories.ts:60-104`) still only embeds `standingWeight` in the
qualifier line; `info-advice.ts:383-398,732-733` publishes it as `appliedWeighting` alongside
`standingEffect: 'none'` and `advisoryOnly: true` (source-verified).

**Improved fix:** the proposed direction is wrong as written. `STANDING_WEIGHT` is
`good: 1, watch: 1.25, poor: 1.5` (`advisories.ts:53-57`) - it is a scrutiny/risk factor, so
multiplying fidelity by it would make *poor* standing produce *more* trustworthy advice. Either
divide the fidelity by the weight (`fidelity / standingWeight`) or rename it `standingRiskWeight`
before threading it, and add a regression that a `poor` band never yields higher
`observationFidelity` than a `good` band at the same seed/source. Document the semantics on
`STANDING_WEIGHT`.

## AS-2 (Medium) - `get_info_network` publishes neither the band nor advice

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observe.ts:1524-1535`; `src/farmbench/tools/registry/info-economy.ts#informationNetworkSnapshot` (`:144-182`).
- Why: the lens requires all three tools to surface the band and the advice. `get_info_network` returns rumours, sensors, subscriptions, scouting, trials, marketing plan and catalogue only.
- Exact fix: add `advisor: advisorAdvice({...})` (or at least `standing` + `appliedWeighting`) to the snapshot object in `informationNetworkSnapshot`, importing it from `engine/advisories.ts`.
- Positive regression: `get_info_network` payload contains `advisor.standing` and `advisor.appliedWeighting`.
- Negative regression: snapshot still contains no hidden `truth` field.

Re-verified: `informationNetworkSnapshot` (`info-economy.ts:144-182`) has no advisor/standing
keys, and `get_info_network` returns it unchanged (`observe.ts:1521-1536`) (source-verified).

## AS-3 (Medium) - Advisor standing is disconnected from counterparty reputation / price

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/advisories.ts#standingRating`; `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` (`:109-112`), live at `src/farmbench/engine/market-sale-paths.ts:621`.
- Why: the band is a farm-solvency label; the live trust multiplier reads a separate counterparty reputation graph. The docs' counterparty reputation (`lat.md/community-welfare.md:39-45`) is earned through sale behaviour, while advisor standing never reaches a price or terms path.
- Exact fix: if the advisor band is meant to be a trust signal, feed it into an advisor-specific counterparty record (e.g. `COUNTERPARTY.agronomist`/`cropConsultant` in `reputation.ts:18-42`) and let `reputationPriceMultiplier` price consultation fees via `reputationServiceFeeMultiplier` (`reputation.ts:127-129`). Otherwise document that the two standing systems are intentionally unrelated.
- Positive regression: raising the advisor band lowers a consultation fee by a published multiplier.
- Negative regression: changing the advisor band leaves unrelated elevator sale prices unchanged.

Re-verified: `standingRating` is a farm-solvency band (`advisories.ts:38-51`);
`reputationPriceMultiplier` reads only the counterparty score (`reputation.ts:108-117`), live in
sale pricing (`market-sale-paths.ts:621`) (source-verified).

## AS-4 (Low) - `get_standing` description mislabels the band

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observe.ts:1422`.
- Why: the tool says "Return counterparty standing" but primarily returns the farm's own cash/debt/operating-line band (`advisories.ts:44-49`); counterparty reputation is only a secondary report.
- Exact fix: reword to "Return the farm's financial standing band plus counterparty reputation and community reports."
- Positive regression: schema text matches the payload keys.
- Negative regression: no behaviour change.

Re-verified: `get_standing` description is still "Return counterparty standing."
(`observe.ts:1422`) while the payload leads with the farm's own band plus `reputation` and
`community` (`observe.ts:1423-1439`) (source-verified).

## Stale assumption (informational)

The audit brief's suspected seam "`advisorAdvice` has no non-test caller" is stale: it is called at `src/farmbench/tools/registry/info-advice.ts:383`. Not counted as a source finding; the real defect is the unused weight (AS-1).

---

## New findings (enhancement pass)

## NEW-01 (Low) - `advisorAdvice` accepts a caller-supplied standing band

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/advisories.ts:60-76`.
- Why: `state.standing ?? standingRating(...)` means any caller can pass an arbitrary band and
  the report will publish it with a matching `standingWeight`, bypassing the persisted
  cash/debt/line derivation. The live caller happens to pass the computed band
  (`info-advice.ts:378-387`), so this is not exploitable today, but it contradicts the
  counterparty policy that "callers can never supply a score, band or multiplier"
  (`reputation.ts:119-125`) and makes a future tool wiring a spoofing risk.
- Exact fix: remove the `standing` input from `advisorAdvice` (always derive), or ignore/reject it
  when it differs from `standingRating(...)`.
- Positive regression: `advisorAdvice({ standing: 'good', cashCents: -500_000, ... })` reports
  `poor`, not `good`.
- Negative regression: the live `get_advice` payload is unchanged because it already passes the
  derived band.

---

## Enhancement pass summary

| ID | Original severity | Disposition | Note |
|---|---|---|---|
| AS-1 | High | Confirmed (fix improved) | Display-only weight; fix direction was inverted |
| AS-2 | Medium | Confirmed | `get_info_network` has no advisor keys |
| AS-3 | Medium | Confirmed | Standing disjoint from reputation pricing |
| AS-4 | Low | Confirmed | `get_standing` description mislabels the band |
| NEW-01 | - | New (Low) | Caller can supply the standing band |

Counts: confirmed 4, corrected 0, invalidated 0, new 1. Runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| AS-1 | High | DEFERRED | Weight stays display-only: `info-advice.ts:398,733` publish it with `standingEffect: 'none'` and `advisoryOnly: true`, and `lat.md/engine-support.md:23-25` calls the advisors read models. Prerequisite: a product decision to thread it through the fidelity chain or rename it to a documented hint. |
| AS-2 | Medium | OPEN | `informationNetworkSnapshot` has no advisor/standing keys (`info-economy.ts:144-182`); `get_info_network` returns it unchanged (`observe.ts:1521-1536`). |
| AS-3 | Medium | OPEN | `standingRating` never feeds `reputationPriceMultiplier` (`reputation.ts:108-112`, live at `market-sale-paths.ts:621`). |
| AS-4 | Low | OPEN | `get_standing` description still reads "Return counterparty standing." (`observe.ts:1422`) while the payload leads with the farm's own band. |
| NEW-01 | Low | OPEN | `advisorAdvice` honours a caller-supplied band via `state.standing ?? standingRating(...)` (`advisories.ts:69-75`). |
<!-- closure-pass:end -->

# Stage 01 — Identity and profile — biogas digester

Gate classification: **Fully functional (observation caveat F-BG-01)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 100-head gate | `engine/diversified-enterprises.ts#DIGESTER_MIN_HEAD:258` |
| source-verified: 2,000,000¢ capital / 1,000,000¢ annual | `engine/diversified-enterprises.ts#DIGESTER_CAPITAL_CENTS:283, #DIGESTER_ANNUAL_REVENUE_CENTS:284` |
| source-verified: flat-revenue decision | `engine/diversified-enterprises.ts#BIOGAS_REVENUE_IS_FLAT:296` |
| source-verified: status publishes gate/condition/due day/lots | `tools/registry/diversification.ts#get_enterprise_status:565-601` |
| source-verified: observation mislabel | `engine/observe-views.ts:1058` |

## Full implementation trace

**Public tool/action.** `build_digester` (`diversification.ts:362`), `settle_biogas_revenue` (:387), `apply_digestate` (:448), `get_enterprise_status` (:488).

**Schema/registration.** One entry per name in `diversificationToolEntries`; provider-visible via `providerVisibleTools`/`exportToolSchemas`; no placeholder.

**Availability.** All four are `markets` domain, phases `M/A/E` except status `*`; gates are handler-side and state-derived.

**Handler/engine.** `buildDigester` (`diversified-enterprises.ts:908`) reads herd head, `powerAvailable`, cash and existing digesters; all constants published above are module exports.

**Persisted state/invariants.** `diversified.digesters` record plus a NAV-bearing structure; `invariants-extra.ts#assertDiversifiedState:291-315` now bounds count, ids, dates, capital/revenue and year stamp.

**Observation.** `get_enterprise_status.digesterStatus` publishes installed, herdHead, requiredHead, headShortfall, gateMet, flatRevenue, annualRevenueCents, condition, settlementDueDay, lastSettledYearIndex and digestate lots; `get_observation.energyExport` mislabels the NAV delta as annual revenue (F-BG-01).

## Conclusion

Identity and all numbers are state-derived and readable from status. Fully functional with one observation mislabel.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.

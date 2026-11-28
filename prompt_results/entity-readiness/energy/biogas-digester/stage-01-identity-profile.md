# Stage 01 — Identity and profile — biogas digester

Gate classification: **Fully functional (Exposed/Reachable/Executed/Effective)** for identity; observation caveat at Stage 06.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `DIGESTER_MIN_HEAD=100`, capital 2,000,000¢, flat 1,000,000¢ | `engine/diversified-enterprises.ts:258,283,284` |
| source-verified: `BIOGAS_REVENUE_IS_FLAT=true` (contract decision, not feedstock tariff) | `engine/diversified-enterprises.ts:291-296` |
| source-verified: digestate ID / 10 kg per head / 2¢ per kg | `engine/diversified-enterprises.ts:287-289` |
| source-verified: status publishes head gate, condition, due day, lots, next tool | `tools/registry/diversification.ts:565-601` |
| source-verified: every status number read from state | `tools/registry/diversification.ts:568-595` |

## Full implementation trace

**Public tool/action.** `get_enterprise_status` (`tools/registry/diversification.ts`, `digesterStatus` at `:565-601`) publishes `installed`, `digesterId`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `condition`, `settlementDueDay`, `lastSettledYearIndex`, `digestateLots` and `enablingTool`. Build/settle/apply tools are registered in the same file around `:360-470`.

**Schema/registration/exposure.** One entry per tool name in `TOOL_REGISTRY`; provider-visible via `tools/registry.ts#providerVisibleTools` / `#exportToolSchemas`; no placeholder or shadow entry. All numbers are state-derived from `extendedSystems.diversified.digesters[0]` and the published constants.

**Availability/reachability.** Status is phase `*`; build/settle/apply are handler-gated by herd head, power, cash and single-build checks (`diversified-enterprises.ts:912-951`, `:1003-1014`, `:1097-1135`).

**Handler → engine → scheduler/Night → persisted state.** `buildDigester` (`:908`) creates a `DigesterState` with `installedYearIndex/Day` and a NAV-bearing structure; `settleBiogasRevenue` (`:999`) stamps `lastSettledYearIndex`; Night invariants bound condition/state fields.

**Observation/ledger/NAV.** `digesterStatus` is the disclosure surface; ledger postings recompute cash; `digesterNavDeltaCents` (`:899`) reaches NAV. The observation mislabel is Stage 06 / F-BG-01.

## Conclusion

Identity and profile are state-derived and live. Fully functional. Evidence class: **source-verified**; no dispatcher probe.

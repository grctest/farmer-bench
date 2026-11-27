# Stage 04 — Sale or payment resolution

Entity: **`local_csa` certification**. Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: C-07, C-11.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | `resolveCertificationSale` pays the best covering premium only when records are complete | `engine/certifications.ts#resolveCertificationSale#certificationPremiumPct` | source-verified | PASS |
| 2 | Sale handlers pass state-derived cropId, saleUnits and outlet flag | `tools/registry/markets-tool-sell-spot.ts; tools/registry/market-channels.ts; tools/registry/logistics.ts; tools/livestock/registry-livestock-sales.ts` | source-verified | PASS |
| 3 | `tools/registry/market-channels.ts#sell_direct` passes `channel.requires_certification !== undefined` to `resolveCertificationSale` (source-verified). | `tools/registry/market-channels.ts#sell_direct` | source-verified | PASS |
| 4 | Single registry entry, provider-visible, no placeholder/shadow | `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#TOOL_BY_NAME` | source-verified | PASS |
| 5 | Fees and fines post once through `postLedgerEntry` | `engine/certifications.ts#settleCertificationFraudFines; engine/ledger.ts#postLedgerEntry` | source-verified | PASS |
| 6 | Gate failures recorded for this stage: Certification premium is not applied at every sale outlet; `local_csa` outlet gate checks presence, not value, of `requires_certification` | `findings-and-fixes.md#C-07,C-11` | source-verified | FAIL — C-07, C-11 |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: `tools/registry.ts#TOOL_REGISTRY` (line 401) merges `certificationToolEntries` once; `apply_certification` (order 75), `log_certification_record` (76), `get_certifications` (77); `TOOL_BY_NAME` throws on a duplicate name.
2. Schema: generated closed `inputSchema` from `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `exportToolSchemas` publishes provider-visible entries; dispatcher uses the broader `tools/registry.ts#validationSchemaFor` through `runner/tool-validation.ts#validateToolArgs` (see finding C-05).
3. Availability: `tools/registry.ts#availableToolsForState` filters phase `M/A/E` or `*` and domain prerequisites; these entries declare no `available` predicate, so cash/acres are checked in the handler, not by availability.
4. Handler: `tools/registry/certification.ts#apply_certification` / `#log_certification_record` / `#get_certifications`; `runner/dispatcher.ts#invokeToolCore` validates and `normalizeToolArgKeys` mirrors snake_case ids before invocation.
5. Engine mutation: `engine/certifications.ts#createCertificationApplication`, `#recordCertificationPractice`, `#resolveCertificationSale`, `#suspendCertification`, plus `engine/ledger.ts#postLedgerEntry` for fees and fines.
6. Scheduler/Night: `engine/finance/lending-night.ts#settlementSweepsNight` calls `#auditCertificationsNight` (marker `certificationNightAuditKey`) from `engine/finance-system.ts#advanceFinanceSystem`; sales call `#resolveCertificationSale` synchronously.
7. Observation: `engine/observe-views.ts#buildObservationTail` credentials slice; `engine/observe-alerts.ts#programAlerts` reinstatement/expiry/transition deadlines; `tools/registry/certification.ts#get_certifications`.
8. Ledger/NAV: application fee posts `marketing` debit / `cash` credit; fraud fine posts `fines` debit and `cash`/`accounts_payable` credit; `engine/scoring.ts#computeNav` adds `application.feeCents` when `certificationStatusFromState` is certified and subtracts it when suspended.
9. Invariants: `engine/state/invariants.ts#assertStateInvariants` calls `engine/state/invariants-extra.ts#assertCertifications` (unique ids, dated records, bounded arrays) on every tick and snapshot read.

## Entity-specific notes

Stage 04 focuses on sale or payment resolution for `local_csa` — Local/CSA, 12% premium, 800c/acre, 1 record, 10% audit, 0 transition years, restricted to `requires_certification` outlets.

## Stage findings

- **C-07** (Medium) — Certification premium is not applied at every sale outlet
- **C-11** (Medium) — `local_csa` outlet gate checks presence, not value, of `requires_certification`

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.

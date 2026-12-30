# Observation and alerts

## Scope

Verify `get_insurance_status` and `buildObservation` disclose the position, its terms, the next payment/deadline, collateral status and the next enabling tool; a hidden covenant breach or margin call is agent friction.

## Stage verdict

**Partially functional (source-verified; runtime not probed).**

The status tool, the deadline wall, the notice-to-tool mapping and the covenant read surface are live. The payable wall misstates the premium (CI-06) and includes lapsed policies (CI-10); the status response omits documented crop claim counts/next-action data (CI-14); a missing-document refusal lacks an enabling tool (CI-15). Crop insurance has no collateral status because it is unsecured.

## Evidence matrix

| Check | Source symbol | Observed fact | Evidence class |
|---|---|---|---|
| Status tool | `src/farmbench/tools/registry/observe.ts` (`get_insurance_status`) | Phase `'*'`; returns `adjusterService`, `rmaDeadlines`, crop policies (with `holdActive`/`holdCleared`), `policyCount`, `totalPremiumCents`, non-crop policies, `coverageBasis` and per-policy/premium provenance | source-verified |
| Terms visibility | `get_insurance_status` | Each crop policy is returned with `coverageLevel`, `insuredAcres`, `aph`, `projectedPriceCents`, `premiumCents`, `subsidyPct`, deadlines, crop, status and settlement/claim fields | source-verified |
| Deadline wall | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | Publishes four global RMA deadlines plus per-policy sales-closing, acreage-report and premium-due rows with amount and enabling tool where available | source-verified |
| Dec-10 cutoff | `src/farmbench/engine/observe-views.ts` (deadline fan-in) | Adds the `insurance:rma:dec10_cutoff` deadline with `enablingTool: report_crop_loss` when absent | source-verified |
| `buildObservation` parity | `src/farmbench/engine/observe.ts#buildObservation` | Returns deadlines, alerts, notices and cash-flow projection; the cash-flow/obligations slice reads `upcomingObligationItems` (which contains the CI-06/CI-10 premium error) | source-verified |
| Notice-to-tool mapping | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | Maps `INSURANCE_CLAIM_BLOCKED` and `INSURANCE_CLAIM_DENIED` to `appeal_insurance_denial` | source-verified |
| Activation/claim notices | `insurance-night.ts`, `insurance.ts` | `INSURANCE_PREMIUM_DUE`, `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED`, `INSURANCE_COVERAGE_VOID`, `INSURANCE_FRAUD`, `PREVENTED_PLANTING_PAID`, `PREVENTED_PLANTING_DUPLICATE` are emitted with stable ids | source-verified |
| Collateral status | `lat.md/finance.md`, `lienSaleGuard` | Not applicable: a crop policy and its payout are not collateral and cannot be pledged/sold; no collateral field exists on `InsurancePolicy` | source-verified |
| Covenant visibility | `src/farmbench/tools/registry/finance.ts` (`get_credit_status`) | Publishes `insuranceMaintained` and all seven covenant results at read time | source-verified |
| Weather/event enablement | `observe-alerts.ts` | Active event notices and `claim_prevented_planting`'s force-majeure text identify the eligible event ids and final-planting/Dec-10 gates | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_insurance_status` (`observe`, `action: get_insurance`, phase `*`) read schema allows paging keys (`cursor`, `limit`, `year_index`, `from_day`/`to_day`, `mode`, `zone_id`) and no caller economic values. `get_insurance_status` is one registry entry.
- **Registration and availability predicate:** `observeToolEntries` (order 29) — always visible in every phase.
- **Handler:** `src/farmbench/tools/registry/observe.ts` `get_insurance_status` maps policy hold flags, decodes non-crop policies, computes coverage quotes and APH provenance.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** read path; the underlying state is written by `insuranceBillingNight` / `insuranceSettlementNight` / `settleDuePreventedPlanting`.
- **Persisted state and invariants:** reads `state.insurance.policies`, `state.programsState.applications`, `state.clock`; no mutation.
- **Observation / alert:** `buildObservation` interleaves the deadlines/alerts/notices described above; `get_insurance_status` is the detailed view. `Observation.cashFlow` and `get_upcoming_obligations` inherit the CI-06 double-subsidy error.
- **Ledger / NAV settlement:** read-only, no ledger write; terms shown are the persisted values the Night passes will use.
- **Evidence class:** all source-verified; no runtime probe.

## Stage findings

- **CI-06 (High):** the premium obligation shown by observation and `get_upcoming_obligations` is `premiumCents × (1 - subsidyPct)` rather than `premiumCents`.
- **CI-10 (Medium):** a lapsed prior-year policy still appears in the payable wall.
- **CI-14 (Low):** `get_insurance_status` description promises crop active/claim counts, but only raw status and equalities are returned; no claim count/next action or prevented-planting factor in the readout.
- **CI-15 (Low):** the `MISSING_DOCUMENT` refusal from `report_crop_loss` does not name the enabling document tool.


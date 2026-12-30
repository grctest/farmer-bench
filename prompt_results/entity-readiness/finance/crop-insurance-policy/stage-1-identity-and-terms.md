# Identity and terms

## Scope

The instrument is `crop insurance policy` — a per-crop RMA-style policy with sales-closing, acreage-report, premium-due and Dec-10 claim deadlines plus a prevented-planting path. This stage checks whether the terms are catalog/state-derived and exposed by `get_insurance_status`, with no caller-supplied rate, price, premium or deadline able to set them.

## Stage verdict

**Fully functional (source-verified; runtime not probed).**

The policy terms are derived from `calibrated-finance.ts` and persisted on the policy; the tool surface computes them. Caller-supplied premium/deadline keys are advertised by the generated schema but are ignored (reported in [CI-09](findings-and-fixes.md#ci-09)); no caller value changes the terms.

## Evidence matrix

| Check | Source symbol | Observed fact | Evidence class |
|---|---|---|---|
| RMA deadline authority | `src/farmbench/engine/calibrated-finance.ts#RMA_DEADLINES` | Jan-based `salesClosingDay: 74`, `acreageReportDay: 196`, `premiumDueDay: 227`, `dec10CutoffDay: 344`, `noticeOfLossDays: 3` | source-verified |
| Run-day conversion | `src/farmbench/engine/calibrated-finance.ts#rmaDeadlineRunDay`, `src/farmbench/engine/insurance-engine.ts#RMA_INSURANCE_DEADLINES` | Converts once to crop-year run days `15 / 137 / 168 / 285`; every `clock.day` comparison uses the converted values | source-verified |
| Policy construction | `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` | Sets `premiumCents`, `subsidyPct`, `aph`, `projectedPriceCents`, `coverageLevel`, `cropId`; copies deadlines from `RMA_INSURANCE_DEADLINES` or explicit internal input; adds `finalPlantingDay` and `harvestPriceCentsPerBu` for calibrated crops | source-verified |
| Prevented-planting factor | `src/farmbench/engine/insurance-engine.ts#preventedPlantingCents`, `#preventedPlantingCentsForCrop`, `src/farmbench/engine/calibrated-finance.ts#rmaPreventedPlantingFactor` | Default factor `0.55`; crop factors from `RMA_CROP_PROFILES` (corn 0.55, soybean 0.60; the four profiles) | source-verified |
| Policy deadlines read | `src/farmbench/engine/insurance-engine.ts#policyDeadlineDay` | Reads only the policy's own persisted fields; missing optional field returns `null` | source-verified |
| Premium pricing | `src/farmbench/engine/calibrated-finance.ts#rmaProducerPremiumCentsPerAcre`, `src/farmbench/engine/insurance-engine.ts#rmaInsurancePremiumCents` | Producer premium per acre × insured acres; stored `premiumCents` is the producer-paid share | source-verified |
| Status readout | `src/farmbench/tools/registry/observe.ts` (`get_insurance_status`) | Returns `adjusterService`, `rmaDeadlines`, raw crop policies (with deadlines and terms), `policyCount`, `totalPremiumCents`, `coverageBasis` (profile prices, APH, premium and guarantee schedules) | source-verified |

## Complete trace

- **Public tool/action and schema**
  - `get_insurance_status` (`domain: observe`, `action: get_insurance`, `phase: '*'`): read schema allows paging/filter keys only; no caller terms.
  - `enroll_insurance` (`domain: insurance`, `action: enroll`, `phase: 'M/A/E'`): generated closed schema includes `crop`, `coverageLevel`, `insuredAcres`, `fields`, `unitStructure`, `policyId`, plus the ignored read-only keys surfaced by the generated vocabulary (`aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct`, and the extra advertised `premiumCents`/deadline keys from CI-09). An unconditional `allOf` requires `crop` (CI-07).
  - `claim_prevented_planting` (`phase: 'M/A/E'`): schema admits `policyId`, `eventId`/`event`, `acres`; returned factor/guarantee are derived, caller copies are echoed in `ignoredArgs`.
- **Registration and availability predicate**
  - All five crop-insurance tools are registered once in `src/farmbench/tools/registry/insurance.ts` and `src/farmbench/tools/registry/observe.ts`. No placeholder or shadow registration exists; `TOOL_REGISTRY` rejects duplicate names at construction.
  - `availableToolsForState` has no state gate for these entries — only phase gating (`M/A/E` for mutations, `*` for status) and agent admission.
- **Handler**
  - `src/farmbench/tools/registry/insurance.ts` — `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`.
  - `src/farmbench/tools/registry/observe.ts` — `get_insurance_status`.
- **Engine mutation**
  - `createInsurancePolicy` builds the persisted terms; `enroll_insurance` writes `coverageYearIndex`, `coverageStartDay`, `status: 'active'`, and the sales-closing filing marker. `get_insurance_status` is read-only and mutates nothing.
- **Scheduler/Night caller**
  - Night billing and settlement are in `src/farmbench/engine/finance-system.ts#createFinanceSystem` → `insuranceBillingNight` and `insuranceSettlementNight`. Prevented planting settles in `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` → `settleDuePreventedPlanting`.
- **Persisted state and invariants**
  - `InsurancePolicy` in `src/farmbench/engine/insurance-engine.ts`; `FarmState.insurance.policies`.
  - `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState` enforces unique non-empty ids, non-negative integer premium/settled cents, valid coverage/claim dates, and that a positive `settledCents` requires a noticed, documented, covered claim. It is called from `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Observation / alert**
  - `get_insurance_status` returns terms; `src/farmbench/engine/observe-alerts.ts#namedDeadlines` publishes global and per-policy RMA deadlines with the upcoming-deadline wall, and `src/farmbench/engine/observe-views.ts` adds the Dec-10 cutoff if the wall is absent.
- **Ledger / NAV settlement**
  - Enrollment posts no ledger entry. Premium is posted by `insuranceBillingNight` (debit `insurance`, credit `cash`) on the policy's premium day; indemnity is posted by `insuranceSettlementNight` (debit `cash`, credit `other_income`) on day 365. The ledger is the only money authority (`postLedgerEntry`), and `computeNav` reads the ledger via its normal projections.
- **Evidence class**
  - All rows above: `source-verified`; runtime behavior was not re-probed.

## Stage findings

- **CI-09** — `enroll_insurance` advertises caller `premiumCents` and deadline keys but silently ignores them (no `ignoredArgs` echo).
- **CI-07** — unconditional `crop` requirement in the exported schema (see stage 2).


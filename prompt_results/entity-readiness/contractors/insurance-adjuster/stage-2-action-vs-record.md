# Stage 2 — What the adjuster actually does versus what it only records

**Stage verdict: Partially functional.** A timely, documented crop loss does cause a real year-end indemnity posting, and appeal/PP/non-crop paths post cash immediately. However, filing itself only records claim fields; the 7-day hold is a stored date checked once at day 365, and three handlers permit repeat or duplicate payouts.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `report_crop_loss` only mutates policy claim fields and appends a notice; it posts no cash | source-verified | `tools/registry/insurance.ts#report_crop_loss` :216-262 (no `postLedgerEntry` in :158-263) |
| `reportCropLossNotice` consumes persisted policy terms and state-derived document completeness, not caller attestations | source-verified | `engine/insurance-engine.ts#reportCropLossNotice` :577-620; `#claimDocumentsFiledForCrop` :557-574; handler ignores `documentsComplete` (`insurance.ts:179-185`) |
| Year-end settlement computes indemnity from harvest log / standing crop, not from the notice text | source-verified | `engine/finance/insurance-night.ts#insuranceSettlementNight` :105-125 (planted acres/harvested bushels), :178-183 (`indemnityCents`) |
| `cropClaimReadiness` gates the payout on notice, documents and hold | source-verified | `engine/insurance-engine.ts#cropClaimReadiness` :639-663; called at `insurance-night.ts:217` |
| A blocked claim emits `INSURANCE_CLAIM_BLOCKED`, so premium-paid-with-silent-non-payment is avoided | source-verified | `engine/finance/insurance-night.ts:217-239`; void path :192-216; fraud path :126-177 |
| PP claim appends a scheduled item; the Night sweep pays it as other income and removes the item | source-verified | `tools/registry/insurance.ts#claim_prevented_planting` :350-361; `engine/insurance-engine.ts#settleDuePreventedPlanting` :271-327; `engine/finance/lending-night.ts#settlementSweepsNight` :101 |
| Appeal overturn posts cash immediately | source-verified | `tools/registry/insurance.ts#appeal_insurance_denial` :454-470 (ledger), :475-506 (notice/finance sync) |
| Non-crop claim posts cash immediately from state-derived loss | source-verified | `tools/registry/insurance.ts#claim_non_crop_loss` :762-800, :817-833; `engine/non-crop-insurance.ts#resolveNonCropLoss` :522-550 |
| The 7-day hold is never processed per tick; it is compared once at day 365 settlement | source-verified | `engine/insurance-engine.ts:616` stores `reportedDay + 7`; `:656-661` compares to `day`; only caller is `insurance-night.ts:217` |
| Duplicate crop-loss report duplicates a notice id | source-verified | `tools/registry/insurance.ts:229`; `engine/state/invariants.ts#assertUniqueIds` :826-829 |
| Non-crop loss falls back to undamaged asset book value | source-verified | `engine/non-crop-insurance.ts#deriveNonCropLossCents` :512-517 |
| PP claim has no per-event consumption/cap after settlement removes the item | source-verified | `tools/registry/insurance.ts:346-361`; `engine/insurance-engine.ts:310-312` |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `report_crop_loss` accepts `policyId`, `lossDay`, `reportedDay`, `yearIndex`, `documentsComplete` (ignored), `fields` per generated schema (`tools/input-schema-fallbacks.json` entry `report_crop_loss`; shared keys at `input-schema-fallbacks.ts:422-571`). `claim_prevented_planting` accepts `policyId`, `eventId`, `acres`. `appeal_insurance_denial` accepts `policyId`, `claimId`/`noticeId`, plus ignored `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`. `claim_non_crop_loss` accepts `policyId`, `lossDay`, `reportedDay`, `lossCents` (hint), `eventId`, `incidentId` (dispatch-only; see IA-08).
- **Registration / availability predicate:** `insuranceToolEntries` orders 23.2 / 23.5 / 23.6 / 32.3 (`insurance.ts:150,267,383,732`); no `available`, `prerequisite`, or capacity predicate; phase M/A/E via `isToolAvailableInPhase`.
- **Handler:** `report_crop_loss` :158-263; `claim_prevented_planting` :275-379; `appeal_insurance_denial` :391-507; `claim_non_crop_loss` :741-876.
- **Engine mutation:** policy claim fields via `#reportCropLossNotice`; `state.scheduled` item (`PREVENTED_PLANTING_KIND`); notices; ledger postings and `finance.cashCents` for appeal/PP/non-crop.
- **Scheduler / Night caller:** `engine/scheduler/index.ts#runScheduler` has no insurance work order; Night callers are `insuranceSettlementNight` (`finance-system.ts:118`, day 365 only), `settleDuePreventedPlanting` and `settleDueNonCropPremiums` (`lending-night.ts:101-102`), and `insuranceBillingNight` (`finance-system.ts:116`).
- **Persisted state + invariants:** `insurance.policies[].claimYearIndex/claimLossDay/claimReportedDay/claimNoticeMet/claimDocumentsComplete/adjusterHoldUntilDay/settledYear/settledCents` (`insurance-engine.ts:61-77`); `scheduled` (PP); `notices`. `assertStateInvariants` checks notice id uniqueness and ledger/cash only; no insurance-specific rule.
- **Observation / alert:** `report_crop_loss` result data includes `noticeMet`, `noticeDays`, `timelinessReason`, `dec10CutoffDay`, `adjusterHoldUntilDay`, `ready`, `readiness` (`insurance.ts:245-261`); `get_insurance_status` returns policies and non-crop claims; `namedDeadlines` publishes sales-closing/acreage/premium-due from policy fields (`observe-alerts.ts:402-424`).
- **Ledger / NAV settlement:** crop indemnity posts `cash` debit / `other_income` credit at `insurance-night.ts:245-266`; premium posts `insurance` debit / `cash` credit at :44-65; PP at `insurance-engine.ts:286-302`; appeal at `insurance.ts:454-470`; non-crop at :817-833. `scoreFarmRun` reads cash and `receivables` (`scoring.ts:488,508,813`).
- **Exact source symbols:** `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → `tool.invoke` → `reportCropLossNotice`/`cropClaimReadiness`/`insuranceAppealDecision`/`preventedPlantingCentsForCrop`/`resolveNonCropLoss` → `insuranceSettlementNight`/`settlementSweepsNight` → `buildObservation`/`namedDeadlines` → `postLedgerEntry` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS (source-verified).**
- **Reachable — PASS (source-verified):** document completeness requires a filed acreage report plus a persisted program-doc entry (`insurance-engine.ts:557-574`); both are reachable via `file_acreage_report` (`tools/registry/finance.ts:1078-1149`) and `close_program_documents` (`tools/registry/programs.ts:925-1019`).
- **Executed — PARTIAL:** synchronous record mutations and Night settlement are live; the hold has no live tick-by-tick progression.
- **Effective — PARTIAL:** indemnity is state-derived and payable; repeat paths mint cash (IA-02, IA-03) and duplicate notices crash invariants (IA-01).
- **Observable and recoverable — PARTIAL:** result data discloses readiness/reason; denial notices carry no enabling tool to `appeal_insurance_denial` (`observe-alerts.ts#NOTICE_TOOL_BY_CODE` :1495-1547).
- **Settled and durable — PARTIAL:** `settledYear` blocks a second crop settlement in the same year, but PP/non-crop have no equivalent per-event guard.
- **Repeatable and economical — NOT VERIFIED** (no runtime probe).

## Finding links

- **IA-01 (Critical)** duplicate crop-loss notice id → invariant crash.
- **IA-02 (Critical)** non-crop claim pays on an undamaged asset and double-pays.
- **IA-03 (Critical)** PP indemnity repeatable per event day.
- **IA-06 (Medium)** adjuster hold is a redundant stored date, not an independent clock.
- **IA-05 (Medium)** document completeness is caller-self-attested through `close_program_documents`.

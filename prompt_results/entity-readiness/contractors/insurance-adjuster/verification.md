# Verification — `insurance_adjuster`

## Scope and record

- **Audit label.** Seed `farmbench-audit-insurance-adjuster-01` · ruleset `standard` · opening scenario `default home-place farm` · horizon 365 days. This seed is an audit label only: no dispatcher run was performed, so it is not evidence of runtime behavior.
- **Method.** Source-first. Design docs under `lat.md/` (non-test, non-cache), root `README.md` and `CHANGELOG.md` were read for intent; current findings were then derived from direct reads of `src/farmbench/...`. Prior report files in this folder were treated as historical leads only.
- **Evidence classes.** Every material claim in the stage documents is `source-verified` unless explicitly labelled `committed-artifact` (the reference baseline, used only as a non-proxy), `runtime-probed` (none), or `historical` (prior report). No committed artifact was taken as proof that today's source behaves identically.

## Symbol resolution (all resolved in current tree)

| Prompt citation | Current file/symbol | Status |
|---|---|---|
| `INSURANCE_ADJUSTER_SERVICE`, adjuster Dale Ringwald, response band 1–7 days | `engine/insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE` lines 71–94 | present |
| `insuranceToolEntries` | `tools/registry/insurance.ts#insuranceToolEntries` lines 173–1681 | present |
| `exportToolSchemas`, `providerVisibleTools`, `availableToolsForState`, `TOOL_REGISTRY` | `tools/registry.ts` lines 1157 / 968 / 1054 / 844 | present |
| `reportCropLossNotice` | `engine/insurance-engine.ts` lines 1068–1114 | present |
| `insuranceAppealDecision` | `engine/insurance-engine.ts` lines 803–853 | present |
| `CROP_CLAIM_NOTICE_DAYS = 3`, `CROP_ADJUSTER_HOLD_DAYS = 7` | `engine/insurance-engine.ts` lines 1003 / 1006 | present |
| `indemnityCentsFromPolicy` | `engine/insurance-engine.ts` lines 371–404 | present |
| `buildObservation` / insurance status | `engine/observe.ts#buildObservation`; `tools/registry/observe.ts#get_insurance_status` order 29 | present |
| `runTick` | `engine/tick.ts#runTick` lines 83–120 | present |
| `postLedgerEntry` | `engine/ledger.ts#postLedgerEntry` | present |
| `scoreFarmRun` | `engine/scoring.ts#scoreFarmRun` line 1291 | present |
| `assertStateInvariants` / `assertInsuranceState` | `engine/state/invariants.ts#assertStateInvariants` line 127 (insurance call line 137); `engine/state/invariants-insurance.ts#assertInsuranceState` | present |
| `REPUTATION_TRUSTED_MIN_SCORE` (post-remediation note) | `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | not on any insurance claim path; standing-neutral confirmed |
| `pollutionRiderPremiumCents` (post-remediation note) | `engine/waste-system.ts#pollutionRiderPremiumCents` | outside the adjuster claim path |

## Anchors (source-verified)

- **Identity.** `INSURANCE_ADJUSTER_SERVICE` names Dale Ringwald, `responseBandDays {min:1,max:7}`, `standingNeutral: true`, and five expected crop tools. The descriptor is published by `get_insurance_status`.
- **Notice and hold.** `CROP_CLAIM_NOTICE_DAYS = 3` and `CROP_ADJUSTER_HOLD_DAYS = 7`; `reportCropLossNotice` writes `claimNoticeMet`, `claimReportedDay`, `adjusterHoldUntilDay = reportedDay + 7`, and a state-derived `claimDocumentsComplete`.
- **Deadlines.** `RMA_DEADLINES`: sales-closing 74, acreage-report 196, premium-due 227, Dec-10 cutoff 344; all published by `observe-alerts.ts` with enabling tools.
- **Appeal.** `INSURANCE_APPEAL_POLICY.windowDays = 60`, `windowStarts = 'loss_day'`; four outcomes implemented in `insuranceAppealDecision`; authoritative denial authored only in `insuranceSettlementNight` on the terminal day-365 Night tick (INS-A2).
- **Prevented planting.** `PREVENTED_PLANTING_EVENT_IDS` = flood, drought, frost, hail, cold_snap, winter_storm, heat_wave; all present as catalog event ids in `catalog/data/events/events.json`; filing and Night settlement gated by policy/event/year keys.
- **Settlement.** Premium billed once on `premiumDueDay` with `premiumBilledYearIndex`; crop indemnity settles once on day 365 with `settledYear`/`settledCents`; appeal and non-crop claims post cash/other_income synchronously; `assertInsuranceState` requires a paid claim to be noticed, documented and same-year.

## Deliberate omissions and constraints honored

- **No tests run.** No `bun test`, `npm test`, check chain, CI, or test harness was invoked. Test files were not used as evidence of current behavior.
- **No live model/LLM API** was invoked.
- **No fixed-seed dispatcher probe.** Skipped because operator authorization was not granted; runtime behavior is marked **not re-probed**. Static file/symbol evidence only.
- **No source modification.** No source, test, catalog, config or `lat.md/` file was changed; only the report markdown files in `prompt_results/entity-readiness/contractors/insurance-adjuster/` were written.
- **Scope guardrails.** Focus kept on the `insurance_adjuster` claim relationship; broader crop-insurance economics, subsidies, other specialists and farm operations were read only where a claim depends on them.

## Outcome

Overall verdict **Partially functional**; technical support **Partially functional**; economic viability **Not verifiable**. Findings: 0 Critical, 2 High, 1 Medium, 4 Low. The two High findings (INS-A1, INS-A2) correspond to the prompt's recorded remaining caveats and were independently re-derived from current source.

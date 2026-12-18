# Verification record — spray-ticket writer farmer

## What this audit did

Read the full prompt (`prompts/scenario-prompts/85-spray-ticket-writer-farmer.md`), all non-test Markdown directly under `lat.md/` (focus areas plus the implementation-map docs `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `lat.md/lat.md`, `provenance-integrity.md`), root `README.md` and `CHANGELOG.md`. Then worked source-first: traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool`, and followed each named spray symbol to its handler, engine mutation, scheduler/Night caller, observation, ledger/scoring and invariants.

**Audit frame for all evidence:** seed `1` (recorded, not executed), `standard` ruleset (`configId:'standard'` at `scenario.ts:769`), default owner-only opening via `buildStartingState`, horizon 365 days / 1,460 ticks / 4 phases per day.

## What was explicitly NOT done

- No `bun test`, `npm test`, check chain, CI, or any test harness.
- No live model provider / LLM API call.
- No fixed-seed public-dispatcher probe (the prompt requires explicit operator authorization; none was given). Runtime behavior was **not re-probed**.
- No source, test, catalog, config or `lat.md/` file was modified. Only these report Markdown files were written, in `prompt_results/agent-readiness-v6/spray-ticket-writer-farmer/`.
- No prior report existed in the target folder; the related `agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer` report was read only as a historical lead and did not establish current status.

## Caller searches performed (current `src/`)

| Symbol | Callers found | Result |
|---|---|---|
| `extractSprayTicketFields`, `sprayTicketEffectFields` | `registry-work-orders.ts:2080,2088,2298` | live at booking |
| `scoreSprayTicketInstruction` | `spray-ticket-terms.ts:177` (drift multiplier), `registry-work-orders.ts:2090` (strict-only booking gate) | live but booking gate is proxy-only — T-01 |
| `sprayTicketCompleteness` | `spray-ticket-terms.ts:149,173`, `#sprayTicketsForAudit:356` | live as a price/audit grade, not a gate |
| `sprayTicketDriftMultiplier` | `crop-operations.ts:1224` (live settlement) | live — the one real ticket-to-money path |
| `applySprayTicketDriftTerm` | definition only (`:186`) | **dead** — T-04 |
| `sprayTicketReworkHours` | definition only (`:220`) | **dead** — T-04 |
| `weatherForSprayStop` | `priceSprayStopBreach:304`, `scheduler/index.ts:632`, `observability.ts:2859` | live |
| `sprayStopBreach` | `priceSprayStopBreach:309`, `scheduler/index.ts:630`, `observability.ts:2857` | live |
| `priceSprayStopBreach` | `crop-operations.ts:1236` | live |
| `sprayTicketsForAudit`/`sprayTicketAuditLift` | `labour-management.ts:437`, lens harness via verification proxy | advisory/proxy — N-08 |
| `applySprayLabelChecks`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks` | `registry-work-orders.ts:2209,2233,2255` | live at booking |
| `sprayCoverageEfficacy` | `crop-operations.ts:1081` | live; `washoffFactor` never supplied — T-04 |
| `applySprayDriftComplaints` | `crop-operations.ts:1251`, `spray-ticket-terms.ts:322` | live |
| `driftSetbackDistanceM`, `driftDepositionFactor` | `crop-interventions.ts:279,294`; `crop-operations.ts:1038,1049` | live geometry |
| `sprayRainWashoffFactor` | definition only (`:304`) | **dead** — T-04 |
| `runScheduler`, `postWorkOrderCosts`, `operatorQualifiedForOperation` | `scheduler/index.ts#createSchedulerSystem`, activation `:461` | live |
| `workerSkillFactor` | `labor.ts:1251`, `livestock.ts:1747`, `crop-completion-harvest.ts:1379` | no spray caller — N-06 |
| `sprayEfficacyForField` | `agronomy.ts:1645` | live |
| `evaluateVerificationCheck` | verification tool path; `coverage_check`/`spray_card` in `VERIFY_CHECK_OPERATIONS` | live; checks setup, not ticket grade |
| `buildObservation` | observe tool entries | live |
| `postLedgerEntry`, `accountBalanceCents` | settlement handlers / scoring | live |
| `scoreFarmRun`, `environmentalQualityBreakdown` | scoring / season | live |
| `assertStateInvariants` → `assertSprayerHygieneState` | invariant hub `:155` | live |
| `recordSprayStopBreachViolations` | `compliance.ts:322` inside `sweepComplianceFilings` | live Night consequence — T-02 note, N-05 |
| `sprayDriftDecision` / `DRIFT_RISK_TOLERANCE` | `field-work.ts:392` (0.35 default); `community.ts:1043` (0.25 explicit) | two tolerances — N-03 |

## Checks for the §4 audit targets

- **Registry / dispatcher parity.** One registration each for `spray_field` (`field-work.ts:370`), `get_spray_stop_status` (`observability.ts:2815`), `scout_field` (`field-work.ts:699`), `get_field_status` (`observability.ts:498`), `get_observation` (`observe.ts:316`). `TOOL_BY_NAME` throws on duplicates at construction (`lat.md/tools.md#Tool registry`); no duplicate/shadow found. Ticket aliases are admitted via `COMMON_TOOL_ARG_KEYS` and normalized by `normalizeToolArgKeys` before the handler; generated read-tool schemas are narrowed by `readToolArgKeys` — this is the source of N-02.
- **Booking / activation.** Rate × acres in litres; inventory reservation and `QUEUED`/`order_input` recovery verified (`registry-work-orders.ts:2152-2180`); machine service/delivery/grounding and `operatorQualifiedForOperation` rechecked at activation (`registry-work-order-activation.ts:193-225,457-479`). No inventory-mint or fractional-lot defect found at booking.
- **Caller-controlled economics.** Ticket buffer/read-back are caller values consumed at settlement (T-03). Sale price keys are ignored/echoed by the market path (`lat.md/tool-catalog.md`); no caller price reaches NAV from a spray tool. Caller attestation keys are dropped by `CALLER_ATTESTATION_ARG_KEYS` for capacity, but the spray ticket attestation is not on that list.
- **Units / integers / ids.** `bufferM` finite ≥0, stop cutoffs finite ≥0, read-back day safe integer ≥1; work-order ids from `allocateWorkOrderId` high-water sequence; notice ids stable (`NOTICE-SPRAY-DRIFT-*`, `NOTICE-SPRAY-STOP-BREACH-*`); `assertUniqueIds` and `assertCoverageInvariants` on every validated tick.
- **Phase / horizon boundaries.** `spray_field` is M/A/E; observability reads are phase `'*'`. `dailyWeather` rejects day <1 or >365 (`weather.ts:424-425`); `get_spray_stop_status` fails to pre-validate this, producing N-01. Multi-day sleeps are clamped to the attempt horizon by the dispatcher (`lat.md/tools.md`), not re-probed here.
- **Persistence.** `assertStateInvariants:127-196` runs ledger, work-order, coverage, field-chemical, community and `assertSprayerHygieneState` checks; hygiene seam validation is a pure structural check (`invariants-extra.ts:1804+`), so it survives retries and year boundaries structurally. No runtime year-boundary replay was executed.
- **Success / rejection / rollback.** Every handler refusal returns the original `state` unchanged with a specific code (`VALIDATION_ERROR`, `CAPACITY_EXCEEDED`, `EXPIRED_STOCK`, `LABEL_VIOLATION`, `PRECONDITION_FAILED`, `QUEUED`, `INCOMPLETE_TICKET` under strict). Batched calls apply independently (`lat.md/tools.md#Dispatcher sessions`); no batch rollback path is used by the dispatcher.

## Source-derived impossibility / arithmetic checks (no runtime needed)

1. **Strict gate is unreachable from the ruleset.** `strictPolicyFromInput` defaults `advisory` (`registry-work-orders.ts:142`) and `ticketPolicy` appears nowhere else in `src/`; therefore no standard run can book an incomplete-ticket gate. This proves T-01's "never gates booking" without a probe.
2. **`completionDay > 365` must throw.** `get_spray_stop_status` accepts any integer ≥1 (`observability.ts:2851-2853`) and `dailyWeather` throws above 365 (`weather.ts:424-425`); the `RangeError` is classified as a harness fault. N-01 is an arithmetic certainty.
3. **Completeness vs blank drift factor.** `sprayTicketDriftMultiplier` returns 0.5 (complete+read-back), 0.75 (complete/specific) or 1.5 (vague); with no `instructionText` passed at completion, a blank/incomplete ticket necessarily lands on 1.5 while a complete ticket lands on 0.5/0.75. The drift-price difference is real; the efficacy difference is not (label buffer only).
4. **Two tolerances overlap.** Booking tolerance 0.35, advisory 0.25; the interval (0.25, 0.35] produces contradictory verdicts by construction. N-03.
5. **Flat stop cost.** 2 h × 1,500c = 3,000c fixed (`spray-ticket-terms.ts:48`; `crop-operations.ts:129`), independent of ticket cutoffs; `SPRAY_TICKET_REWORK_HOURS_CAP` does not cap it. T-04 doc claim.
6. **Double violation.** `priceSprayStopBreach` always records `spray_drift` on breach (`:318-321`), and the sweep records `spray_stop_breach` from the notice without checking the first kind (`compliance.ts:879-883`). N-05.

## Limits of source-only evidence

- A source-verified caller chain proves that a path exists and what it computes; it **cannot** prove a dispatcher call succeeds under a particular seed, that capacity/inventory/weather conditions are met in a real run, or that a season reaches terminal state without harness faults.
- Committed artifacts (`docs/reference/scripted-year-baseline.json`, CHANGELOG profit prose, `lat.md` claims) are dated evidence, not proof that today's source behaves identically. The persona lens in particular is a direct NAV proxy and is reported as such, not as profitability evidence.
- No claim of seed-1 or generic profitability is made. Technical support and economic viability are reported separately in the README and stage 7.

## Verdict rationale

- **Overall / technical: Partially functional.** The core loop (write ticket → book → activate → settle drift/stop → ledger/NAV) has live callers and persisted effects, so it is more than a dead seam. It is not fully functional because the hallmark capability — ticket quality as a booking/execution advantage — is absent in the standard ruleset (T-01), stop discipline is proxy-gated (T-02), and several advertised mechanics are dead or misleading (T-03, T-04, N-02..N-06, N-08).
- **Economic viability: Not verifiable.** Static evidence establishes the price modifiers but not a profitable persona path; the only committed persona delta is a proxy patch. This is reported separately rather than inferred from seed 1 or the reference year.

## Evidence label key

**source-verified** — read in this checkout during this audit. **committed-artifact** — statement in `lat.md`, README, CHANGELOG or a committed reference artifact. **runtime-probed** — none in this audit. **historical** — prior-audit/CHANGELOG lead, never used alone to establish current status.

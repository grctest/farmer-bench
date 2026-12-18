# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

**Verdict:** **Partially functional** — two findings: PROC-M2 (Medium, band-cause rejection names a tool that cannot disclose the band) and PROC-L2 (Low, processor standing band absent from observation `buyerTerms`). Evidence class: source-verified.

## Observation / status evidence matrix (section-3 stage 6)

| Disclosure | Exact source symbol | Evidence class |
|---|---|---|
| Full reputation graph with bands | `community.ts#communityToolEntries` → `get_reputation` (419–485): `reputationReport(state)` gives `{id,score,band,defaults,violations,lastReason,lastUpdate*}`; `reputation.ts#reputationReport` (460–490) | source-verified |
| Processor score + price/terms in observation | `observe-views.ts#buildSalesObservationSlices` `buyerTerms` (2015–2034): `processorStandingKey`, `processorPriceMultiplier`, `processorTermsMultiplier`, `processorReputationScore`, `processorDeliveryStanding`, `enablingTool:'get_market_standing'` | source-verified |
| Processor band in observation | **Absent.** `buyerTerms.standingBand = reputationBand(elevatorScore)` (2021) is the *elevator* band. The declared type `observe.ts#ObservationSales.buyerTerms` (2526–2531) lists only `standingBand`, `blacklisted`, `priceMultiplier`, `enablingTool`; no processor band and no declared processor fields → PROC-L2 | source-verified (negative) |
| Next enabling tool in observation | `buyerTerms.enablingTool = 'get_market_standing'` (2032); `get_processor_queue` publishes capacity/slots (`registry-livestock-depth.ts#manageProcessorQueue` 126–137) | source-verified |
| Regulator standing view | `reputation.ts#regulatorStandingView` (492–515) → `observe-views.ts:6055` (resolved item) | source-verified |
| Pending-spoilage alert | `observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (2226) → `valueAddedAlerts` filter (2241–2249) (resolved item) | source-verified |

`distance_km`/`bearing` disclosure is a neighbour requirement (`community.ts#driftComplaintRisk` 981–1018, `nearestSensitiveNeighbour` 1148–1163); it does not apply to the processor stakeholder, so its absence from processor observation is not a defect.

## Failure modes and recovery (section-3 stage 7)

| Failure mode | Rejection / behavior | Specific & non-destructive? | Recovery path | Evidence class |
|---|---|---|---|---|
| Missing counterparty key | `reputation.ts#getCounterpartyReputation` (135–147) returns `defaultCounterpartyReputation()` (score 50) when unseen; `adjustReputation` creates the record | Yes — neutral fallback, no state change | Any writer creates the key | source-verified |
| Out-of-range / non-finite score | `#adjustReputation` clamps via `#clampScore` (529–535); `state/invariants-community.ts#assertReputation` (200–232) enforces integer 0..100, safe ints and valid day | Yes — clamped, no crash | N/A (defensive) | source-verified |
| Low-standing blocked sale | `buyer-standing.ts#buyerStandingBlock` (222–235) → `BUYER_SUSPENDED`, state unchanged; `send_to_processing` returns it at 1430–1436 | Yes — specific code, enabling tool, no mutation | List cause: `appeal_contract_default`. Band cause: `get_market_standing` — **misleading**, see PROC-M2 | source-verified |
| Caller-forged band | No tool accepts a score/band; `getBuyerStanding` derives from state (`buyer-standing.ts:153–214`) | Yes — fail closed | N/A | source-verified |
| Unknown / duplicate herd or bad head count | `UNKNOWN_HERD`, `VALIDATION_ERROR` with `{headCount}` (`markets.ts:1443–1478`) | Yes | Correct the id/quantity and retry | source-verified |
| Processor capacity booked | `processorDeliveryAcceptance` reason `'processor capacity booked'` (`livestock-processing.ts:997–999`); `get_processor_queue` shows remaining slots | Yes | Pick a later `pickupDay` / slot | source-verified |
| Missed lease notice | Out of processor scope; lease path uses `landlordReputationKey` + `adjustReputation` (`lease-engine.ts:1626,1945`, `finance/obligations-night.ts:442`) and `missedNoticeRecurrenceDay` | Yes — documented in `lat.md/land-water.md#Leases` | Retry via lease notice tools | source-verified (scope note) |

### PROC-M2 — band-cause rejection points at a tool that cannot show the band (Medium)

- `buyer-standing.ts#buyerStandingBlock` (lines 193–234): `blacklistCause: 'band'` when `reputationBand(score) === 'blacklisted'` (score <15) and the buyer is not on the persisted list; it sets `enablingTool: 'get_market_standing'`.
- `get_market_standing` (`market-channels.ts:442–460`) returns only `defaults`, `blacklistedBuyers`, `counterpartyStanding` (delivery standing) and `directSales`. It never returns a reputation score or `reputationBand`.
- The tool that does disclose the band is `get_reputation` (`community.ts:423–485`, includes `band`).
- A processor driven below 15 (negative writers: `programs.ts` clawback up to −25; `recordWelfareReputation` down to −5 per delivery) is refused by `send_to_processing` and sent to a readout that cannot explain why. A positive recovery writer exists — `rehome_livestock` adds +2 (`animal-care.ts:1841–1847`) — but the rejection never names it.

Fix and regressions in `findings-and-fixes.md`.

### PROC-L2 — processor band under-declared in observation (Low)

`observe-views.ts:2020–2033` publishes the processor score and multipliers but no `processorStandingBand`; `standingBand` is the elevator's. The `ObservationSales.buyerTerms` type (`observe.ts:2526–2531`) under-declares all processor fields. An agent reading only the daily observation sees the score change but not the band or its threshold, and must call `get_reputation` to classify it.

## Complete trace

- **Public tool/action:** `get_reputation`, `get_market_standing`, `get_processor_queue`, `send_to_processing`; observation `sales.buyerTerms`.
- **Exact schema / registration / availability:** read tools are phase `*` and provider-visible (`01-exposed.md`).
- **Handler:** `community.ts#get_reputation` invoke; `market-channels.ts#get_market_standing` invoke; `markets.ts#get_processor_queue` → `manageProcessorQueue`.
- **Engine mutation:** none for read tools; `send_to_processing` mutations in `03-executed.md`.
- **Scheduler/Night caller:** n/a for reads.
- **Persisted state / invariants:** reputation record read from `state.reputation.counterparties`; validated by `assertReputation`.
- **Observation / alert:** as tabulated; PROC-L2 gap.
- **Ledger/NAV:** n/a for reads.
- **Evidence class:** source-verified; runtime rejection round-trips not re-probed.

## Assessment

Partially functional. State is observable and rejections are specific and non-destructive, but the band-cause block points at the wrong status tool (PROC-M2) and the observation slice omits the processor band (PROC-L2). Both have exact, localized fixes.

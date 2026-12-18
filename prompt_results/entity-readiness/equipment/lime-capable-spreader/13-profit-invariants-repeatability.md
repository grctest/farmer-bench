# Stage 13 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence: source-verified for structure; runtime-probed none.

Source wiring supports a repeatable 365-day path through acquisition (buy or lease), the 60,000¢ kit, lime tonnage, diesel, attach/travel, service, parts, lay-up and resale, and the dispatcher asserts invariants after every state-changing call. However, a fixed-seed 365-day run was **not** executed (tests and dispatcher probes are forbidden here), so this audit cannot claim that a seeded path reaches terminal state without harness faults, nor that the spreader is profitable. Economic viability is reported separately from technical support, and no single seed or the scripted reference is treated as proof.

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass (static) | All stage tool entries | source-verified | Full public surface registered and provider-visible. |
| Reachable | Pass (static) | `availableToolsForState`, gates per stage | source-verified | Every needed tool has a phase/state path; LM-BIND-LIME friction noted. |
| Executed | Not verifiable | `runner/dispatcher.ts`, `engine/tick.ts#runTick`, `machinery-system.ts`, `scheduler/index.ts` | source-verified | Callers exist; no executed run to confirm end-to-end success. |
| Effective | Pass (static) | wear/pH/resale/NAV helpers | source-verified | Arithmetic and state writes present; runtime outcome not probed. |
| Observable/recoverable | Pass (static) | `buildObservation`, alerts, enabling tools | source-verified | Disclosures present; no runtime assertion of alert delivery. |
| Settled/durable | Pass (static) | `postLedgerEntry`, `assertStateInvariants`, `scoreFarmRun` | source-verified | Invariants post-invoke; year rollover persistence is source-level only. |
| Repeatable/economical | Not verifiable | persona seed 3, standard ruleset, 365-day horizon | source-verified | Second-season condition/hours/service/staleness/pH memory persistence is implied by persisted fields, not demonstrated. |

## Complete trace (reconciliation blueprint, not an executed result)

- **Public tool/action + exact schema.** Sequence: `get_machinery_status` + `get_observation` (read) → `buy_machine`/`lease_machine` with `options: ['lime_spreader_kit']` (60,000¢) → `configure_machine` attach to 75 hp tractor (0.5 h, 8 kph) → `apply_lime` with the engine recommendation and `spreaderId`/`attachmentId` → `refuel`/`place_input_order` for diesel (120¢/L + 15¢/L, 2%/5% bulk, 5 L reserve) → `schedule_maintenance`/`repair_machine` → `lay_up_machine`/`draw_machine_from_layup` → `sell_machine`/`list_machine_auction`/`settle_machine_auction`/`relist_machine_auction`.
- **Registration and availability.** Verified in Stages 1–12; all entries in `TOOL_REGISTRY`, deduped by `TOOL_BY_NAME`, filtered by `providerVisibleTools()`/`availableToolsForState`.
- **Handler → engine mutation → scheduler/Night.** Each step traced in the stage documents: acquisition ledger postings; `applyLimeWorkOrder` soil/inventory postings; `createMachinerySystem` wear/fuel/service/cold passes; `scheduler/index.ts` completion and settlement; `scoreFarmRun` machinery NAV sum.
- **Persisted state and invariants.** Condition, engine hours, odometer, `lastServiceEngineHours`, `calibrationDays`, `configure.installedOptions`, `field.soil.ph`, `field.lime.status`, inventory lots, ledger journal, work orders, notices. `assertStateInvariants` runs on every state-changing invoke (`dispatcher.ts:1620`) and on tick boundaries per `engine/tick.ts#runTick`.
- **Observation/alert.** `buildObservation` exposures and enabling tools per stage; notice/ deadline walls.
- **Ledger/NAV settlement.** Each cash movement is a balanced posting; NAV counts machines at `resaleValueCents`; gain/loss recognized on sale; no asset/proceeds double count.
- **Exact source symbols.** `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` (idempotency/normalization/validation/invariants); `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/scoring.ts#scoreFarmRun`/`#rawNavSums`; `src/farmbench/engine/ledger.ts#postLedgerEntry`/`#assertLedgerBalanced`.
- **Evidence class.** source-verified for wiring; **runtime-probed: none**.

## Reconciliation arithmetic that can be source-verified (not a profit claim)

- New unit: 2,400,000¢ cash, one posting; NAV basis 2,400,000¢ at mint (less wear thereafter).
- Lease: 54,000¢ month 1 + 11 × 54,000¢ scheduled; no equity; no resale.
- Kit: 60,000¢ folded into purchase price or spread across 12 lease payments (`ceil(60000/12)=5,000¢/month`).
- Used unit: 1,260,000¢ cash; NAV mint ≈522,000¢ (LM-USED-NAV).
- Lime: `tons = tonsPerAcre × acres` debited from inventory at book value; pH moves toward 6.8 by `min(1, appliedRate/2)` (surface ×0.3).
- Service: `max(dealerRepairQuoteCents(gain), NAV uplift)` debited once per crossed 100 h / 500 km interval.
- Lay-up: 8,500¢ once; cold exposure ≤8%/night, ≤6 nights/year.
- Auction: gross ×0.97 − 15,000¢; failed reserve 7,500¢ once; relist 0 extra.

## Findings / resolved

- No new finding in this stage. LM-USED-NAV (economic), LIME-01/02 and LM-BIND-LIME constrain any profitability conclusion; see `findings-and-fixes.md`.
- Verdict is **Not verifiable** by design: no tests, no dispatcher probe, no model provider.

Back to the [pack index](README.md).

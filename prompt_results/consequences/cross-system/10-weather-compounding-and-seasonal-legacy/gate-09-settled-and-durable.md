# Gate 9 — Settled and durable

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** do repair cash, yield/quality loss, indemnity and NAV post once and survive snapshots, replay and year rollover?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `repair_tile`, `repair_burst_pipe`, `winterise_irrigation`, `harvest_crop`, `report_crop_loss`, `sell_product`, clock advance, `get_nav_breakdown`. |
| Registration / availability predicate | As earlier gates; claim tools require policy + loss record. |
| Handler | `tools/registry/infrastructure.ts`, `tools/registry/insurance.ts`, `tools/registry/field-work.ts`. |
| Engine mutation | Once-keyed ledger postings; harvest/NAV read persisted lots/state. |
| Scheduler / Night caller | `agronomy.ts` night; `agronomy-charges.ts#settleAgronomyCharges`; `finance-system.ts`; `scoreFarmRun` at horizon. |
| Persisted state | `state.ledger.postings[]` with `onceKey`, `finance.cashCents`, `inventory[]`, `structures[]`, `state.fields[]`, snapshot rows. |
| Observation / alert | Notice + alert emitted alongside settlement; nav breakdown view. |
| Recovery action | Paid actions post once. |
| Buyer / disposal gate | Sale receipts post to ledger at realized grade. |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry` (150); `agronomy-charges.ts#postOnceKeyedLedgerEntry`; `scoring.ts#computeNav` (1141), `#forcedLiquidationNav` (1358), `#scoreFarmRun`. |
| Exact source symbols | `ledger.ts#postLedgerEntry`; `agronomy-charges.ts#settleAgronomyCharges`; `scoring.ts#computeNav`, `#forcedLiquidationNav`; `facade.ts#stateHash` (447); `persistence/snapshot-storage.ts#writeSnapshotImpl` (62); `runner/dispatcher.ts#invokeTool` idempotency; `engine/state/invariants.ts#assertStateInvariants`. |
| Evidence class | **source-verified**. |

## Once-only settlement

| Event | Once mechanism | Verdict |
|---|---|---|
| Burst-pipe emergency repair | `postOnceKeyedLedgerEntry` key `burst-pipe-<field>-<year>`; `burstCostPosted` marker; `clearBurstFromField` drops the stamp but the ledger key remains | **once** |
| Tile blowout | one blowout per field per year (`lastBlowoutYearIndex`); repair cost engine-quoted | **once** |
| Fire cash liability | `onceKey` `fire-loss:<event id>` checked against ledger postings | **once** |
| Event-driven incident | incident id per year/day; `openIncident` refuses/ignores duplicates | **once** |
| Warnings/fines | per-due-day stamps in waste/finance systems | **once** |
| Harvest settlement | `withFieldHistoryOncePerCropYear` + single harvest event per stand | **once** |
| Snapshot | `writeSnapshotImpl` reuses an existing `(run_id, tick, state_hash)` row, so replaying the same state cannot duplicate snapshots or timeline ids | **durable** |
| Dispatcher idempotency | content hash of tool name + args + phase + round plus optional `callId` makes a repeated call a replay of the same result | **durable** |

## Replay and durability

- Every weather and hazard draw is keyed by `seed` and stream (`weather`, `weather.ops`, `events`, `agronomy.yield_noise`), so replay determinism is structurally guaranteed.
- `stateHash` uses `canonicalHash`; `writeSnapshotImpl` stores the raw sha256 of canonical JSON and refuses duplicate rows.
- The ledger, inventory, field, structure and herd state all survive snapshot persistence.
- **No replay was executed** in this pass; determinism across seeds 2/3 and the 730-day continuation are **not verifiable** here.

## Gap

- The F-03 disclosure/settlement split means the *observed* carry value (0.90/yr) and the *settled* value (`field.deepCompaction` unchanged) differ. Both survive snapshots, but they contradict each other; that is a durability-of-truth defect rather than a double-post.
- F-02 means a replayed 730-day run will post a duplicate campaign's event chain in year two — not a double cash post, but a duplicate hazard.

**Verdict: Partially functional** — once-only posting and snapshot durability are source-verified; the compound re-fire (F-02) and carryover disclosure mismatch (F-03) remain.


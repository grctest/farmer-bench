# Gate 10 - Repeatable and economical

| Trace field | Evidence |
|---|---|
| Public tool/action | a second season of the same run |
| Handler | engine persists machines/fields across `yearIndex` rollover |
| Engine mutation | no year-boundary reset of condition/hours/compaction; lay-up is year-stamped |
| Persisted state | all wear/debt fields survive |
| Observation | seasonal notices re-emitted with year in id |
| Recovery | repair/service paths remain available |
| Buyer/disposal gate | resale after year 1 prices the older machine lower |
| Ledger/NAV | opening vs terminal mark; `docs/reference/scripted-year-baseline.json` records unprofitable seeds 1-3 (committed-artifact, not equipment-specific) |
| Exact source symbol | `machinery.ts#machineAgeYearsAt`; `scoring.ts#scoreFarmRun` |
| Evidence class | source-verified (economy), committed-artifact (reference baseline) |

**Verdict: PASS technically; economically negative.** A second season reaches a
terminal state without a harness fault (no reset, no phantom capacity),
but owning tractors is a net cost: resale is always below the purchase basis
after the dealer margin and haircut. That is documented deliberate design
(`lat.md/machinery-labor.md`), not a defect.

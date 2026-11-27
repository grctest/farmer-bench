# Stage 11 — Failure modes

**Verdict: Partially functional.** Rejection guards fail safely, but the named economic failures (unpaid call, delivery default, standing collapse, wrong entity, premium on bad grain) are either absent or attributed to the wrong party.

## Evidence matrix

| Named failure | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| Unpaid capital call | source-verified | `settleDueCoopCapitalCalls` defers up to 3 times (`coop-system.ts:75-104`); no equity/standing debit after cap, item simply stops matching after shifted day > 365 | Guard fails soft (OB-CR-04) |
| Missed delivery default | source-verified | `applyDeliveryWindowMisses` posts 8c/bu penalty and lowers standing (`market-system.ts:645-757`) but buyer is canonical `elevator` (`logistics.ts:114`) | Guard misfires (OB-CR-03) |
| Standing collapse | source-verified (partial) | `clampStanding` bounds 0..100 (`community.ts:444-450`, `direct-channels.ts`); `reputationBand` blacklists at <15 (`reputation.ts:51-58`); co-op delivery does not consult either | Guard exists, not applied to co-op (OB-CR-05) |
| Wrong-entity confusion with `npc-prairie` | source-verified | `npc-prairie` only in `competitors.json`; no tool/alias maps it to `neighbour-coop`; catalog ids unique (`catalog/community.ts:27`) | Pass |
| Premium on non-conforming grain | source-verified | `deliver_to_coop` pays patronage on bushels regardless of grade/moisture/residue (`community.ts:227-268`) | Fail (OB-CR-02) |
| No cash mint / no duplicated equity / no silent standing reset on guard paths | source-verified (false for equity) | Rejections return before mutation; but double patronage credits equity twice (OB-CR-01); `writeDownCoopFailure` zeroes equity with a balanced loss entry but leaves shares intact (`coop-system.ts:220-226`) | Partial |
| Recovery actionable through a public tool | source-verified (partial) | `respond_to_complaint`, `coop_capital_call`, `schedule_coop_capital_call`, `join_coop`, `record_coop_failure`; no tool to pay a deferred/defaulted co-op call or clear a co-op default | Partial |

## Full end-to-end trace

1. **Public tool/action + exact schema.** `deliver_to_coop`, `schedule_coop_capital_call`, `coop_capital_call`, `record_coop_failure`, `leave_coop`, `respond_to_complaint` (`complaintId`, `kind`, `neighbourId`), `file_complaint`, `appeal_contract_default` (`market-channels.ts:83`).
2. **Registration/availability predicate.** All registered once; `TOOL_REGISTRY` duplicate check (`registry.ts:434`); phase `M/A/E`.
3. **Handler.** Rejection paths are early returns with specific codes (`UNKNOWN_LOT`, `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, `PRECONDITION_FAILED`, `INVALID_SALE` at `community.ts:171-215`); no mutation occurs before them.
4. **Engine mutation.** On success: ledger, cash, equity, standing. On failure: none for those specific rejections; the double patronage and misattributed default are success-path defects.
5. **Scheduler/Night caller.** `settleDueCoopCapitalCalls`/`writeDownCoopFailure` (`lending-night.ts:103-104`), `applyDeliveryWindowMisses` (tick system), `patronageNight` (day 365).
6. **Persisted state + invariants.** `programsState.funds` deferral counters, `scheduled[]`, notices, `coop.equityCents`, `coop_equity` ledger. `assertStateInvariants` checks ledger balance and generic ids; no co-op-specific guard.
7. **Observation/alert.** `COOP_CAPITAL_CALL_DEFERRED`, `COOP_FAILURE`, `DELIVERY_WINDOW_MISSED`, `COMPLAINT_RESPONDED` notices; enabling tool names in alerts (`community.ts:973-1005`).
8. **Ledger/NAV settlement.** Balanced postings per entry; double credit is a semantic, not balance, error. Failure write-down clears `coop_equity` asset (`coop-system.ts:181-204`).
9. **Exact source symbols.** `engine/coop-system.ts#settleDueCoopCapitalCalls`, `#writeDownCoopFailure`, `engine/market-system.ts#applyDeliveryWindowMisses`, `engine/community.ts#adjustNeighbourStanding`, `#respond_to_complaint` (tool), `engine/reputation.ts#reputationBand`, `tools/registry/logistics.ts#canonicalDeliveryDest`.
10. **Evidence class.** Source-verified; runtime not re-probed.

## Stage conclusion

Malformed inputs fail safely, but the advertised economic failures do not: an unpaid call only defers, a co-op delivery default debits the elevator's standing, a standing collapse cannot exclude the member from `deliver_to_coop`, and non-conforming grain still earns the premium-equivalent patronage.

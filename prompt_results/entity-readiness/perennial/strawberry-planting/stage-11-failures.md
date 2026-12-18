# Stage 11 — Failure modes and recovery

**Result: fully functional.** Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Enumerated rejection paths

| Case | Exact code | Source | Non-destructive / recovery |
|---|---|---|---|
| Non-empty field (annual stand / pond / enterpriseUse / energyUse) | `FIELD_OCCUPIED` | `establishBlock` 424–434 | No state returned; clear the occupying seam first. |
| Existing block / same-year harvest or removal | `PRECONDITION_FAILED` | `establishBlock` 412–423 | Field-level markers persist; next year re-establish allowed. |
| Insufficient cash (establish/prune/thin) | `INSUFFICIENT_FUNDS` | `establishBlock` 435–438; `pruneBlock` 540–542; `thinFruit` 592–594 | No ledger posting; earn cash or wait. |
| Out-of-window prune | `PRECONDITION_FAILED` + `careWindowData {startDay:340,endDay:60,windowOpen:false,nextOpenDay:340}` | `pruneBlock` 524–526; tools registry 278–292 | Specific window disclosure; `end_day` to reach day 340. |
| Out-of-window thin | `PRECONDITION_FAILED` + care window `{90,150}` | `thinFruit` 582–584; tools registry 333–354 | `nextOpenDay` disclosed; retry in window. |
| Repeated work in one year/season | `PRECONDITION_FAILED` (`lastThinYearIndex`, `lastPruneSeasonStartYear`) | `thinFruit` 585–587; `pruneBlock` 533–535 | Next season/year reopens; no double charge. |
| `thinFruit` non-finite / <0 / >100 | `VALIDATION_ERROR` | `thinFruit` 579–581 | Caller corrects `cropLoadPct`. |
| Harvest while juvenile / establishment day | `NOT_BEARING` | `harvestBlock` 980–987 | `perennialBlockView.nextTool`/`nextHarvestYearIndex` guide the wait. |
| Harvest twice in a year / duplicate lot | `ALREADY_HARVESTED` / `PRECONDITION_FAILED` + `reason: 'DUPLICATE_LOT'` | `harvestBlock` 975–999, 1001–1003; tools registry 408–417 | Next year harvest; no second lot minted. |
| Low grade (`sample`) | Sale `QUALITY_REFUSED`; paid disposal is the only exit | `sellPerennialFruitLot` 1176–1181; `disposePerennialFruitLot` 1257–1318 | Positive: grade disclosure + `FRUIT_DISPOSAL_COST_CENTS` disposal; no cash mint at donation/processing/forced sale. |
| Caller relabels sale basis as cooled | `INSTANT_SALE_ONLY` | `isFruitInstantSaleBasis` 323–328; sale 1171–1175 | Engine-owned basis at harvest; no caller input restores it. |
| Flower bunch lot at fruit outlet | `FLOWER_BUNCH_ONLY` | `bushelOnlyLotBlock` 1161–1163 | Unit gate shared with grain paths. |
| Lien-blocked sale / removal | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` | sale 1182–1185; `removeBlock` 1351–1368; `lender.ts#lienSaleDecision` 856–870 | Enabling tool named; retry after release. |
| Stale structure after removal | `UNKNOWN_STRUCTURE` (structure id in data) | `removeBlock` 1338–1350 | No zero-value ledger posting (comment 1342–1344); no second salvage. |
| Owner hours over cap | `OWNER_HOURS_EXCEEDED` with `end_day` | tools registry `perennialCapacityGate` 42–64 | Next day resets `workedHoursToday`. |
| Empty/no lot id on sale | `NO_SUCH_LOT` (PS-04: not a validation error) | sale 1164–1170 | Correct `lotId`/`lot_id` and retry. |

## Trace notes

- Every engine handler returns either a replacement `FarmState` or a `code` with no state; the dispatcher commits only successful envelopes (`runner/dispatcher.ts#invokeToolCore` 1084+), so **no failed action posts cash or mints a lot**.
- All handler codes are registered tool codes (`tools/tool-codes.ts#TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES`) and classified non-harness, so a guard path is not scored as a harness fault.
- Dispatcher idempotency (`invokeToolCore` 918–1070) keys on tool name + canonical args + phase + round + optional `callId`, so a retry with identical content replays the original result and cannot re-post a ledger entry.
- `assertStateInvariants` (`invariants-extra.ts:530–547`) and `assertLedgerBalanced` run after each validated tick and on persisted reads, so a corrupt block/ledger fails at the phase boundary.

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | All rejection codes are provider-visible and registered. |
| Reachable | ✓ | Each guard is reachable through a registered tool with state-derived predicates. |
| Executed | ✓ | Handler branches run before any mutation; dispatcher commits only success. |
| Effective | ✓ | No failed action changes cash, inventory, block state or NAV. |
| Observable / recoverable | ✓ | Specific codes, windows, enabling tools and next-window disclosures. |
| Settled / durable | ✓ | Invariants and ledger balance guard every tick. |
| Repeatable / economical | ✓ | Retry paths work; guard paths fail safely. |

No Finding in this stage. PS-03 (lien gate on refused-lot disposal) and PS-04 (missing required lot id) are cross-cutting and tracked in stages 8/10 and [findings-and-fixes.md](findings-and-fixes.md).

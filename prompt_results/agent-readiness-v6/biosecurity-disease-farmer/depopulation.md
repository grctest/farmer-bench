# Stage 6 — Depopulation

Question: does `manage_livestock action=depopulate` require a real reportable
order, remove head and value once, post the calibrated indemnity, reject a
caller rate, and leave the farm's control zone intact?

## Stage verdict

**Partially functional (source-verified)** — the depopulation path is exposed
and settles, but the order it relies on can be fabricated for a non-HPAI
reportable pathogen (BD-2). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `manage_livestock` `depopulate` / `depopulation` / `depopulation_order` | `registry-livestock-followups.ts:1609-1611`; `registry-livestock.ts:3670` |
| Reachable | yes — requires a live herd and an active reportable standstill | `depopulationPlan` `livestock-reportable.ts:403` |
| Executed | yes — `depopulateFollowup` validates head/reason, calls `depopulationPlan`, then `removeHeadAndValue` | `followups.ts:556,588,602` |
| Effective | yes — head and book value are removed; the farm-level control zone persists | `followups.ts:602`; `livestock-reportable.ts:164` |
| Observable & recoverable | yes — `DEPOPULATION_ORDER` notice; result returns head removed, remaining head, value removed, indemnity rate and amount; forfeiture reason when an evasion marker exists | `followups.ts:643,666-686` |
| Settled & durable | yes — indemnity posts `cash` debit / `gov_payments` credit; write-off posts `losses` debit / `livestock` credit through `postLedgerEntry`; `finance.cashCents` re-derived from the ledger | `followups.ts:606-627` |
| Repeatable | yes — partial depopulation can be repeated while the standstill is active; the indemnity is 50% of the remaining removed value each time | `depopulationPlan` |

## Traces

### `manage_livestock action=depopulate` (`M/A/E`)

| Field | Value |
|---|---|
| Schema | `head` / `headCount` or `all: true`; required non-empty `reason`; `indemnityRate` accepted and echoed in `ignoredArgs` (`followups.ts:685`) |
| Validation | missing/zero/negative head is refused before the plan (the plan never defaults a missing count to every head); `all: true` is the only whole-herd spelling (`followups.ts:566-587`) |
| Authorization | `depopulationPlan` requires `standstillStatus.active && reportable`; HPAI poultry also requires `CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate` (`livestock-reportable.ts:403-445`) |
| Removed value | `removeHeadAndValue(herd, headCount)` — proportional to `herd.valueCents`; `valueRemovedCents = round(start * head / head)` capped at start (`livestock-value.ts:140-230`) |
| Indemnity | `Math.round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE)` = 50% (`livestock-reportable.ts:55,444`); zero when `movementEvasionFromHerd(herd) !== null` (`followups.ts:572-574`) |
| Ledger | debit `cash` / credit `gov_payments` (`followups.ts:607-620`); write-off debit `losses` / credit `livestock` (`livestockWriteOffEntries`, `livestock-value.ts:448`); `finance.cashCents` set from `accountBalanceCents(ledger,'cash')` |
| Persisted state | if remaining head ≤ 0 the herd is removed from `state.livestock`, else the reduced herd is stored; `individuals` are retired with `status: 'culled'` |
| Notice | `DEPOPULATION_ORDER` (`followups.ts:640`) |
| Disposal obligation | none left behind: no `death` movement is appended and no disposal care task is booked (the removed head is culled, not a carcass) |
| Control zone | `recordDiseaseControlZone` already persisted the zone at report time and it is aged nightly, so left-over zones still block other premises after full depopulation (`livestock-reportable.ts:164,210`) |
| Evidence class | source-verified |

## Notes

- `depopulationPlan` is pure: it calls `removeHeadAndValue` once to price the
  order and the handler calls it again with `{status: 'culled'}` to build the
  persisted herd. The two calls see the same herd and head count, so the
  removed value is identical.
- The handler accepts a caller `reason` with only a trim-length check; it does
  not require a specific vocabulary (a due-care reason is not bound to the
  pathogen).
- A caller cannot set the indemnity rate: the only accepted key is echoed as
  ignored and the engine always uses `DEPOPULATION_INDEMNITY_RATE`.
- The depopulation order is only as trustworthy as the standstill it reads —
  see BD-2 for the non-HPAI fabrication path.


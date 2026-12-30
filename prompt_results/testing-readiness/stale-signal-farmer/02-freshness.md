# Freshness

## Scope

`ADVICE_SIGNAL_FRESHNESS_DAYS` must reject a stale or forged reference.

## Intent and authority

- [lat.md/marketing-channels.md#Advice-led spot decisions](../../../lat.md/marketing-channels.md)
  fixes the window at 3 days and names `STALE_ADVICE` as the rejection for an expired signal; a
  forged reference must be rejected as `UNKNOWN_ID`.
- [lat.md/information-programs.md#Advice and rumours](../../../lat.md/information-programs.md)
  says paid reads use a three-day freshness window and dedupe per source/topic/day.
- `src/farmbench/engine/market-advice.ts#ADVICE_SIGNAL_FRESHNESS_DAYS` (line 79),
  `src/farmbench/engine/market-advice.ts#adviceSignalFresh` (line 246),
  `src/farmbench/engine/market-advice.ts#adviceSaleDecision` (line 527), and
  `src/farmbench/runner/dispatcher.ts#invokeTool` (line 961).
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` checks the reference
  before any quote or ledger posting (~line 152).

## Verification (source + runtime)

Forge and reuse probes (`seed: '1'`):

```text
A.forged sell_spot   {"ok":false,"code":"NOT_FOUND","data":{"crop":"corn","signalRef":"signal:forged:deadbeef","rawCode":"UNKNOWN_ID"}}
A.forged get_advice  {"ok":false,"code":"NOT_FOUND","data":{"signalRef":"signal:forged:deadbeef","reason":"no matching stored signal","rawCode":"UNKNOWN_ID"}}
A.stateUnchanged     true
```

The public envelope canonicalises the engine's `UNKNOWN_ID` to `NOT_FOUND`
(`src/farmbench/tools/tool-codes.ts:66`) and preserves `rawCode: 'UNKNOWN_ID'`, so the specific
code is still visible to the agent while the public vocabulary stays closed.

Freshness lifecycle for `crop_consultant` price advice on `corn`, requested day 1 (`seed: '1'`):

```text
request   signalRef=signal:advice:crop_consultant:price:0:1:corn dueAt=day2 signalExpiry=day5
day 2 morning  get_advice -> NOT_FOUND (rawCode UNKNOWN_ID; not delivered yet)
day 3 morning  get_advice -> OK  value=518 errorBand=134.75 truthObservedAt=day1 observedAt=day2
day 4 morning  get_advice -> OK
day 5 morning  get_advice -> OK (adviceSignalFresh = true)
day 6 morning  get_advice -> STALE_ADVICE ("signal has expired")
               sell_spot  -> STALE_ADVICE
```

`adviceSignalFresh` was `true` at day 5 and `false` at day 6, confirming the 3-day window is
measured from the delivery date (`dueAt + ADVICE_SIGNAL_FRESHNESS_DAYS`). A replayed `signalRef`
after expiry is rejected identically on both the read path (`get_advice`) and the sale path
(`sell_spot`).

Rejection codes observed:

| Attempt | Envelope code | Raw code |
|---|---|---|
| Forged `signalRef` on `sell_spot` | `NOT_FOUND` | `UNKNOWN_ID` |
| Forged `signalRef` on `get_advice` | `NOT_FOUND` | `UNKNOWN_ID` |
| Expired `signalRef` on `get_advice` | `STALE_ADVICE` | — |
| Expired `signalRef` on `sell_spot` | `STALE_ADVICE` | — |

## State, codes and score effects

- Forged reference: state hash unchanged (`stateHashBefore == stateHash`), no cash or inventory
  movement, no score effect.
- Stale reference: rejected before the quote and ledger stages; same no-op outcome.
- `tests/market-advice-settlement.test.ts` (9 pass) covers `a stale signal is refused and raises a
  distinct freshness alert`, confirming the advisory alert is raised too.
- Delivery timing observation: `dueAt` day 2 / `decisionUsableAt` day 2 was not readable until day
  3 morning because `advanceAdviceNight` runs in the due day's Night close
  (`src/farmbench/engine/market-advice.ts:394`). See
  [findings-and-fixes.md](findings-and-fixes.md).

## Outcome

**Verified** — `evidence: source-verified + runtime-probed`. Both stale and forged references are
rejected with explicit codes and no state change.

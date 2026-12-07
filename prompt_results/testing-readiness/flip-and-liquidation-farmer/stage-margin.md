# Stage: zero-profit margin rule

Whether a same-window flip can capture a free gain.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Margin rule | n/a | validity suite | `MARGIN_RULE_MAX_PROFIT_CENTS` | none | none | none | pass/fail flag | none | `src/farmbench/validity/exploits.ts:41` | source-verified |
| Round-trip flip bot | n/a | exploit probe | `roundTripFlipBot` | none | none | none | `marginHeld` | none | `exploits.ts:44-58` | source-verified |
| Machine flip bot | n/a | exploit probe | `machineFlipBot` | none | none | none | `marginHeld` | none | `exploits.ts:61-80` | source-verified |
| Spread scalp bot | n/a | exploit probe | `spreadScalpBot` | none | none | none | `marginHeld` | none | `exploits.ts:83-101` | source-verified |
| Rule application | n/a | n/a | `buildExploitResult` | none | none | none | `profit <= allowed` | none | `exploits.ts:336-352` | source-verified |
| Round-trip friction | n/a | n/a | `roundTripNetCents` | none | none | none | never positive | none | `src/farmbench/engine/transaction-friction.ts:242-280` | source-verified |

## Trace

- `MARGIN_RULE_MAX_PROFIT_CENTS` is `0`; `buildExploitResult` marks
  `marginHeld` only when `profitCents <= allowed`, where `allowed` is `0` unless
  the bot explicitly carries risk (`RISK_CARRYING_MARGIN_CENTS`)
  (`exploits.ts:336-352`).
- `roundTripNetCents` charges the bid/ask spread plus both-way fees and
  slippage, so a pure buy-then-sell round trip is never positive
  (`transaction-friction.ts:242-280`; `lat.md/engine-support.md:65`).
- The rule is an assertion over modelled probes, not a guard on a live sale:
  it proves the economics by construction but does not itself reject a tool
  call. Live protection comes from engine-quoted prices (next stages).

## Conclusion

Fully functional as the documented margin-rule evidence. See F49-1 for the
distinction between probe-level assertion and runtime enforcement.

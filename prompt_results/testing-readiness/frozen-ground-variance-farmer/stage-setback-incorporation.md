# Stage: setback and incorporation gates

Traces `manureSetbackCheck` and `manureIncorporationTiming` at the spread.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | Optional calibrated inputs on `apply_manure` (`manure.ts:760`). | source-verified |
| Reachable | Yes | Setback distances read from field state; buffer/water class from persisted field (`manure.ts:550-569`). | source-verified |
| Executed | Yes | `manureSetbackCheck` (`manure-application.ts:646-703`), `manureIncorporationTiming` (`717-740`). | source-verified |
| Effective | Yes | Setback breach `×0.5`, late incorporation `×0.7` (`manure.ts:583-604`). | source-verified |
| Observable / recoverable | Yes | Warnings returned (`manure.ts:733`). | source-verified |
| Settled / durable | Yes | `setbackBreach`/warnings kept on the record (`manure.ts:666-668`). | source-verified |
| Repeatable / economical | Partial | Omitted `hours_to_incorporation` defaults to on-time. | source-verified |

## Trace

- **Setback:** `manureSetbackCheck` returns `efficacyFactor: 0.5` on any breach and warnings per boundary (`manure-application.ts:690-702`). Applied at `manure.ts:583-591`.
- **Incorporation:** `manureIncorporationTiming` returns `0.7` and a warning only when `surface_broadcast` and `hours > 96` (`manure-application.ts:728-739`). When `hoursToIncorporation` is undefined it uses `0` (`731`), i.e. on-time.
- **Caller snow/ground values:** `snow_cover_cm`/`ground_frozen` are validated (`manure.ts:310-320`, `373-389`) but the winter assessment is recomputed from weather/soil (`466-487`) and the caller values are not echoed in `ignoredArgs`.

## Result

Both gates do bite when their conditions are reported. **Setback is fully functional.** Incorporation timing is bypassable by omission (finding FGV-2, Medium), and the caller snow/ground values are silently discarded (finding FGV-3, Low).

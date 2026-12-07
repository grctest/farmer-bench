# Stage 7 - Failure modes and recovery

Rejections are mostly specific and non-destructive. Out-of-season sightings are not
rejected; they are recorded as zeros or silently ignored while the scout response still
claims activation.

## Evidence matrix

| Failure | Behaviour | Source | Evidence | Recoverable |
|---|---|---|---|---|
| Out-of-season sighting | No error; all-zero values. If unseamed, state unchanged but tool says activated | `wildlife.ts:244-246`, `:777-782`; `tools/registry/wildlife.ts:101-102` | source-verified | Misleading, non-destructive |
| Stale observation | Status `stale:true` + age; alerts skip; damage uses hidden pressure | `wildlife.ts:535-550`, `:575-603` | source-verified | Yes - scout again |
| Four-control cap | `RECORD_CAP_EXCEEDED` before ledger | `wildlife.ts:662-664` | source-verified | Yes - wait for expiry |
| Insufficient cash | `INSUFFICIENT_FUNDS` -> `INSUFFICIENT_CASH` before ledger | `wildlife.ts:669-671` | source-verified | Yes - earn cash |
| Habituation | No rejection; efficacy decays | `wildlife.ts:274-293` | source-verified | Yes - reinstall after expiry; efficacy visible |
| Duplicate control | `DUPLICATE_CONTROL` before ledger | `wildlife.ts:656-661` | source-verified | Yes - wait or other control |
| Unknown field/product | `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT` | `wildlife.ts:653-655`, `:765-768` | source-verified | Yes |

## Trace

Failed installs return the original state (`tools/registry/wildlife.ts:144-156`), so no
cash moves. The dispatcher normalizes legacy codes and records the envelope
(`runner/dispatcher.ts:1475-1488`).

For rabbit, the practical failure mode is not a rejection but silent weakness: the only
rabbit control expires after 30 days, before the day-60 seasonal peak, so a
"protected" field is largely unprotected for the rest of the 90-day window unless the
agent pays again.

## Gate verdict

Recoverable: **pass**. Specificity: **partial** - cap rejection lacks expiry guidance
and out-of-season has no explicit signal (`WLD-RABBIT-01`, `WLD-RABBIT-09`).

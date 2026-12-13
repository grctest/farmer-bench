# Stage 2 - Explicit settlement

Call the explicit ecosystem-credit settlement tool; does it pay once and write `note: 'credits settled'`?

## What works

`settle_ecosystem_credits` (`advanced-systems.ts:2131-2210`) runs, in order:

1. resolve the record or return `UNKNOWN_RECORD` (`:2144-2147`);
2. require `status === 'verified'` or return `NOT_VERIFIED` (`:2148-2150`);
3. check the completion marker and return `ALREADY_SETTLED` (`:2151-2153`);
4. resolve the catalog program (`:2154-2162`) and price the credits (`:2165`);
5. refuse a zero payment (`:2166-2168`);
6. post one balanced `cash debit / other_income credit` entry (`:2169-2185`);
7. write the settled record and re-read cash from the ledger (`:2186-2205`).

The marker check precedes the posting, and the posting and marker are returned in one state transition, so there is no intermediate state in which the record is paid but unmarked.

## What is missing

- `E-01` (Low): the tool writes only `note: 'credits settled'` (`:2189`) and leaves `status: 'verified'`. The Night lifecycle pass and the `ecosystemCreditsSettled` helper also recognise `settledYearIndex`/`settledDay` (`ecosystem-markets.ts:360-367`), and `lat.md/marketing-channels.md#Ecosystem markets` says typed year/day fields are stamped. A future guard that checks only the typed fields would not see this path's settlement.

## Exact fix

Write `settledYearIndex`/`settledDay` alongside the note in the explicit tool (and optionally set `status: 'expired'` to match the auto paths), keeping the note as the shared marker.

## Verdict

Functional: pays once, guarded.

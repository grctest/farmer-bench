# Stage 7 — Lifecycle aging

Question: confirm `financialLifecyclesNight` carries calendar-keyed lifecycle records across the boundary.

## What works

- `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` calls `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`, which compares `(yearIndex, day)` pairs for ecosystem records (`ecosystemRecordExpired`), options/land auctions/negotiations/rent renegotiations, rather than a bare day number (source-verified).
- It runs in the Night finance chain (`finance-system.ts`), so aging happens once per day and carries across the roll.

## What is broken or missing

- End-date semantics differ: `ecosystemRecordExpired` expires when `day >= endsDay` in the end year, while `info-state.ts#infoNotExpired` treats the expiry day as still current. Two conventions for "expires on day X" can differ by one day between the information and ecosystem seams (F2).

## Evidence

- Source-verified: `financial-lifecycle.ts` lines 244–312; `ecosystem-markets.ts#ecosystemRecordExpired`; `info-state.ts#infoNotExpired`.

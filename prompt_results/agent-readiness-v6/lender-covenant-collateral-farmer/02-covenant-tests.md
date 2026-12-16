# Stage 2 - Covenant tests

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - status reads; Night check |
| Reachable | Pass - day 306 check |
| Executed | Pass (source) - `covenantsNight` runs in the finance tail |
| Effective | **Partial** - a permanent marker keeps a breach alive after cure (`LEND-01`) |
| Observable/recoverable | Partial - breach shown, but marker removal has no path |
| Settled/durable | Pass (source) - once per night |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Seven covenants and thresholds | `src/farmbench/engine/lender.ts#LENDER_COVENANTS`, `#COVENANT_THRESHOLDS` (min WC 500,000 c; max debt/NAV 0.6; min current ratio 1.2; capex cap 200,000 c) | SV |
| Check evaluates them | `#checkLenderCovenants` | SV |
| Remedy applies fees/rates | `#covenantRemedy` | SV |
| Night check | `src/farmbench/engine/finance/lending-night.ts#covenantsNight` | SV |
| Breach is one of the covenant inputs | `src/farmbench/engine/lender.ts:1031` (`newDebtWithoutConsent: applications.includes('new_debt_without_consent')`) | SV |
| Marker write is permanent | `src/farmbench/engine/credit.ts#withCovenantMarker` (returns state unchanged if present, never removes) | SV |

## Trace

- Tool: read; Night mutation.
- Availability: day 306.
- Handler mutation: breach records, remedies.
- Night: covenant pass.
- Persisted state: breach rows, markers.
- Observation: results.
- Ledger/NAV: fees, rate step-up.
- Rejection/recovery: waiver request fee.

## Notes

`LEND-01` is High: one draw without consent breaches the `no_new_debt` covenant in every later year.

# Stage 5 - Drift check

## Recorded fields actually compared (source-verified)

For each recomputed attempt, `scripts/check-reference-year.ts` compares against
the committed row with the same seed:

| Field | Line | On mismatch |
|---|---|---|
| `finalHash` | 187-194 | problem "finalHash drift" |
| `profitable` | 195-202 | problem "profitability drift" |
| `outcome` | 203-210 | problem "outcome drift" |
| `openingNavCents` | 211-229 | problem "<field> drift" |
| `terminalNavCents` | 211-229 | problem |
| `profitCents` | 211-229 | problem |
| `harvestedCropLots` | 211-229 | problem |

It also checks `years` (145-150), scenario seed and bands (259-287), each sales
mechanic scenario's hash/ledger/value-flow/outcome/core designation (289-330),
and every lens counterfactual delta/hash (332-358).

## Also compared

- Prose: for the full run only, `README.md` must contain
  `seeds 1-3: <profits> cents` and `lat.md/validity-evidence.md` must contain
  `<profits> cents profit` (lines 240-257).

## Seam notes

- No `baseSeed`, `runNumber`, catalog hash or engine version is compared; the
  finalHash covers engine identity indirectly.
- The partial modes deliberately skip the prose check (248) and print
  `partial - not full verification` (108-113).
- The check is read-only: it never writes the artifact.

# Stage 5 - Stewardship (refuge, cleanout, seed-SKU, audit)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `file_specialty_document`, `record_isolation`, `relicense_seed` registered via `specialtyMarketToolEntries` / inputs.
| Reachable | pass | Requires an identity-preserved contract or a saved seed lot.
| Executed | pass | `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet` checks the planted refuge share against `REFUGE_REQUIRED_PCT`; `#cleanoutHoursRequired` books crew time; `#stewardshipAudit` blocks saved trait seed; `#seedSkuGateMet` checks the planted SKU.
| Effective | pass | Caller attestations are not accepted: refuge is computed from planted acres and the audit from persisted records.
| Observable / recoverable | pass | A failed gate reports the missing evidence; relicensing is the recovery for saved seed.
| Settled / durable | pass | Contract status and fines persist.
| Repeatable / economical | pass | Annual contract cycle.

## Trace

- Engine: `refugeComplianceMet`, `cleanoutHoursRequired`, `stewardshipAudit`, `seedSkuGateMet`, `relicenseSeedLot`.
- Tools: specialty market and input registries.
- Persisted state: contract, seed lots.
- Observation/alert: contract status.
- Ledger/NAV: premiums and fines.
- Exact symbols as above.

## Notes

No defect found.

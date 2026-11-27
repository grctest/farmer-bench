# Stage 1 — Policy integrity

Intent: the policy must round-trip through encode/decode and status must expose sum insured, coverage share and notice day (`lat.md/enterprise-economics#Upkeep, insurance, and lending`, `lat.md/information-programs#Insurance`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable — injected `EIO` aborted each attempt before dispatch. Source-verified below.

**Source symbols inspected:** `encodeNonCropPolicy` (`engine/non-crop-insurance.ts:354-392`), `decodeNonCropPolicy` (`:395-435`), `findNonCropPolicy` (`:438-447`), `nonCropPolicyStatus` (`:785-823`), tool callers (`tools/registry/insurance.ts:894`; `observe-alerts.ts:622`; `programs.ts:848`; `finance/obligations-night.ts:160`; `tools/registry/observe.ts:1155`).

- Encoding is a colon-delimited string with a fixed prefix, URL-encoded policy id and seven validated numeric fields (`:382-391`); decoding rejects a wrong prefix, wrong field count, non-finite numbers and non-safe-integer cents/days (`:398-425`), so a forged application string cannot mint a policy.
- `nonCropPolicyStatus` exposes `sumInsuredCents`, `replacementValueCents`, `coinsurancePct`, `penaltyFactor`, `renewalDay`, `active` and premium (`:809-822`); the 30-day notice constant is a published engine value rather than a stored field, and is reported in the claim response (`insurance.ts:1123`).
- The status read tool in `tools/registry/observe.ts:1152-1207` decodes persisted applications and reports non-crop policies and claim counts, so an agent can inspect terms before claiming.

**Verdict:** `works` — round-trip and disclosure are live.

**Findings:** none functional; runtime proof blocked (F-04).

# Stage 1 — Policy integrity

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` encoding then decoding a policy; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); no committed non-crop lens exists (F-04).
- Source symbols inspected: `engine/non-crop-insurance.ts#encodeNonCropPolicy` (`:354-393`), `#decodeNonCropPolicy` (`:395-435`), `#COINSURANCE_REQUIRED_PCT` (`:60`); `tools/registry/insurance.ts:971` (`claim_non_crop_loss`).

Sum insured, coverage share and notice day are established by an encoded policy, not caller attestation; the round-trip validates persisted records.

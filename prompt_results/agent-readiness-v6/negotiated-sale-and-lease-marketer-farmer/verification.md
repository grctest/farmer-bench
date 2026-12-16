# Verification - negotiated sale and lease marketer farmer

## Checked this session (source-verified)

- `src/farmbench/tools/registry/advanced-systems.ts:129-165` `catalogSubjectMarkCents` (no lease branch); `:390-420` open handler's zero-mark rejection.
- `src/farmbench/engine/negotiation.ts:373-389` `isExpired`; `:391-470` `submitNegotiationOffer` (accept/refuse); `:608-617` `expireNegotiationSession` (open-only); `:620-628` `expireNegotiationSessions`.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No negotiated-sale/lease 365-day run.
- Settlement into the lease and spot paths was traced from lat.md owners rather than full handler reads.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.

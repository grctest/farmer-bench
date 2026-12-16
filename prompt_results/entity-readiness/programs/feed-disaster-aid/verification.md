# Verification record: feed disaster aid

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/engine/disaster-aid.py` equivalent: `src/farmbench/engine/disaster-aid.ts` (constants `:8-59`; `recordAidFiling` `:91`; `farmAcreageForAid` `:118`; `disasterRecoveryKey` `:163`; `disasterAidStatus` `:255`; `evaluateDisasterAid` `:362-530`)
- `src/farmbench/tools/registry/disaster-aid.ts` (`claim_disaster_aid` `:87-339`)
- `src/farmbench/tools/registry/logistics.ts` (`file_disaster_aid_documents` `:2159-2250`)
- `src/farmbench/engine/finance/transfers-night.ts:270` (grant receipt posting)

## Limits

- No 365-day run proves repeatability or economics.
- The dispatcher path was traced by symbol, not exercised.

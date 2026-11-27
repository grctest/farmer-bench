# Stage 7 — Tools and caller marks

Intent: the specialty tools must be exposed and routed, and forged caller identity marks rebuilt from state (`lat.md/tool-catalog#Markets and logistics`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `specialtyMarketToolEntries` (`tools/registry/markets-specialty.ts:396`; import `tools/registry.ts:77`, spread `:163`), `deriveIdentityRecord` (`:286-392`), ignored-arg set (`:1332-1379`), `settledLotPriceCents` caller (`:1299`).

- `specialtyMarketToolEntries` is a registered `OrderedToolDefinition[]` covering sign/sample/settle/status actions; `tools/registry.ts:163` spreads it into the global dispatcher.
- Settlement derives quantity, grade and price from the lot and contract: `settledLotPriceCents` is called with state-derived `marketPriceCentsPerUnit` (`:1275-1299`); `callerPrice > 0` is pushed to `ignoredArgs` (`:1332-1334`); caller `grade`, `variety`, `varietyApproved`, `offTypePct`, `isolationDistanceM`, `ipPremiumCentsPerBu`, `passedSpec` are ignored (`:1365-1379`). A forged caller premium cannot raise cash.
- Identity is rebuilt by `deriveIdentityRecord` (`markets-specialty.ts:286`); no caller field is read for variety or cleanout hours.

**Verdict:** `works` — tools registered, caller marks ignored.

**Findings:** F-04 (registered lens is a proxy, so no dispatcher proof).

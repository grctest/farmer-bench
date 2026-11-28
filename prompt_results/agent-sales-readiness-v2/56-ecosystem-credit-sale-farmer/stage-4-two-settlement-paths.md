# Stage 4: Two settlement paths — The ecosystem-credit-sale farmer

**Stage verdict: works-with-gap.** Two independent posting authorities share only a mutable note string as their dedup key; both use the same catalog price source.

## Intent from the design docs
`lat.md/marketing-channels.md#Ecosystem markets` and `lat.md/scoring.md#Season orchestration` expect one authoritative settlement per credit.

## What the current source actually does
- **source-verified:** manual authority at `src/farmbench/tools/registry/advanced-systems.ts:1596-1671`; automatic authority at `src/farmbench/engine/financial-lifecycle.ts:242-296` (nightly driver) and `src/farmbench/engine/ecosystem-markets.ts:477-540`. Both call `ecosystemCreditPaymentCents`, so the prior "divergent price sources" wording is corrected here: the gap is dual authority plus a note-string dedup, not a price divergence.
- **runtime-probed:** manual settlement set `note:"credits settled"` on the record; the auto path checks that exact string at `financial-lifecycle.ts:249` before posting, so duplicate payment is avoided only by string convention, not a persisted settlementId.
- **source-verified:** no unique `settlementId` field exists on `EcosystemMarketRecordState`; a future record that overwrites `note` can re-open payment.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56c.ts`
- Seed: `1`
- Observed ledger delta: manual +630 cash; auto path not exercised in dispatcher probe (source-verified)
- Source symbols inspected: `src/farmbench/tools/registry/advanced-systems.ts#settle_ecosystem_credits`, `src/farmbench/engine/financial-lifecycle.ts`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

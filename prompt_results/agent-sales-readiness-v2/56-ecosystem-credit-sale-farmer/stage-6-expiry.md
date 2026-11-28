# Stage 6: Expiry — The ecosystem-credit-sale farmer

**Stage verdict: works.** Stale records are expired by a night sweep that can auto-post payment, with a named notice.

## Intent from the design docs
`lat.md/marketing-channels.md#Ecosystem markets` describes credit expiry and permanence; `lat.md/scoring.md#Season orchestration` runs the nightly drivers.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/financial-lifecycle.ts:244-300` checks `ecosystemRecordExpired(record, yearIndex, day)` and either expires an already-settled record or auto-posts payment for a verified one, adding `settledEcosystemIds`, `expiredEcosystemIds` and a notice.
- **source-verified:** `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecords` is the domain helper; its production caller is the nightly `financial-lifecycle` driver, not a notice-only tool.
- **runtime-probed:** the nightly driver was not advanced in the dispatcher probe, so expiry is source-verified only in this re-run; the committed scripted year does exercise auto-settlement via the same driver.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56c.ts`
- Seed: `1`
- Observed ledger delta: no dispatcher delta (night driver not advanced); source-verified state mutation
- Source symbols inspected: `src/farmbench/engine/financial-lifecycle.ts#runFinancialLifecycle`, `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecords`, `#ecosystemRecordExpired`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

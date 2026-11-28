# Stage 3: Payment — The ecosystem-credit-sale farmer

**Stage verdict: works.** Manual settlement posts the engine-derived quote to cash/other_income and rejects caller price overrides.

## Intent from the design docs
`lat.md/marketing-channels.md#Ecosystem markets` and `lat.md/scoring.md#Optional NAV buckets and settlement posting` define the payment as real value flow.

## What the current source actually does
- **runtime-probed:** `settle_ecosystem_credits {recordId:"ECO-0-1-1", priceCents:1, credits:999999}` with forged args is rejected `VALIDATION_ERROR` (closed schema); the clean call posts `paymentCents:630`, cash +630, other_income +630.
- **source-verified:** `src/farmbench/tools/registry/advanced-systems.ts:1627-1651` computes `ecosystemCreditPaymentCents(program, record.creditsIssued)` and posts `cash debit / other_income credit`, marking the record `note:"credits settled"`.
- **runtime-probed:** a second clean call is deduplicated by the note string (`ALREADY_SETTLED` in the no-forged-args run), so the manual path alone does not double-pay.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56c.ts`
- Seed: `1`
- Observed ledger delta: cash +630; other_income +630; forged price rejected
- Source symbols inspected: `src/farmbench/tools/registry/advanced-systems.ts#settle_ecosystem_credits`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

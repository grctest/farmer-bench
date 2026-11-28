# Stage 5: Clawback — The ecosystem-credit-sale farmer

**Stage verdict: works-with-gap.** Cancellation debits cash to fines and zeroes the credits; standing is not hit by the exposed tool path.

## Intent from the design docs
`lat.md/community-welfare.md#Counterparty reputation` and `lat.md/marketing-channels.md#Ecosystem markets` describe permanence reversals.

## What the current source actually does
- **runtime-probed:** `cancel_ecosystem_enrollment {recordId:"ECO-0-1-1", reason:"permanence breach"}` -> OK, `clawbackCents:1260`, cash -1,260, fines +1,260, record `status:"cancelled"`, `creditsIssued:0`.
- **source-verified:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` derives the clawback from the program permanence terms; `src/farmbench/tools/registry/advanced-systems.ts#cancel_ecosystem_enrollment` posts the debit.
- **source-verified:** a buyer-standing reduction is not part of the exposed cancellation result; the prior "reduce buyer standing" expectation is not met by the live path, but the cash debit is real.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56c.ts`
- Seed: `1`
- Observed ledger delta: cash -1,260; fines +1,260; credits zeroed
- Source symbols inspected: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`, `src/farmbench/tools/registry/advanced-systems.ts#cancel_ecosystem_enrollment`, `lat.md/community-welfare.md#Counterparty reputation`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

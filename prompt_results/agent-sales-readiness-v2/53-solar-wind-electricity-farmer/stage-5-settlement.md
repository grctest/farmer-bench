# Stage 5: Settlement — The solar-wind-electricity farmer

**Stage verdict: works.** Revenue is posted once per site-year to cash/other_income; repeat calls and caller price aliases cannot mint a second payment.

## Intent from the design docs
`lat.md/enterprise-economics.md#Chains and sale paths` and `#Final energy settlement guards` say a graded/contracted lot must settle through one authoritative quote.

## What the current source actually does
- **runtime-probed:** first `settle_energy_contracts` -> OK, `revenueCents:136112`, cash +136,112, other_income +136,112.
- **runtime-probed:** immediate second call -> `ALREADY_SETTLED`, cash delta 0. A call carrying `priceCents:999999999` and `revenueCents:999999999` is likewise `ALREADY_SETTLED`; on a fresh run the tool has no caller-price argument at all, so the engine quote is authoritative.
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` posts `cash debit / other_income credit` once per year keyed by `lastSettledYearIndex` (`:762-773,824-836`).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens53b.ts`
- Seed: `1`
- Observed ledger delta: cash +136,112 once; repeat/forged calls 0
- Source symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`, `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

# Stage 7: Liability — The solar-wind-electricity farmer

**Stage verdict: works-with-gap.** Decommission really debits cash, but only when the agent explicitly retires the energy enterprise; there is no automatic end-of-life sweep.

## Intent from the design docs
`lat.md/land-water.md#Farm utilities` says on-farm energy assets carry decommission liability. The prompt requires a real debit, not an advisory note.

## What the current source actually does
- **runtime-probed:** `retire_enterprise {enterpriseId:"energy"}` -> OK, cash -90,000, `releasedDecommissionLiabilityCents:90000`, `decommissionCashPaidCents:90000`, `unpaidDecommissionCents:0`.
- **source-verified:** `src/farmbench/tools/registry/diversification.ts:675-747` pays `min(liability, accounts_payable, cash)` and removes the site structures and `energyUse` markers; `src/farmbench/engine/diversified-enterprises.ts:397` computes `diversifiedDecommissionLiabilityCents`.
- **source-verified:** no nightly driver calls the retire path automatically — the liability is real but agent-triggered, recorded as Low severity F-03.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens53b.ts`
- Seed: `1`
- Observed ledger delta: cash -90,000 at explicit retirement
- Source symbols inspected: `src/farmbench/tools/registry/diversification.ts#retire_enterprise`, `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

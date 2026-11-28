# Stage 5: Resale share — The biogas-revenue farmer

**Stage verdict: works.** `DIVERSIFIED_RESALE_SHARE` is applied in a real disposal sale, not just a valuation label.

## Intent from the design docs
`lat.md/enterprise-economics.md#Diversified enterprises` describes the structure resale and NAV treatment on divestiture.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts:264` publishes `DIVERSIFIED_RESALE_SHARE = 0.6`; `diversifiedDisposalProceedsCents` (`:407`) applies it to structure cost.
- **runtime-probed:** `retire_enterprise {enterpriseId:"digester"}` -> OK, `realizedProceedsCents:1200000`, cash +1,200,000, other_income +1,200,000 — the 0.6 factor is realized, not advisory.
- **source-verified:** `src/farmbench/tools/registry/diversification.ts:749-770` posts the proceeds ledger entry on the disposal path.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55c.ts`
- Seed: `1`
- Observed ledger delta: cash +1,200,000 = 0.6 × 2,000,000 capital
- Source symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#DIVERSIFIED_RESALE_SHARE`, `#diversifiedDisposalProceedsCents`, `src/farmbench/tools/registry/diversification.ts#retire_enterprise`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

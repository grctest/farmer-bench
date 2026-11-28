# Stage 4: Revenue — The biogas-revenue farmer

**Stage verdict: works.** Annual flat revenue is posted once per digester-year to cash/other_income; it is cash, not a notice.

## Intent from the design docs
`lat.md/enterprise-economics.md#Diversified enterprises` specifies the annual biogas contract. The prompt asks whether revenue is real and flat.

## What the current source actually does
- **runtime-probed:** `settle_biogas_revenue` -> OK, `revenueCents:1000000`, `flatCashCents:1000000`; cash +1,000,000 and other_income +1,000,000. `BIOGAS_REVENUE_IS_FLAT = true` at `src/farmbench/engine/diversified-enterprises.ts:296` is intentional, not a defect.
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue:999` posts the cash/other_income ledger entry and stamps `lastSettledYearIndex`, so a second call in the same year is refused.
- **runtime-probed:** `retire_enterprise {enterpriseId:"digester"}` later realized `realizedProceedsCents:1200000` (0.6 × 2,000,000 capital via `DIVERSIFIED_RESALE_SHARE`) and posted cash +1,200,000.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55c.ts`
- Seed: `1`
- Observed ledger delta: cash +1,000,000 at settlement; +1,200,000 at disposal
- Source symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`, `BIOGAS_REVENUE_IS_FLAT`, `DIVERSIFIED_RESALE_SHARE`, `src/farmbench/tools/registry/diversification.ts#retire_enterprise`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

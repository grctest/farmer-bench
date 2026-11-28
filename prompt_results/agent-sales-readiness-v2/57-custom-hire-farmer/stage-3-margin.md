# Stage 3: Margin — The custom-hire farmer

**Stage verdict: works.** The engine-derived margin basis is posted to cash/net and is not merely displayed.

## Intent from the design docs
`lat.md/enterprise-economics.md#Ancillary income` describes the margin basis; the prompt asks whether it lands in cash.

## What the current source actually does
- **runtime-probed:** wage-only `record_ancillary_income {offFarmHours:4, wageCentsPerHour:1500}` -> OK, `grossCents:6000`, `recordedCents:6000`, `netCents:6000`; cash +6,000 and custom_work +6,000.
- **source-verified:** `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents` feeds `netCents`, and `src/farmbench/tools/registry/finance.ts:2242-2320` posts `cash`, `custom_work`, `fuel`, `labor`, `repairs`, `contractor_expense` and `losses` entries accordingly.
- **runtime-probed:** a second wage-only call in the same phase is capped to `recordedCents:0` (phase cap already consumed), so the cap is enforced at settlement.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe57.ts`
- Seed: `1`
- Observed ledger delta: cash +6,000 once; repeat call 0 (phase cap)
- Source symbols inspected: `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents`, `src/farmbench/tools/registry/finance.ts#record_ancillary_income`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

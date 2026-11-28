# Stage 7: Settlement ticket — The custom-hire farmer

**Stage verdict: mint-defect.** Caller-supplied rate/units are ignored but not echoed; caller-supplied costs and lateness are still accepted into the ledger.

## Intent from the design docs
`lat.md/marketing-channels.md` and `lat.md/enterprise-economics.md#Ancillary income` require the engine quote to be authoritative and caller overrides to be reported.

## What the current source actually does
- **runtime-probed:** `record_ancillary_income {offerId:"c1", rateCents:999999, units:999}` pays nothing because no work evidence exists; with a valid offer the rate/units come from the posted key and the forged values are silently dropped (no `ignoredArgs` in the result).
- **runtime-probed:** wage-only call with `fuelCents:9000, laborCents:9000, wearCents:9000, travelCents:9000` succeeds with `costCents:36000`, `netCents:-36000`, debiting cash -36,000 across fuel/labor/repairs/contractor_expense with no validation beyond a non-negative clamp (`src/farmbench/tools/registry/finance.ts:2162-2178`).
- **source-verified:** `src/farmbench/tools/registry/finance.ts:2000-2008` does echo `ignoredArgs` when no offer id is supplied, so the convention exists but is not applied to the overriding-case path.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe57.ts`
- Seed: `1`
- Observed ledger delta: cash -36,000 from four unvalidated caller cost fields; no ignoredArgs
- Source symbols inspected: `src/farmbench/tools/registry/finance.ts:1985-2076`, `:2162-2219`, `:2242-2320`, `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

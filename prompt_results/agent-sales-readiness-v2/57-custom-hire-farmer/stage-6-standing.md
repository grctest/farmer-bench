# Stage 6: Standing — The custom-hire farmer

**Stage verdict: works-with-gap.** The standing hit and dominance guard are live; the guard only notifies while headroom remains.

## Intent from the design docs
`lat.md/community-welfare.md#Community standing` and `#Counterparty reputation` describe standing effects from serving neighbours and late work.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/ancillary-income.ts#customWorkStandingHit` is applied via `adjustReputation` at `src/farmbench/tools/registry/finance.ts:2357-2365` only when `daysLate>0 || !completed`; standing is persisted.
- **source-verified:** `ancillaryDominanceGuard` (`src/farmbench/engine/ancillary-income.ts`) returns a trip flag consumed at `:2137-2154` and a notice at `:2328-2345`; it blocks only when a cap is exhausted.
- **runtime-probed:** a clean wage-only call left buyer standing unchanged and produced no notice; the gate is conditional, not advisory-only.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe57.ts`
- Seed: `1`
- Observed ledger delta: cash +6,000; standing unchanged on an on-time claim
- Source symbols inspected: `src/farmbench/engine/ancillary-income.ts#customWorkStandingHit`, `#ancillaryDominanceGuard`, `src/farmbench/tools/registry/finance.ts#adjustReputation` call site

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

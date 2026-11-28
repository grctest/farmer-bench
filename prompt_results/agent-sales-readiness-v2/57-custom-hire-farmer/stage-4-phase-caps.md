# Stage 4: Phase caps — The custom-hire farmer

**Stage verdict: works.** Per-phase and season caps are enforced at settlement, with explicit remaining-cap readouts.

## Intent from the design docs
`lat.md/enterprise-economics.md#Ancillary income` describes ancillary caps; the prompt asks whether `cappedAncillaryIncomeCents` is applied at settlement.

## What the current source actually does
- **runtime-probed:** first wage-only call reports `phaseCapCents:6000`, `remainingPhaseCapCents:6000`, `seasonCapCents:4000000`; the second call reports `recordedCents:0` with cash delta 0.
- **source-verified:** `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`, `#phaseAncillaryCapCents`, `#seasonAncillaryRemainingCents` are called at `src/farmbench/tools/registry/finance.ts:2131-2160`; `recordedCents = min(capped, remainingCap, remainingSeasonCap)`.
- **source-verified:** `ancillaryDominanceGuard` is also called at `:2137`; it only notifies while headroom remains and blocks when a cap is exhausted.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe57.ts`
- Seed: `1`
- Observed ledger delta: second call cash 0, recordedCents 0
- Source symbols inspected: `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`, `#phaseAncillaryCapCents`, `#ancillaryDominanceGuard`, `src/farmbench/tools/registry/finance.ts:2131-2160`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

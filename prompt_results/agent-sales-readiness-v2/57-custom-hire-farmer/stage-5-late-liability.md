# Stage 5: Late liability — The custom-hire farmer

**Stage verdict: works-with-gap.** The liability posts to losses, but lateness is still asserted by the caller rather than derived from the work order deadline.

## Intent from the design docs
`lat.md/community-welfare.md#Community standing` describes late-work standing hits; the prompt asks whether `customWorkLateLiabilityCents` debits cash or standing.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents` is called at `src/farmbench/tools/registry/finance.ts:2207-2210`; `liabilityCents` is capped to recorded income and posted to `losses` at `:2305-2313`.
- **runtime-probed:** the same tool reads `daysLate` and `completed` from the call (`src/farmbench/tools/registry/finance.ts:2179-2183`); a late/failed claim now also requires a real neighbour id (`UNKNOWN_NEIGHBOUR` otherwise, `:2189-2206`).
- **source-verified:** by contrast `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` derives liability from state at `:418`. The legacy finance tool remains the weaker authority (F-01).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe57.ts`
- Seed: `1`
- Observed ledger delta: cash 0 in probe (no late flag supplied); liability path source-verified
- Source symbols inspected: `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents`, `#customWorkStandingHit`, `src/farmbench/tools/registry/finance.ts:2179-2219`, `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

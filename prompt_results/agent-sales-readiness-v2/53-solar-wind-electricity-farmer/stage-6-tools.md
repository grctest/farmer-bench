# Stage 6: Tools — The solar-wind-electricity farmer

**Stage verdict: works.** Conversion and settlement tools are exposed through `diversificationToolEntries` and the dispatcher; there is no caller-price seam to exploit.

## Intent from the design docs
`lat.md/tool-domains.md` and `lat.md/marketing-channels.md` describe the public tool surface as the only agent-accessible path to a settlement.

## What the current source actually does
- **source-verified:** `diversificationToolEntries` at `src/farmbench/tools/registry/diversification.ts:92` includes `convert_field_to_energy` (:134) and `settle_energy_contracts` (:205); `src/farmbench/tools/registry.ts` spreads the entries into the registry.
- **runtime-probed:** both names were resolvable and invoked through the dispatcher under seed 1 with the deltas recorded in stages 3 and 5; `settle_energy_contracts` has no price parameter in its tool shape.
- **source-verified:** `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` is the general ignored-price echo used by sale tools; the energy settlement tool simply has no price argument, which is a stronger rejection.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens53b.ts`
- Seed: `1`
- Observed ledger delta: tool exposure confirmed; no caller price accepted
- Source symbols inspected: `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, `src/farmbench/tools/registry.ts`, `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

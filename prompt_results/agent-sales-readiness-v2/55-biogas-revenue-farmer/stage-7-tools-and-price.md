# Stage 7: Tools and price — The biogas-revenue farmer

**Stage verdict: works.** Build, settle and apply tools are exposed and reachable; there is no caller-price argument on any of them.

## Intent from the design docs
`lat.md/tool-domains.md` and `lat.md/marketing-channels.md` require public dispatcher reachability for a sale.

## What the current source actually does
- **source-verified:** `diversificationToolEntries` at `src/farmbench/tools/registry/diversification.ts:92` includes `build_digester` (:362), `settle_biogas_revenue` (:387), `apply_digestate` (:448); `src/farmbench/tools/registry.ts` registers them.
- **runtime-probed:** all three were invoked through the dispatcher under seed 1 with the deltas in stages 2/4/6; none accepts a price argument, so a caller-supplied quote has no authority.
- **source-verified:** the coproduct ledger entry at `:402-423` derives `coproductCents` from the inventory delta, not from caller input.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55c.ts`
- Seed: `1`
- Observed ledger delta: three tools invoked; no caller price seam
- Source symbols inspected: `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, `src/farmbench/tools/registry.ts`, `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

# Stage 3: Feedstock — The biogas-revenue farmer

**Stage verdict: advisory-seam.** Digestate is minted from herd head count; no stored manure mass is debited as feedstock.

## Intent from the design docs
`lat.md/environmental-systems.md#Manure storage and valorization` describes manure feedstock and digestate return; the prompt asks whether manure moves into the digester in state.

## What the current source actually does
- **runtime-probed:** before settlement the inventory is four non-manure lots; after `settle_biogas_revenue` a digestate lot `DIGESTATE-DIGESTER-0-1-0` appears with `valueCents:3200` and no lot is debited. Output is independent of any manure storage level.
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts:1015-1017` computes digestate quantity from `DIGESTATE_KG_PER_HEAD_PER_SEASON * head`; `src/farmbench/engine/manure-storage.ts` nightly drawdown never writes a digester feedstock field (its `feedstockKg` is only for compost windrows).
- **source-verified:** `applyDigestate` consumes the minted lot, so the soil effect is real; the missing link is the input side (F-01).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55c.ts`
- Seed: `1`
- Observed ledger delta: no inventory debit; digestate lot +3,200c created from head count
- Source symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`, `DIGESTATE_KG_PER_HEAD_PER_SEASON`, `src/farmbench/engine/manure-storage.ts`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.

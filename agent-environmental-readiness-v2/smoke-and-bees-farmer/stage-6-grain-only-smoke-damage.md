# Stage 6 — Grain-only smoke damage

**Prompt requirement:** `recordBinEntry` stamps `smoke_damaged` on grain only; is there an equivalent for honey?

## What works

- Confirmed: `recordBinEntry` grades a grain lot `smoke_damaged` and books a 10% value / 2% quantity dust-hazard loss above the risk threshold (`src/farmbench/engine/bin-entry.ts:172-261`, grade at `:241`). This path is grain-bin-specific and driven by moisture/temperature/humidity, not by the work-window smoke index.
- Honey has a distinct, live equivalent: smoke taint accumulates in `ApiaryState.smokeTaintPct` and downgrades `honeyGrade`/`storedGrade` to B/C/processing (`src/farmbench/engine/bees-winter-storage.ts:87-100`; `apiary-quality.ts:141-174`), reaching sale and NAV. So smoke is not absent from honey — the prior "grain-only" finding is resolved via a different mechanism.

## What is broken / missing for an AI agent

- The two mechanisms are unrelated: grain `smoke_damaged` comes from bin dust/fire risk, honey taint from an ambient smokeIndex. There is no shared "smoke episode" state that an agent can observe once and apply to both enterprises.
- No honey lot carries a smoke-specific flag analogous to `smoke_damaged`; the taint lives on the colony and is copied into the grade at extraction/storage, so a lot's provenance does not record why it was downgraded.
- `binSafetyStatus` has an `enablingTool: 'bin_entry'` read; there is no analogous `honey smoke risk` read on a lot or colony before extraction beyond `get_apiary_quality`/observation gaps in stage 1.

## How to fix

1. Stamp a `smokeTaintPct`/`smoke_tainted` provenance field on extracted honey lots at `registry-apiary-harvest.ts` so lot-level readings match colony-level taint.
2. Introduce a shared smoke-episode record (from the event in stage 5) that both `recordBinEntry` and the apiary taint path reference, giving the agent one causal story.
3. Expose a `get_smoke_impact` read for honey lots that mirrors `binSafetyStatus`.

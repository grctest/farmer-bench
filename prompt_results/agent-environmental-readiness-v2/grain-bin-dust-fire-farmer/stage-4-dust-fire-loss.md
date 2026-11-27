# Stage 4 — Dust-fire loss

**Verdict: Works when an entry is performed, but nothing burns spontaneously at Night.**

**Design intent.** `lat.md/compliance-trade.md` expects smoke damage to carry value consequences; the prompt asks whether a hot humid bin truly destroys grain.

**Source-verified trace (S).**
- `bin-entry.ts#recordBinEntry` (`:270-358`) appends a bounded `BinEntryState` (`MAX_BIN_ENTRIES = 40`, `:125`) then, when `input.allowed === true && risk > BIN_DUST_FIRE_LOSS_THRESHOLD (60)` (`:308-313`), applies: `lossCents = round(lot.valueCents × BIN_DUST_FIRE_LOSS_SHARE (0.1))`, `quantityLoss = min(lot.quantity, round(lot.quantity × 0.02))` (`:314-318`), a balanced `losses`/`inventory` ledger posting (`:320-328`), reduced quantity/value and `grade: 'smoke_damaged'` on the lot (`:332-341`), and a `BIN_DUST_FIRE_LOSS` notice (`:342-355`).
- `performBinEntry` (`:190-199`) is the single caller path, so every `bin_entry` tool invocation settles identically. `registry/operations.ts:617-646` passes the state-derived `dustFireRiskIndex`.

**Runtime probe (R).** Threshold constants read as 60 / 0.10; `binDustFireRisk` at 20%/24 h/85 RH = 33.12, so a wetter/hotter/longer-held lot is needed to cross 60. No stateful tool invocation was probed (no `bun`).

**What works / gaps.** Real quantity destruction, real value loss, real grade change and real ledger entry — not advisory. Gap: the loss is *entry-triggered*; a hot humid bin left alone at Night accrues storage spoilage (`wetBinSpoilageBu`) and a sample-grade sale risk but never a dust/fire event. The prompt's "hot humid bins create real loss" is only true if the agent enters them.

**Fix.** Add a Night dust-fire draw on high-risk lots (`risk > 60`) using a dedicated seeded stream, mirroring `forage.ts#advanceForageNight`'s combustion block with a bounded loss share; keep `recordBinEntry` as the entry-side path (Medium: `engine/bin-entry.ts`, wire from `engine/labor-system.ts#advanceAllLaborNight`).

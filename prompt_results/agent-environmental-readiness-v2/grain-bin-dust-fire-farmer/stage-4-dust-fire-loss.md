# Stage 4 — Dust-fire loss

**Verdict: works when an entry is performed; nothing burns spontaneously at Night.** **[source-verified]**

**Design intent.** `lat.md/compliance-trade.md` expects smoke damage to carry value consequences; the prompt asks whether a hot humid bin truly destroys grain.

**Current source trace.**
- `bin-entry.ts#recordBinEntry` (270-358) appends a bounded `BinEntryState` (`MAX_BIN_ENTRIES = 40`, 125), then when `allowed && risk > 60` (308-313) applies `lossCents = round(value × 0.1)`, `quantityLoss = min(quantity, round(quantity × 0.02))` (314-318), a balanced `losses`/`inventory` posting (320-328), reduced quantity/value and `grade:'smoke_damaged'` (332-341), and a `BIN_DUST_FIRE_LOSS` notice (342-355).
- `performBinEntry:190-199` is the single caller path; `registry/operations.ts:617-646` passes the state-derived risk index.
- A search across `src/farmbench/**` finds `binDustFireRisk` used only in bin entry, status and observation — there is no Night dust-fire draw. **[source-verified]**

**Runtime probe.** Threshold constants 60 / 0.10 read directly; `binDustFireRisk` at 20%/24 h/85 RH = 33.12, so a wetter/hotter/longer-held lot is needed to cross 60. Stateful invocation not run (`bun` unavailable). **[source-verified]**

**What works / gaps.** Real quantity destruction, value loss, grade change and ledger entry. Gap: loss is entry-triggered; a hot humid bin left alone at Night accrues storage spoilage and sample-grade sale risk but never a dust/fire event. The prompt's "hot humid bins create real loss" holds only if the agent enters them.

**Fix (Medium).** Add a seeded Night dust-fire draw for lots with `risk > 60` using a dedicated stream and bounded loss share, mirroring `forage.ts#advanceForageNight`'s combustion block; wire from `labor-system.ts#advanceAllLaborNight`.

# Gate 9 — Settled and durable

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Wool lot settlement | `shearWool` returns `revenueCents: 0` and books the value onto the inventory lot (`valueCents`, animal-enterprises.ts:287-313); cash arrives only at sale. |
| Identity | `WOOL-<yearIndex>-<herdId>` (:307); one clip per year per herd via the shear gate (:281). |
| Duplicate hooks | second shear in the same year → `ALREADY_SHEARED` (:282); `husbandry_task shear` honours the same gate (`lat.md/livestock-systems.md:125`). **committed-artifact** |
| Cull sale | `cullSettlementCents` (livestock-processing.ts:589) applies `payoutMultiplier` once (`lat.md/livestock-systems.md:109`). **committed-artifact** |
| Ledger / NAV | `postLedgerEntry`; `computeNav`/`forcedLiquidationNav`/`scoreFarmRun` not re-read → **not verified**. |
| Replay | lot identity is deterministic per year/herd; no probe. |
| Evidence class | mixed as tabulated. |

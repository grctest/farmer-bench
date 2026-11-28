# Stage 2 — Purchase

`buy_sensor` is exposed, routed, validated and debits real cash. **Works.** [source-verified]

- Tool `buy_sensor` (order 79, domain `observe`, phase `*`) validates sensor id, quantity 1–10, field assignment for field devices, `MAX_SENSORS`, cash and owner hours (`src/farmbench/tools/registry/info-economy.ts:255-335`).
- Payment uses `payCash` → `postLedgerEntry` (`professional_fees` debit / `cash` credit) via `src/farmbench/tools/registry/info-common.ts:55-81`; install hours are booked with `addOwnerHours`.
- Registered via `infoEconomyToolEntries` at `src/farmbench/tools/registry.ts:136`.

Verdict: real cash debit and owner-hour cost, not a notice.

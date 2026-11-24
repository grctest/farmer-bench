# Stage 6 — Losses (v4)

**Fixed since v3 (FS-02 + FS-03).** Theft now fires on a deterministic per-year seeded night (`src/farmbench/engine/events.ts:256-273`), so seed 1 is no longer a zero-theft year. The old undeterred `Event loss` posting in `events.ts` was removed; the events loop now posts an `eventLossCents` only for `fire` (`events.ts:361-385`). The sole theft posting is `theftNight` (`src/farmbench/engine/finance/transfers-night.ts:143-188`), which charges `lossBySeverity × theftDeterrenceFactor(next)` (`:154-163`), capped at cash, with balanced `losses`/`cash` entries (`:165-186`). Deterrence now scales 100% of the realized theft loss (was ~6%).

**Still-open (FS-07).** The seeded theft is low band (2500c), so even a fully hardened farm avoids at most ~$25 while control/camera/patrol spend is far larger. Source-verified, runtime not re-probed for the full-year ledger.

**Fix.** Calibrate theft severity/exposure from external data and add a hardened-vs-unhardened NAV regression; see `findings-and-fixes.md#FS-07`.

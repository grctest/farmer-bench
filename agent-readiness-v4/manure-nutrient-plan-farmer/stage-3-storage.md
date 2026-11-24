# Stage 3 — Storage (v4)

**Works (F11).** `manage_manure register/status/pile/turn` mutate real state; nightly generation fills facilities through `advanceManureStorageNight` wired from `finance-system.ts:53`; overflow posts a `fines` debit plus a `MANURE_OVERFLOW` notice (`engine/manure-storage.ts:256-279`); compost reaches `cured:true` after three turns and 60 days; invariant validation is active.

**Still broken.** F3: registration returns `costCents: 0` with no ledger posting (`manure-storage.ts:212`). F10: storage fill and `herd.manureKg` remain two parallel accumulators (`automation-effects.ts:238-262`). Source-verified, runtime not re-probed.

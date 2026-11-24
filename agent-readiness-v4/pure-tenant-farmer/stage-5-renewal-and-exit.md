# Stage 5 — Renewal and exit

**Current state: works, with two dead helpers (F8).**

`give_lease_notice` writes the notice key the renewal reader consumes; `terminate_lease` sets `terminated:true`, drops scheduled share items and emits `LEASE_TERMINATED` (`src/farmbench/tools/registry/leases.ts:714-835`). `renewLeasesOnNoticeDay` applies quoted rent, recomputes installments, honours the landlord score and now sees the seeded lease because it carries `parcelId` (`src/farmbench/engine/scenario.ts:336`; NEW-5 FIXED).

**Still open (F8).** `missedNoticeRecurrenceDay(365)` returns an out-of-range 550 and has no caller (`src/farmbench/engine/leases.ts:51-57`); `expireRentRenegotiations` is inert (renegotiations are stored decided). **Fix:** clamp/wire or delete the helper; store renegotiations as `pending` for Night expiry. Source-verified, runtime not re-probed.

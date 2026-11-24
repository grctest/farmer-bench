# Stage 2 — Booking (v4)

**Works.** `scheduleHerdWorkDay` validates the kind, herd, session cap (24), cash and day range 1..365, and posts a balanced labor/cash entry (`engine/herd-work.ts:91-155`). `trim` is normalized to `hoof_trim` (HW-15, `tools/registry/herd-work.ts:101,132-133`).

**Still broken (HW-3, partial).** Drench completion now refuses before the scheduled day (`NOT_YET_DUE`, `engine/herd-work.ts:247-251`), but weigh (`:188-200`) and trim (`:206-228`) have no such gate, and the 2–4 hour profiles in `HERD_WORK_KINDS` (`:18-22`) are never budgeted against phase capacity. **Fix:** gate all completion paths and budget hours. Source-verified, runtime not re-probed.

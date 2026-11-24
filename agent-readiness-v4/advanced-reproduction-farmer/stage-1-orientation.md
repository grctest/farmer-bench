# Stage 1 — Orientation (v4, seed 1)

**Fix landed (AR-01).** A breedable herd is now reachable. `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852` clamps the synthetic birth date; `src/farmbench/tools/livestock/registry-livestock-sales.ts:1200-1213` writes valid genetics and `:1090-1095` sets `daysSinceBirth >= 450` for `adult:true`. `src/farmbench/engine/advanced-reproduction.ts#isBreedingReady:68-95` reads `herd.daysSinceBirth ?? window.minAgeDays` (`:75`). Probe: `buy_livestock adult:true` → `OK` (`H-002`), `end_phase` → `OK`, and `schedule_sync_protocol` on H-002 → `OK`. The v3 "one-shot day-1 trick / next-tick crash" is gone.

**Works (F-03/F-08 still fixed).** Three reproduction tools are registered with expressible `protocolId`/`herdId`/`donorHerdId`/`recipientHerdId` arguments (`src/farmbench/tools/registry/advanced-reproduction.ts:16-107`), and `get_advanced_reproduction_status` reports protocols/transfers/pending. One outstanding protocol per herd is enforced (`advanced-reproduction.ts:147-149`).

**Agent impact.** Eligibility is now readable and the acquisition path works. Source-verified and probe-confirmed for the purchase/booking path.

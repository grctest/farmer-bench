# Stage 3 — Timed AI (v4, seed 1)

**Works (F-01/F-06 still fixed).** `src/farmbench/engine/labor-system.ts:544` calls `advanceReproductionNight` in the shared Night pass; due protocols resolve on the `breeding.conception` RNG stream (`src/farmbench/core/rng.ts:45`) times protocol efficacy (`advanced-reproduction.ts:190-256`) and write `breeding.status='bred'` on success. Seeded draws are deterministic.

**Still-open (AR-02).** `HEAT_DETECTION.synchronized = 0.95 < observed = 1.0` (`src/farmbench/engine/livestock-ration.ts:384-402`); net ovsynch conception `0.68×0.95×1.05 ≈ 0.678` is below plain observed AI `0.68`, at 32000c vs 3500c. The draw ignores `protocolId`, so efficacy is the only lever.

**Still-open (AR-04, probe-confirmed).** `protocolId:'cosynch'` returned `UNKNOWN_PRODUCT`; only `co_synch` is accepted (`SYNC_PROTOCOLS:23-45`, `isSyncProtocolId:55`, tool schema `registry/advanced-reproduction.ts:27-43`). Docs and tool description say "cosynch".

**Still-open (AR-06).** `advanceReproductionNight` still hardcodes `semenSku:'standard'` (`advanced-reproduction.ts:212`); `scheduleSyncProtocol` accepts only herd/protocol, so premium semen or a sire id cannot be expressed on the assisted path.

**Agent impact.** Timed AI resolves on a real seeded stream but offers no priced advantage over plain AI and rejects its documented protocol name. Source-verified; AR-04 probe-confirmed.

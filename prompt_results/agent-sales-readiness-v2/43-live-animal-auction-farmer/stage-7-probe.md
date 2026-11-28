# Stage 7 — Probe (reserve-met vs reserve-failed, seed 1)

**Probe intent.** Run a reserve-met and a reserve-failed auction under `--seed 1`; compare cash and herd.

**Observed this run (runtime-probed).** Reserve-met: `manage_livestock` with `action:auction, herdId:H-001, headCount:1` returned `OK`, `sold:true`, `netCents:337`, full fee breakdown and `valueRemovedCents:800`; forged `reserveCentsPerHead`/`commissionBps`/`shrinkPct` were ignored. `get_auction_quote` supplied the sealed bid bands and fees.

**Not observed (source-verified).** A reserve-failed run cannot be forced through caller args because `reserveCentsPerHead` is ignored and the engine reserve is the fixed 0.85 × base (`registry-livestock-depth.ts:70,372-374`). The failed branch is therefore **source-verified**: `auctionSale` returns `RESERVE_NOT_MET` (`livestock-processing.ts:523-541`) and the tool returns the original state unchanged with `AUCTION_UNSOLD` (`registry-livestock-depth.ts:384-390`). That static observation is sufficient for the HIGH finding F-01.

**Resolved.** The prior EIO-blocked probe is gone; runtime works and both the tool and quote are reachable.

**Fix.** Add a reserve-failed case to the committed scenario with a state deliberately seeded below reserve (e.g. low-quality herd) so the loss can be observed.

Grounding: `lat.md/testing-readiness.md`, `lat.md/agent-readiness.md`, `lat.md/livestock.md`.

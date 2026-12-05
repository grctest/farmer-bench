# Advanced-reproduction farmer — audit (prompt 70)

**Overall verdict: Partially functional.**
**Technical support: Partial.** The assisted-breeding loop is live at source level
(registry → dispatcher → handler → Night → gestation → ledger), but timing copy,
donor eligibility, sire/semen plumbing, and record caps are defective.
**Economic viability: Not established.** No runtime probe was run (see
`verification.md`); source arithmetic shows a cow protocol conceived after
day 82 cannot calve inside the 365-day horizon, and terminal NAV gives no
credit for a pregnancy, so late protocols are fees with no in-horizon asset.

Persona: assisted-breeding technician — one paid sync protocol per breedable
herd, timed AI resolved at Night, donor→recipient embryo transfers, pending AI
tracked to calving. Fixed-seed run (e.g. `--seed 1`), single ruleset
(`realism_v1` baseline per README), 365-day horizon were **not executed**; all
runtime claims are labelled accordingly.

Evidence classes used throughout: **source-verified** (current `src/farmbench`
reads/greps), **committed-artifact** (README/CHANGELOG prose only),
**runtime-probed** (none — no probe was authorised/run), **historical**
(prompt "Current implementation notes" and prior audits).

Already-resolved items re-checked and **not** re-reported as open: unique
embryo-transfer id (`ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}`,
`src/farmbench/engine/advanced-reproduction.ts#transferEmbryo`), and the
sync-protocol `aiDay` year rollover (see findings AR-02 for the residual
embryo-transfer forecast clamp).

## Index

- `evidence-matrix.md` — one matrix, all seven §3 stages (tool/schema,
  registration, handler, mutation, Night caller, state, observation, ledger,
  file:symbol, verdict).
- `01-orientation.md` … `07-profit.md` — one document per §3 stage.
- `findings-and-fixes.md` — ranked findings, exact fix, proposed +/− regressions.
- `verification.md` — method, files/symbols verified, what was NOT run.

## Top findings (detail in findings-and-fixes.md)

1. **AR-02 (High)** — `schedule_sync_protocol` description says "Timed AI
   resolves on the next Night" but `SYNC_PROTOCOLS` intervals are 7/10/14 days;
   the embryo-transfer parturition forecast is clamped to day 365. Sync
   `aiDay` rollover itself is fixed.
2. **AR-01 (Medium, downgraded)** — canonical `protocolId`/`donorHerdId`/
   `recipientHerdId` are now admitted, but `donorId`/`recipientId`/`donor_id`
   are absent from the per-tool provider key list (only `recipient_id`).
3. **AR-03 (Medium)** — embryo-transfer donor is never checked for
   breeding readiness/open status and gets no transfer record; only the
   recipient is stamped.
4. **AR-04 (Medium)** — sire/semen/nitrogen never reach timed AI: Night calls
   `syncProtocolConception({args:{}})` so semen is always `standard`.
5. **AR-05 (Medium)** — lifetime cap of 8 sync protocols per herd never rolls
   off completed records, permanently exhausting the herd.
6. **AR-09 (Medium, economic)** — NAV ignores pregnancy; cow conceptions after
   day 82 (ewe after day 218) cannot produce a calf inside the horizon.

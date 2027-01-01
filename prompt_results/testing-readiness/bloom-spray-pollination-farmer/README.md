# Testing prompt: The bloom-spray pollination farmer

Audit report for `prompts/testing_prompts/29-bloom-spray-pollination-farmer.md`,
re-derived from current source and a fixed-seed (`--seed 1`) engine probe on
2026-12-29. No live model provider was invoked.

## Verdict (after implementation, 2026-12-30)

**Ready — all findings enforced.** Every check now reaches its documented
consequence:

- a bloom-window spray docks the delivery fee at normal (`grain_fill`)
  settlement (`feeFactor 0.75`, `beekeeperFeeDockShare 0.25`, settled below the
  clean contract);
- honey harvested through `manage_bees action=harvest` carries a resolvable
  apiary origin and sells at any grade (`sell_product` → `OK`);
- the honey grade readout (`apiaryObservationProjection`,
  `manage_bees action=grade`) reports the storage-downgraded effective grade;
- `manage_bees` advertises only contract actions the dispatcher accepts.

F-05 remains an observation about the published internal-only booking-fee model,
not a defect. See [findings-and-fixes.md](findings-and-fixes.md) for per-finding
implementation status and [verification.md](verification.md) for fresh commands.

## Original audit verdict (2026-12-29)

**Not ready — 2 high-severity findings, 1 medium.** The contract, factor,
storage and settlement machinery is real and state-derived, but:

- a bloom-window spray is recorded yet does **not** reduce the payable fee when
  the stand is past flowering on settlement night;
- honey harvested through `manage_bees action=harvest` cannot be sold at any
  grade (`TRACEABILITY_INCOMPLETE`).

## Evidence classes

- `source-verified`: symbol/file/`lat.md` anchor resolved in the current tree.
- `runtime-probed`: observed on a deterministic state built from
  `createRun({ seed: '1' })` and the public engine/tool handlers.

## Check summary

| # | Check | Source | Runtime | Result |
|---|---|---|---|---|
| 1 | Bloom breach records and changes the fee | yes | yes | **Fails** when stand is past flowering at settlement |
| 2 | `POLLINATION_BOOKING_FEE_SHARE` = 0.25 only before delivery | yes | yes | Math correct; paid path only reachable for legacy/foreign contracts |
| 3 | `pollinationFactor` from real colonies at bloom | yes | yes | Pass (0.85 with 0 hives → 1.15 at full coverage, pumpkin) |
| 4 | `advanceHoneyStorage` / `apiaryStorageQuality` grade honey | yes | yes | Downgrade works; grade readout does not surface it |
| 5 | Settlement payable recomputed from breach/delivery/grade | yes | yes | Invariant enforced; breach input gate loses the dock |

### Post-implementation check summary (2026-12-30)

| # | Check | Result |
|---|---|---|
| 1 | Bloom breach records and changes the fee (incl. `grain_fill`) | **Pass** — dock applied |
| 2 | `POLLINATION_BOOKING_FEE_SHARE` = 0.25 only before delivery | **Pass** — 1814 c for one 7257 c hive |
| 3 | `pollinationFactor` from real colonies at bloom | **Pass** |
| 4 | `advanceHoneyStorage` / `apiaryStorageQuality` grade honey + readout | **Pass** — projection/grade report `processing` |
| 5 | Settlement payable recomputed from breach/delivery/grade | **Pass** |

## Report contents

- [verification.md](verification.md)
- [01-bloom-breach.md](01-bloom-breach.md)
- [02-booking-fee-share.md](02-booking-fee-share.md)
- [03-pollination-factor.md](03-pollination-factor.md)
- [04-honey-storage-grade.md](04-honey-storage-grade.md)
- [05-settlement-truth.md](05-settlement-truth.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Probe method

- Seed: `'1'`; catalog loaded via `loadCatalogBundle()`.
- State: `createRun({ seed: '1' })` baseline, then a deterministic pumpkin stand
  and apiary colonies, settled with `createApiarySystem(catalog.apiary).run`.
- Dispatcher gates (`manage_bees`, `sell_product`) were exercised through
  `createSession`/`invokeTool` where the public surface was relevant.
- Probe scripts were run from `/tmp`; their key outputs are quoted in each
  document.

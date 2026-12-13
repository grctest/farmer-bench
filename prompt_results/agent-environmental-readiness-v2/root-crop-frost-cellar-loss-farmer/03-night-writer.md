# Stage 3 - Night writer

Stage question: does the Night tick apply the loss once and regrade the lot, rather than emitting a `ROOT_FROST_EXPOSURE` notice alone?

## What works

- The old notice-only suspicion is resolved in current source: the Night pass mutates lots. For each exposed root lot it reduces `quantity` and `valueCents` by the keep factor, sets the grade through `regradedRootGrade` on the cumulative loss, and raises `storageQuality.storageLossPct` monotonically (`src/farmbench/engine/crop-quality.ts:503-531`).
- The grade ladder is explicit: `US No. 1 -> US No. 2 -> US No. 3 -> sample`, moving two steps at >= 20% cumulative loss and one step at >= 10% (`src/farmbench/engine/application-constraints.ts:1918-1951`).
- It runs after `advanceStoredCropQuality` in the same Night inventory pass (`src/farmbench/engine/agronomy.ts:2148-2164`), so frost loss compounds on the already-aged lot value, and the notice carries the realized loss and minimum temperature (`src/farmbench/engine/crop-quality.ts:505-513`).
- Unit specs pin the writer: an unprotected `warm` clamp loses cwt and posts a notice, a protected clamp and a warm night are unchanged (`tests/unit/entity-readiness/equipment-root-storage-cellar.test.ts:382-415`).

## What is broken or missing for an AI agent

- **A single capped frost night usually cannot regrade.** The per-night loss is capped at 5% (`src/farmbench/engine/crop-quality.ts:476`), while the first grade step needs 10% cumulative storage loss (`src/farmbench/engine/application-constraints.ts:1946`). Since the `frost` event lasts one day, one event alone leaves the grade unchanged unless prior decay already pushed the lot near the threshold (RC-8). The quantity/value shrink is still real, so the lot loses value without a grade change.
- **No once-key on the lot write.** The notice id is deterministic per year/day/lot (`src/farmbench/engine/crop-quality.ts:506`), but the quantity/value/grade write carries no idempotency stamp on the lot. Applying the same Night tick twice to the same state would shrink twice and append a duplicate notice id, which `assertNoticeDedup` would then reject (`src/farmbench/engine/state/invariants-notice-dedup.ts:24-80`; called from `src/farmbench/engine/state/invariants.ts:1299`). No replay path re-applies a completed tick today, so this is a robustness gap rather than a live bug (RC-7).
- **Lots without a storage record are immune.** `applyRootFrostExposure` returns the lot untouched when `storageQuality` is undefined (`src/farmbench/engine/crop-quality.ts:497-500`). Root harvests normally stamp a quality record from `harvestQualityOverlay` (`src/farmbench/engine/crop-quality.ts:920-975`) attached as `storageQuality` at lot creation (`src/farmbench/engine/crop-completion-harvest.ts:1492-1496`, `src/farmbench/engine/harvest.ts:924-926`), but any root weight lot that reaches inventory without one - a purchased or re-lot path - never takes frost loss (RC-6).
- **The notice is not deduplicated across identical nights.** Different nights get different ids, so a multi-night cold spell posts one notice per lot per night; with the bounded observation slice of 100 notices (`src/farmbench/engine/observe-views.ts:31`, `4560-4572`) a large inventory can crowd out other notices. Minor, but worth an aggregate notice per lot per event.

## Verdict

The writer is real, persists a regrade, and is covered by unit specs. The residuals are the 5%-vs-10% regrade gap, the missing once-key and the unrecorded-lot immunity.

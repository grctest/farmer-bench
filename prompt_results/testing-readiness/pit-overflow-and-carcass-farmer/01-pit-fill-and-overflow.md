# Pit fill and overflow charging

Covers `lat.md/environmental-systems.md#Manure storage and valorization` (committed-artifact)
against source (source-verified).

## Fill

`advanceManureStorageNight` (`src/farmbench/engine/manure-storage.ts:559`):

- returns unchanged with no facility;
- derives generation from `manureReconciliation(state).fillKg` (one herd-authoritative pool,
  not a second per-head estimate) and draws today's applications first
  (`appliedTodayKg`);
- distributes the accepted kilograms across facilities in proportion to headroom, so no
  facility exceeds `capacityKg`;
- tracks any unaccepted kilograms as `clampLossKg` and removes them from the pool, so mass
  is neither created nor left unaccounted.

`dailyManureKg` (`:528`) is the read of what the herd produces.

## Overflow charge

Overflow is charged per facility with a persisted `manureOverflowMarks` set:

- a facility at capacity not already marked posts `MANURE_STORAGE_KINDS[kind].overflowFineCents`
  to `fines` and one `MANURE_OVERFLOW` notice with a unique id;
- the mark stays until the level falls below `capacity × (1 − freeboard%)`, so the fine is
  once per trigger, not every Night;
- hauling (`haulManure`, `:747`) lowers the level and can clear the mark.

## Observed outcome

A minimal pit for an oversized herd crosses capacity, posts the fine once, and keeps the
notice. It does not post indefinitely.

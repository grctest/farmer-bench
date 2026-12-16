# Stage 1 - Orientation

## What works (source-verified)

- `get_apiary_quality` reports honey grade, storage state and issues; `manage_bees action=honey_grade` and `action=dry_storage` are routed actions on the single bees tool (`registry-livestock-bees-storage.ts#manageBeesStorage`).
- Observation alerts include honey-lot expiry/settlement notices (`flower-enterprise` shares `recordNightNotice`) and apiary storage issues from `apiaryStorageQuality` (`issues`).
- Residue holds are visible through lot hold stamps (`honeyLotHoldUntilTick`, `lotHoldActive`) and the food-safety status read.
- Ambient weather (humidity/temperature) is available from the forecast and daily record.

## Gaps for an agent

- The stored lot's current grade, loss share and days are readable only through the apiary entry after a storage action; there is no read-only "storage status" that does not regrade.
- The residue hold read is partly broken (stage 5).

## Verdict

**Exposed and functional**, with a mutating read side.

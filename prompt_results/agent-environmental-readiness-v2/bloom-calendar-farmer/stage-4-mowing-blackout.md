# Stage 4 — Mowing blackout

**Question:** does mowing a blooming field actually blackout nectar, or is it cosmetic?

**Source-verified mechanics:**
- Stamp writers: `src/farmbench/tools/registry/field-work.ts:1152-1153` (`manage_field action=cut`, on a field with `pastureAcres > 0` and ≥100 kg standing forage) and `src/farmbench/engine/forage.ts:375-376` (forage cutting) set `field.lastForageCutYearIndex/lastForageCutDay`.
- Reader: `src/farmbench/engine/bees.ts:1069-1077` passes `cutOrdinal = yearIndex*365 + lastForageCutDay` and `clockOrdinal` into `bloomBonusForField`; `apiary-quality.ts:764-775` returns dearth `0.3` for a cut within `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45`, overriding bloom.
- `bees.ts:1083-1086` marks `forageDearth` when `bloomMultiplier <= FORAGE_DEARTH_FLOOR`, and `:1126-1135` drains colony health/population past `FORAGE_DEARTH_GRACE_TICKS = 28`.

**Assessment:** The blackout is a real state-driven nectar and health hit — not cosmetic. **Reachability gap (MEDIUM):** the `cut` action requires `pastureAcres > 0`, so a pure blooming cash crop (e.g. canola with no pasture seam) cannot be mown through the public tool; the blackout is reachable only for dual-purpose/pasture fields, or via the forage-cut engine path. `BLOOM_CROPS` includes potato/cover_mix, but the tool gate is on the pasture seam, not the crop id.

**Fix:** add a `manage_field action=mow_bloom` (or let `terminate`/`mulch` work orders stamp `lastForageCutDay`) so any blooming field can be cut with the documented nectar consequence, and echo `cutBlackoutUntilDay` in the result.

# Stage 1 - Orientation

Does the paddock readout expose parasite load, days grazed and days rested before
allocation?

**Verdict: PARTIAL.** Load, floor, days-to-clean and rest days are exposed. Days grazed is
not tracked at all.

## What is exposed

`src/farmbench/engine/observe-views.ts#paddockCleanReadout` (lines 740-766) publishes per
paddock:

- `parasiteLoad` and `parasiteLoadFloor` (`PARASITE_CLEAN_FLOOR = 0.01`, line 550);
- `daysToClean`, computed as
  `ceil(log(floor / load) / log(PARASITE_DECAY_PER_REST_DAY))`;
- `restDays` and `restDaysRequired` (`PADDOCK_REST_DAYS_REQUIRED = 21`);
- a basis string and `enablingTool: 'manage_livestock action=drench'`.

`rotate_pasture` and `graze_paddock` results also return the post-bout `parasiteLoad`
(`src/farmbench/tools/registry/housing.ts`, lines 747, 786, 953).

## What is missing

- **Days grazed.** `PaddockState` (`src/farmbench/engine/grazing.ts`, lines 40-60) stores
  `restDays` but no graze-day counter; `grazePaddock` resets `restDays` to 0 and adds load,
  discarding how many days the paddock was grazed (GRL-03). The herd carries
  `lastGrazeYearIndex/lastGrazeDay`, but that is one herd's last bout, not the paddock's
  cumulative exposure.
- **Days-to-clean is optimistic.** The readout assumes geometric 0.95-per-rest-day decay,
  but the nightly rest pass does not apply it (see stage 3, GRL-01). After the one-time
  7-day decay on vacate, the displayed days-to-clean keeps falling while the stored load
  does not.
- The readout's enabling tool is `manage_livestock action=drench`, but drench treats the
  herd, not the paddock (GRL-06); the only paddock lever is rest.

## References

- Design intent: `lat.md/livestock-systems.md#Housing and grazing`.
- Source: `src/farmbench/engine/observe-views.ts#paddockCleanReadout`,
  `src/farmbench/engine/grazing.ts#PaddockState`.

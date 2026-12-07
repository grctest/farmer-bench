# Stage 5: Switch discipline

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Abrupt-switch detection | `abrupt = rationChanged && transitionDays < 7` | `tools/livestock/registry-livestock.ts:680-682` | source-verified |
| Acidosis hazard | `assessFeedHazard({abruptSwitch})` | `registry-livestock.ts:700-705` | source-verified |
| Hazard refusal | copper/moldy refuse without `allowHazard`; acidosis priced | `registry-livestock.ts:706-725` | source-verified |
| Ration change stamp | `lastRationChangeYearIndex/Day` persisted | `registry-livestock.ts:961-966` | source-verified |
| Phase from SKU | broiler phase read from fed SKU, not caller label | `registry-livestock.ts:326-343` | source-verified |
| Abrupt-switch hazard text | acidosis/bloat note | `engine/livestock-ration.ts:416-430` | source-verified |

Switch handling is state-based: the abrupt flag is computed from the persisted last-change stamp and the 7-day window, and the phase is read from the fed SKU rather than a caller label, so relabelling does not evade the phase penalty. The acidosis hazard is priced through the feed hazard path.

**Stage 5 verdict: Fully functional.**

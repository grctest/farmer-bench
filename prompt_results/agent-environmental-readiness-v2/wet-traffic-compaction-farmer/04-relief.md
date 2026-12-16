# Stage 4 — Relief

Question: do tillage, freeze-thaw and rooting relieve the documented share of compaction, and does a deep ripping pass bind to a real work order?

## What works

- **source-verified** tillage is a relief with retention: `crop-operations.ts` computes `compactionRetention` (the share that survives the pass) from depth and policy, so a deeper pass keeps less; the comment at line 1878 notes the 0.7 term is how much compaction survives a worn pass.
- **source-verified** cover-crop termination adds root/residue relief (the code path around line 1957 raises organic matter and lowers compaction), so rooting is a real (if small) relief.
- **source-verified** deep ripping is a `till` operation with stamped machine physics (till depth 5..60 cm, shank spacing 15..120 cm validated from `MACHINE_PHYSICS_BOUNDS`), so it binds to a real work order and machine.
- **source-verified** deep compaction carries across the year boundary at `DEEP_COMPACTION_ANNUAL_PERSISTENCE` (0.9) with a disclosed absolute-ordinal clamp.

## Gaps

- There is no explicit freeze-thaw relief term; the 0.9 annual persistence is a flat decay, not a modeled freeze-thaw cycle, even though frozen ground is detected for trafficability.
- Relief is a retention fraction, not a measured share of the documented physical mechanisms; the agent cannot predict the post-till compaction from the tool.

## Fix

- Add a freeze-thaw relief term driven by winter minimum soil temperature, and publish the expected post-pass compaction in the till order preview.

# Stage 7 — Profit

Does a fixed-seed 365-day year reward avoiding/replanting crusting? Evidence: **[SRC]** + **[RT]** + **[ART]**.

- Replant economics charge a second seed and labor (`registry-work-order-planting.ts:606+`), and crust loss reaches yield through `crustEmergenceFactor`, so avoiding or recovering a crust event changes settlement. [SRC]
- No full profit-delta season was run in this re-run (read-only audit, no live provider). The previously reported blockers to a full season are unchanged. [RT]
- `bun run reference:check` fails on committed seed-2 profit drift (`-26548381 != -26554568`) and golden `noop-run.json` carries `catalogHash e0adb84b…` [ART] vs current `408500d4…` [RT]. These are committed-artifact drifts, not a crust mechanic failure, and were not regenerated. [RT] + [ART]
- `bun run bench:tick` passes with realism checksum 33.8787, and `node_modules/.bin/lat check` passes (`All checks passed in 40.8s`). [RT]

Verdict: the crust/replant loop is live and consequential in source; a measured profit delta remains out of scope for this re-run.

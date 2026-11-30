# Stage 5 — Coordination (beekeeper-coordination-bloom-spray farmer)

**Purpose.** Do `notifyPollinators` and notices change the outcome, or are they notice-only no-ops?

## What works

They change the outcome. `notifyPollinators` (`sprayer-hygiene.ts:520-551`) writes a persisted `PollinatorNoticeRecord` (field, apiary, year, day, valid 30 days via `POLLINATOR_NOTICE_VALID_DAYS`). `pollinatorNoticeActive(state, fieldId, clock)` (`:591-607`) is consumed by `createApiarySystem`: at `:995-997` it sets `coordinated`, which suppresses the drift health loss (`:1026-1031`), zeroes `beekeeperFallout.standingHit` (`:1047-1055`) and, at settlement (`:1501-1521,1536`), removes the 25% `feeDockShare`. Downstream, `beekeeperHit` drives neighbour complaints (`bees.ts:1672-1686`) and delivery standing (`:1661-1669`). Runtime probe: uncoordinated `{standingHit:12, feeDockShare:0.25}` vs coordinated `{0,0}`. `source-verified` + `runtime-probed`; `lat.md/compliance-trade.md#Sprayer hygiene and changeover`.

## What is broken / missing

No open finding that it is a no-op — that prior framing is resolved. Residual F36-04 (prerequisite not hinted) and F36-05 (all hives on a field protected equally) apply here.

## How to fix

Apply F36-04/F36-05 from stages 1 and 3.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Notice is state-changing, not a no-op. Works; narrow preconditions. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `certificationLowDriftTicketRecorded`, `PESTICIDE_STORAGE_CENTS_PER_L`. Leading caveat: [Medium] the bee-hazard yield factor is still a flat boolean and notice protection is field-wide.

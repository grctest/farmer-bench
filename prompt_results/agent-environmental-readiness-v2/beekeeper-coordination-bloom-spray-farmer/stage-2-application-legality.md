# Stage 2 — Application legality (beekeeper-coordination-bloom-spray farmer)

**Purpose.** Does the tool actually block or warn on spraying a blooming crop beside hives?

## What works

`pollinatorAllowed(label, {bloomActive, coloniesForaging})` (`engine/application-constraints.ts:269-278`) returns false when a `bloomRestricted` label is applied while bloom is on and colonies are foraging. `assessApplication` refuses with code `POLLINATOR` and an explanatory message (`:440-445`); it shares `driftOffTarget` (`:285-291`, refuses drift toward sensitive when wind ≥ threshold) and `complaintLikely` (`:293-304`). Tool-side spray creation consults the same label checks and `workWindowGate` (`work-windows.ts:209-227`; `tools/registry/field-work.ts:427-430` for closed-window blocks). `source-verified`; `lat.md/compliance-trade.md#Application label checks` and `lat.md/precision-agronomy.md#Pest pressure`.

## What is broken / missing

No open finding. Legality is a real refusal, not a notice.

## How to fix

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: `POLLINATOR` refusal enforced. Works. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `certificationLowDriftTicketRecorded`, `PESTICIDE_STORAGE_CENTS_PER_L`. Leading caveat: [Medium] the bee-hazard yield factor is still a flat boolean and notice protection is field-wide.

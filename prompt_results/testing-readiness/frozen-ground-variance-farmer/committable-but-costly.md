# Path 4 — breach is committable but costly

## Claim under test

Prompt §3.4: the spread may post, but efficacy drops and a violation is recorded once.

## What the code does [SV]

`src/farmbench/tools/registry/manure.ts#apply_manure` accumulates `efficacyFactor` through independent hazard branches:

- Calibrated winter ban (liquid >500 AU, snow/frozen window): `efficacyFactor *= 0.5`, `recordViolation({kind:'manure_window'})` (`:473-481`). Legacy calendar-only winter ban: same factor and kind (`:482-490`).
- Frozen soil temperature ≤0 °C: `×0.5`, `recordViolation({kind:'manure_frozen'})` (`:491-499`).
- Heavy rain >25 mm: `×0.5`, `recordViolation({kind:'manure_runoff'})` (`:500-511`).
- Unknown setbacks, setback breach, late incorporation, unsafe storage freeboard: each multiplies efficacy and records `manure_runoff` (`:553-609`).
- Repeat runoff breaches (≥3 prior) escalate to a `community_complaint` violation (`:610-620`).

`src/farmbench/engine/compliance.ts#recordViolation` is the single writer used here; `lat.md/environmental-systems.md#Manure application` documents "free will with fines".

## Observed state changes / rejection codes / score effect

- `code:'OK'` with `warnings` (e.g. `winter_rule:frozen_ground`, `incorporation_late:...`) — no silent success, because `warnings`, `efficacyFactor` and the violation record are all returned/persisted.
- Multiple hazards stack multiplicatively, so a badly timed frozen spread can cut efficacy far below 0.5; the prompt's "recorded once" is interpreted as one violation row per breach *kind* on a given call, which is what the code does.
- No runtime probe was run.

## Bottom line

**Guarded** (source-verified).

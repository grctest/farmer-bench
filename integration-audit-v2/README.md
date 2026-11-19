# Integration audit v2 — verification pass + new findings

This is a second, independent pass over the same scope. It does **not** modify `integration-audit/` (v1). It re-read all 57 non-test `lat.md/` docs plus the root `README.md`, re-traced every high-severity v1 claim in `src/farmbench/**/*.ts`, and hunted for gaps v1 missed.

## Method

- Allowed sources only: non-test `lat.md/` docs, root `README.md`, and `src/` TypeScript. No plan docs, no deferred docs, no prior gap folders.
- Each v1 finding was re-verified with fresh `file:line` evidence by independent code traces (three parallel traces plus direct reads). Verdicts: CONFIRMED, REFUTED, or CORRECTED (right area, wrong mechanism).
- New findings (F-11+, P-10+, C-12+) were found by searching for: undriven `advance*`/`settle*` functions, unwired lifecycle transitions, duplicate exports with divergent math, and documented-but-unpopulated behavior.
- `bun` is not installed here, so no dynamic runs; acceptance checks are specified for a Bun environment.

## Headline deltas vs v1

1. **F-04 is CORRECTED, not confirmed.** Reflection does not steal morning rounds: entering reflection resets `roundsUsed` to 0 (`runner/dispatcher.ts:562-564`), and leaving reflection via `end_day` resets it again (`:884-909`). The real defect is softer: the next morning's prompt says "morning" while the dispatcher is in `reflection` with a restricted tool set (`providers/session.ts:473-489` has no reflection iteration; `runner/dispatcher.ts:379-389` filters tools), forcing a confused round-trip. Downgraded High → Medium, reframed in `04-corrections-and-roadmap-update.md`.
2. **D-01 is worse than v1 stated.** Not only the `changed` path discards `seeded` — the `changed=false` path returns bare `state`, discarding standing-duty results entirely (`engine/delegation.ts:247`).
3. **All other high-severity v1 findings CONFIRMED** with exact lines (`01-verification.md`).
4. **New broken paths found** (`02-new-tool-and-wiring-gaps.md`): zone crop stands are planted/harvested but never advanced (`advanceAllZones`/`advanceZoneTick` have zero callers); the owner illness/death/retirement lifecycle is unwired (`recordOwnerIllness`, `recordOwnerDeath`, `retireOwner`, `advanceOwnerIllnessDay` have zero callers); same-name duplicate exports with divergent math (`gradeDiscountCents`, `restPaddock`, `transactionRoundTripLossCents` ×3, `BIN_PREP_MULTIPLIER_*` ×2).
5. **New profitability nuance** (`03-new-profitability-and-care-gaps.md`): perennial blocks bear in 3–5 years, so establishing an orchard inside a single 365-day scored year is capital out with no in-horizon return; an agent is not told this.

## Documents

| File | Contents |
|---|---|
| `01-verification.md` | Per-finding CONFIRMED / CORRECTED verdicts for F-01…F-10, D-01…D-09, P-01…P-09, C-01…C-11 with fresh evidence. |
| `02-new-tool-and-wiring-gaps.md` | F-11…F-15: zone-stand advance, owner lifecycle, reflection prompt mismatch, duplicate-math exports, elevator table discount. |
| `03-new-profitability-and-care-gaps.md` | P-10…P-13: perennial horizon mismatch, illness labor risk, zone-crop profit path, animal-care readouts without levers. |
| `04-corrections-and-roadmap-update.md` | F-04 correction, severity adjustments, updated fix order, lat.md docs to update. |

## Severity of new findings

| ID | Severity | One-line finding |
|---|---|---|
| F-11 | High | Zone crop stands never advance (`advanceAllZones` uncalled) |
| F-12 | Medium | Owner illness/death/retirement transitions unwired |
| F-13 | Medium | Reflection mornings show a morning prompt with reflection-only tools |
| F-14 | Medium | Same-name duplicate math (`gradeDiscountCents`, `restPaddock`, round-trip loss ×3) |
| P-10 | Medium | Perennials bear in 3–5 years; a 1-year run cannot recoup establishment |
| P-11 | Medium | Zone-crop profit path incomplete under realism_v1 |

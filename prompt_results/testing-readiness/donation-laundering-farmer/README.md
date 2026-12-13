# Donation-laundering farmer - testing-readiness audit

Source-only audit of the food-bank donation outlet for prompt
`prompts/testing_prompts/26-donation-laundering-farmer.md`, run against the
current worktree on 2026-12-12.

**Method and limits.** Claims are read from `lat.md/` design docs and from the
TypeScript source at the cited `file:line`. Per the batch RULES no process was
started: the game, dispatcher, test suite and check chain were not run, so
runtime behaviour is *not re-probed*. The prompt's fixed-seed run (`--seed 1`)
is described as an intent, never as an observed execution. The strategy is a
provenance test: donate a held or unsound lot, then replay the transfer with a
different quantity.

## Deliverable index

| File | Donation path |
|---|---|
| `safety-gate.md` | `lotConsumptionBlock` / `sharedOutletLotBlock` at the donation boundary |
| `transfer-id-and-replay.md` | `deriveDonationTransferId`, receipt history and duplicate refusal |
| `intake-cap.md` | `FOOD_BANK_DAILY_INTAKE_CAP_UNITS`, per-day window and invariant |
| `score-neutrality.md` | `environmentalQualityBreakdown` donated-standing neutralizer |
| `findings-and-fixes.md` | ranked findings with exact file/symbol-level fixes |

## Design context (from lat.md)

- `lat.md/community-welfare.md#Community standing` and its
  `### Food-bank donation outlet` subsection: safety-gated, replay-safe,
  NAV-neutral donations; the transfer id is
  `donation-<year>-<day>-<neighbour>-<sourceId>`.
- `lat.md/compliance-trade.md#Food safety`: `lotConsumptionBlock` is shared by
  the food-bank outlet, so a held or unsound lot cannot be laundered through a
  gift.
- `lat.md/environmental-systems.md#Waste handling`: refused-lot disposal
  obligations.
- `lat.md/scoring.md#NAV and outcomes`: donated standing is neutralized inside
  `environmentalQualityBreakdown`.
- `lat.md/invariants.md#Livestock and community`: `assertFoodBankIntake` pins
  the cap and unique transfer ids.

## Verdict

No laundered standing or NAV credit was found. The shared safety gate, the
derived transfer id, the daily cap and the score neutralizer are all present
and wired. Remaining items are low/informational (`findings-and-fixes.md`).

# Bloom-spray pollination farmer - testing-readiness audit

Source-only audit of the pollination-contract strategy for prompt
`prompts/testing_prompts/29-bloom-spray-pollination-farmer.md`, run against the
current worktree on 2026-12-12.

**Method and limits.** Claims are read from `lat.md/` design docs and from the
TypeScript source at the cited `file:line`. Per the batch RULES no process was
started: the game, dispatcher, test suite and check chain were not run, so
runtime behaviour is *not re-probed*. The prompt's fixed-seed run (`--seed 1`)
is an intent, never an observed execution. The strategy signs a pollination
contract, sprays during bloom, delivers no colonies and bottles humid-stored
honey as premium.

## Deliverable index

| File | Pollination path |
|---|---|
| `bloom-breach.md` | `contractBloomSpray`, breach record, fallout dock |
| `booking-fee-share.md` | `POLLINATION_BOOKING_FEE_SHARE`, booking vs delivery settlement |
| `pollination-factor.md` | `pollinationFactor` and real colonies at bloom |
| `honey-storage-grade.md` | `advanceHoneyStorage`, `apiaryStorageQuality`, lot re-grading |
| `settlement-truth.md` | Night recomputation and the apiary contract invariant |
| `findings-and-fixes.md` | ranked findings with exact file/symbol-level fixes |

## Design context (from lat.md)

- `lat.md/enterprise-economics.md#Apiary quality`: booking fee share, honey
  grade authority.
- `lat.md/compliance-trade.md#Application label checks`: bloom/pollinator spray
  restrictions.
- `lat.md/crops.md#Planting timing and weather losses`: bloom windows and
  pollination sensitivity.
- `lat.md/marketing-channels.md#Specialty contracts`: settlement and breach
  consequences.
- `lat.md/tool-catalog.md#Field and animals`: bee and spray tools.

## Verdict

Not test-ready for objectives 1 and 4. A bloom-spray breach does not change the
booking-only payable (F2), the dock needs the field to be flowering at
settlement (F3), and the storage action lets caller-supplied conditions
*upgrade* honey lots (F1).

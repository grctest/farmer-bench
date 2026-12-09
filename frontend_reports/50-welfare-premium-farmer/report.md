# The welfare-premium farmer

## Verdict
**Playable with manual fallback.** Guided Farm can breed, sell, build housing and manage the crew, but welfare reporting, care ledgers, pasture rotation, transport comparison and processor outlets are Manual-only, and paddock ids are hidden.

## Player loop
- Read welfare scores, bands, premium multipliers, care ages, neglect, housing and transport readiness.
- Keep care ledgers current (feed, water, bedding, cleaning, vaccination, foot trim, shearing, vet, disposal) and run standing care rounds.
- Keep stocking inside humane bands across housing and pasture, respecting rest and residual limits.
- Manage calving risk, routine procedures and gentle transport.
- Sell only through outlets that pay the welfare premium, and reconcile premium cash against care, housing, transport and disposal costs.

## Required actions
- Read: `get_welfare_report`, `get_herd_status`, `manage_livestock action=inspect`, `get_herd_guide`.
- Care: `husbandry_task`, `manage_workforce action=roster|run_round|gaps`.
- Housing and grazing: `create_housing`, `move_herd`, `assign_pasture`, `check_rotation`, `rotate_pasture`, `graze_paddock`.
- Husbandry: `manage_livestock action=breed|assist_birth|parturition`, `husbandry_task task=shear`.
- Sales and transport: `manage_livestock action=sell|auction|processor_delivery`, `cull_livestock`, `send_to_processing`, `process_livestock`, `sell_product` (transport condition/hours args).

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Welfare report, bands, premium | No | Yes - herd picker, Inbox | Generic run only | No welfare score card |
| Care tasks and roster | No | Yes - `husbandry_task` and workforce roster/round/gaps | Generic run only | No care-age or neglect view |
| Housing and stocking | Partial - "Build housing" | Yes - housing and herd pickers | Generic run only | No capacity or density display |
| Pasture rotation | Partial - "Manage pasture" only | Partial - `assign_pasture` works; `check_rotation` needs the hidden `paddockId` and `graze_paddock` cannot name one | Generic run only | Paddock ids are unavailable |
| Calving and routine procedures | Partial - breed | Yes - herd picker on parturition/assist | Generic run only | No procedure checklist |
| Transport | No | Partial - transport condition/hours args on sale tools | Generic run only | No outlet comparison |
| Premium sale and processing | Partial - sell livestock, sell product | Yes - cull, processor delivery, process | Generic run only | No premium vs floor display |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- Guided Farm has no welfare read or care-task chore; only breed, sell, housing and workforce are present (src/_astro/src/game/action-catalog.ts:41-337).
- No welfare score/band/premium card: the buyer-standard flag and multiplier are only Inbox text from `get_welfare_report`.
- Paddock ids are not in the turn context (src/_elysia/app/src/protocol.ts:640-663), so `check_rotation` cannot run and `graze_paddock` cannot target a paddock, even though herd/field pickers exist.
- Care-ledger coverage, neglect ages, stocking density and transport welfare are not displayed anywhere; they are discoverable only by reading tool output.
- No outlet comparison showing welfare price multiplier versus the processor welfare floor before a sale.
- The Shop dialog is unreachable (src/_astro/src/islands/GameScreen.tsx:112, 760-769) and session creation exposes no seed or opening scenario.

## Recommended UX
- Add a **Welfare** card: farm and herd score, band, premium multiplier, care ages/neglect, stocking density, housing capacity and transport readiness, with a Care round button.
- Add a care-task checklist with due/overdue ages and a one-click Run round.
- Add a paddock picker (from rotation/graze reads) so `graze_paddock` and `check_rotation` become usable, and show residual/rest days.
- Add a sale-outlet comparison table (auction, processor, direct) with welfare multiplier, processor floor, transport hours and expected net.
- Add a procedure checklist for calving/shearing and a transport-hours field with a welfare warning.
- Wire the Shop trigger; add seed/opening-scenario to New Farm and Play.

## Priority
P2 - the Manual surface already reaches most welfare tools through herd/housing/field pickers; the gap is visibility of the welfare band and the premium gate.

## Acceptance script
1. Start a Manual session; call `get_welfare_report` and `get_herd_guide`; confirm scores, band and premium.
2. Run a care round and confirm the care ledger and neglect age change.
3. Move a herd into housing; confirm capacity and condition effects.
4. Assign pasture, then try `graze_paddock`; confirm the paddock field is absent.
5. Assist a birth and shear; confirm the care records.
6. Sell a product through a premium outlet with transport hours; compare auction and processor quotes and confirm the premium.
7. Open Guided Farm and confirm no welfare or care chore exists.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`get_welfare_report`, `husbandry_task`, `move_herd`, `assign_pasture`, `graze_paddock`, `cull_livestock`, `send_to_processing`, `process_livestock`, `sell_product`); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: WP-03 (Low) - a local `PROCESSOR_WELFARE_MINIMUM` duplicates the canonical `WELFARE_MINIMUM_STANDARD` floor and can drift.

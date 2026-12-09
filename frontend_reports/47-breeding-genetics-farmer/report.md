# The breeding and genetics farmer

## Verdict
**Playable with manual fallback.** Guided Farm can breed, check and sell a herd, but genetics, mating plans, pregnancy checks, parturition, synchronisation and embryo transfer are Manual-only, and embryo transfer is blocked because donor/recipient ids are hidden.

## Player loop
- Read EPDs, pedigree depth, selection goals, inbreeding and breeding state; page through the genetics ledger.
- Rank candidate parents by selection index under an inbreeding ceiling.
- Book breeding windows (natural or AI), run pregnancy checks, and manage parturition.
- Lift genetic gain with synchronisation, timed AI and embryo transfer.
- Cull and replace on genetic value, sell through the right outlet, and carry offspring genetics forward.

## Required actions
- Read: `get_genetics`, `get_herd_status`, `get_advanced_reproduction_status`.
- Mate selection: `manage_livestock action=genetics|mating_plan`.
- Breeding: `manage_livestock action=breed method=natural|ai`, `action=pregnancy_check`, `action=parturition`.
- Assisted reproduction: `schedule_sync_protocol`, `transfer_embryo`.
- Culling: `manage_livestock action=sell|auction`, `send_to_processing`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Genetics, pedigree, EPD read | No | Yes - herd picker; animal ids are hidden | Generic run only | No genetics ledger view |
| Mating plan | No | Yes - herd picker; recommendations are read-only | Generic run only | No index/inbreeding table |
| Breed natural or AI | Yes - "Breed a herd" | Yes | Generic run only | No heat window or breeding calendar |
| Pregnancy check and parturition | No | Yes - herd picker | Generic run only | No due list or calving alerts view |
| Sync protocol | No | Partial - the primary herd field works; donor/recipient herd, animal and protocol ids are hidden | Generic run only | Cannot name donor animals |
| Embryo transfer | No | Blocked - donor/recipient ids are hidden | Generic run only | Handler cannot be given the animals |
| Cull, auction, processing | Partial - sell livestock | Yes | Generic run only | Auction and processor only in Manual |
| Advance the clock | Yes | Yes | Yes - the runner advances automatically | None |

## Critical gaps
- Guided Farm covers only generic herd chores (breed, status, diagnostic, buy/sell); it has no genetics, mating-plan, pregnancy-check, parturition, sync or embryo action (src/_astro/src/game/action-catalog.ts:41-337).
- Animal-level ids are not in the turn context (src/_elysia/app/src/protocol.ts:640-663) and entity pickers stop at herd (src/_astro/src/islands/PlayScreen.tsx:239-274), so `transfer_embryo` (donor/recipient) and animal-specific AI cannot be completed.
- No genetics ledger or pedigree browser: EPDs, selection index and inbreeding only appear as Inbox text, and the ledger is capped/paged with no UI pager.
- No breeding calendar: heat windows, pending AI, gestation due dates and calving alerts are not shown together.
- The Shop dialog is unreachable (src/_astro/src/islands/GameScreen.tsx:112, 760-769), so semen/tank purchases have no guided flow.
- Session creation exposes no seed or opening scenario.

## Recommended UX
- Add a **Genetics** card: EPD table, selection index, inbreeding %, recommended pairings and a Mate button that opens the breed dialog prefilled.
- Add a breeding calendar with heat windows, pending AI, pregnancy checks and gestation due dates, plus a parturition action when due.
- Add a sync/ET wizard with donor, recipient, protocol and semen pickers fed by `get_genetics` and `get_advanced_reproduction_status`.
- Add a paged genetics ledger with stable animal/parent ids and a search box.
- Add animal ids to the turn-context entity options.
- Wire the Shop trigger; add seed/opening-scenario to New Farm and Play.

## Priority
P2 - most breeding actions already work through the herd picker; the missing pieces are the genetics decision view and animal-level assisted reproduction.

## Acceptance script
1. Start a Manual session; call `get_genetics` and `get_advanced_reproduction_status`.
2. Run a mating plan and confirm the recommended pairs and inbreeding values in the Inbox.
3. Breed a herd by AI; advance and run a pregnancy check.
4. Schedule a sync protocol using the herd picker.
5. Try `transfer_embryo`: confirm donor/recipient fields are absent.
6. Advance gestation to parturition; confirm the offspring and the genetics record.
7. Cull an animal through sale and confirm proceeds and NAV.

## Core dependencies (out of scope)
- Every required tool exists in the registry (`get_genetics`, `manage_livestock`, `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`, sale/processing paths); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: BG-16 (Low) - `advancedReproductionAlerts` emits timed-AI events without `enablingTool`.

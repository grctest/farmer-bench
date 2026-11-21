# Stage 3 — Arrival control

**Intended behavior.** `lat.md/livestock-systems#Welfare and husbandry` states that `arrivalStandstill` blocks quick resale; `lat.md/livestock-systems#Movement, processing, and reportables` says `appendHerdMovement` logs movements under `HERD_MOVEMENT_CAP` and `issueMovementCertificate` blocks moves under standstill; `lat.md/tool-catalog#Field and animals` notes livestock mutation tools appear once a herd exists.

**What works now.**

- `buy_livestock` is live and creates a real arrival: seed-1 `buy_livestock species=sheep head=10` created H-002 with `head: 10`, `valueCents: 250000`, cost 250,000 cents, and a `purchase` movement `{ id: 'MV-H-002-1', kind: 'purchase', head: 10, yearIndex: 0, day: 1 }` (`src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock`).
- `arrivalStandstill` genuinely reads that purchase history and returns `STANDSTILL_BLOCK` for six days (`src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill:856-897`); seed-1 `manage_livestock action=sell` on H-002 the same day returned `STANDSTILL_BLOCK, daysRemaining: 6`.
- `issueMovementCertificate` enforces head/cap and standstill, appends a bounded movement record with a certificate id, and exposes `movementReport`/`movementPage` reads (`src/farmbench/engine/livestock-movements.ts#issueMovementCertificate:136-234`, `#HERD_MOVEMENT_CAP`, `#movementPage`). Under a self-reported standstill, seed-1 `manage_livestock action=movement` returned `STANDSTILL_BLOCK` and no movement was appended (verified `get_livestock_movements` total 0).
- Premises identity is settable through `manage_livestock action=set_premises` and stamped onto the movement record (`src/farmbench/tools/livestock/registry-livestock-followups.ts#premisesFollowup`, `#movementFollowup:180-194`).

**What is broken or missing now.**

- The six-day arrival gate is **enforced on only one sale path**. `cull_livestock` sold 2 head of the day-0 purchased H-002 at 25,408 cents/head with no arrival check (verified), because `src/farmbench/tools/registry/animal-care.ts` applies only `saleGateForHerd` (withdrawal) at `:627-635`; `sell_product` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:364-374`) and `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1398-1408`) check quarantine but not arrival. Only `sellLivestock` at `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock:1248-1262` calls `arrivalStandstill` (BIOS-3).
- The certificate and destination arguments are handler-visible but **not provider-expressible**: `src/farmbench/tools/input-schema-fallbacks.json#tools.manage_livestock` omits `certificateId`, `toPremisesId`, `unreported`, and `standstillDays`, and `src/farmbench/providers/prompt.ts:128` lists only `['action','herd_id']`. A native tool caller therefore cannot send a certificate id or destination premises without guessing keys (BIOS-5).
- `buy_livestock`'s generated schema is the generic fallback key set; `species` and `head` are present via `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), but the tool description does not mention the resulting arrival standstill (`src/farmbench/tools/livestock/livestock.ts:30-32`).

**Exact fixes.**

1. Add a single shared gate helper (quarantine + arrival + withdrawal) and call it from all four sale paths: `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:627`), `process_livestock` (`:826`), `sell_product` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:364`), and `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1398`). Use `arrivalStandstill(herd.movements, state.clock.yearIndex * 365 + state.clock.day)` exactly as in `sellLivestock`.
2. Add `certificateId`, `toPremisesId`, `counterpartyId`, `unreported`, `standstillDays`, `pathogen`, `indemnityRate` to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` in `src/farmbench/tools/input-schema-fallbacks.ts` (and regenerate `input-schema-fallbacks.json`), and extend `CORE_TOOL_ARGUMENTS.manage_livestock` in `src/farmbench/providers/prompt.ts:128`.
3. State the six-day arrival block in the `buy_livestock` tool description (`src/farmbench/tools/livestock/livestock.ts:30-32`) so an agent plans resale timing before buying.

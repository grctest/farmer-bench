# Stage 6 - Appeal gate

Status: **PARTIAL**. The evidence gate is real and fails closed, but the appeal only addresses a
persisted-list blacklist, always grants once evidence exists, and restores neither cash nor the
full standing hit.

## What the docs say

- `lat.md/marketing-channels.md` - "Appeals are gated by `appealEvidenceSatisfied` and restore the
  priced hit through `restoreDefaultReputation`."
- `lat.md/community-welfare.md#Counterparty reputation` - a blacklisted buyer is refused
  structurally with `appeal_contract_default` as the enabling tool for a listed buyer.

## What the code does (live path)

- Tool: `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, entry
  `appeal_contract_default` at order 79 (`:266-438`), phase `M/A/E`, registered through the
  markets domain in `src/farmbench/tools/registry.ts#TOOL_REGISTRY`.
- Required arguments come from `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:551-554`):
  `buyer|buyerId` plus one of `evidence|evidenceType|notes|reason`.
- Guards, in order:
  1. buyer must be in `marketSalePaths.blacklistedBuyers` (`market-channels.ts:286-295`);
  2. `appealEvidenceSatisfied` (`marketing-contracts.ts:174-189`) - evidence text plus at least
     one of: **any** `buyer_default:` marker in `programsState.applications`, a
     `safety_inspection_done:` marker/notice, or a filed force majeure whose zero ticks cover its
     window;
  3. cash >= 25,000c hard-coded fee (`:308-318`).
- Effect: posts a 25,000c marketing/cash fee (`:339-355`), +10 `counterpartyStanding`
  (`:356-359`), removes the buyer from the list (`:360-364`), clears that buyer's
  `buyer_default:` markers (`:369-376` -> `marketing-contracts.ts#clearBuyerDefaultMarkers`
  `:308-320`), then `restoreDefaultReputation` (+30 reputation, one `defaults` decrement,
  `marketing-contracts.ts:195-225`) and `clearReputationViolations` (`market-channels.ts:127-139`).
- `const granted = true` (`:333`); the seeded `draw` (`:319-332`) is only echoed as
  `reviewDraw`.

## Runtime evidence (seed 1)

- `/tmp/opencode/probe-default-appeal.ts`, appeal after the haircut: `OK`, fee 25,000,
  `granted: true`, blacklist `[]`, standing 45 -> 55, reputation 25 -> 55, defaults 1 -> 0,
  markers `[]`; cash -25,000 on top of the 15,000 haircut.
- Same probe, an appeal for a second buyer (`probe_elevator_2`) citing only `C-PROBE1`'s marker
  (another buyer's contract): `OK`, `granted: true` - the evidence check is global, not
  buyer-scoped.
- `/tmp/opencode/probe-default-appeal-2.ts`, a buyer blacklisted by score band (score 10, no list
  entry): `buyerStandingBlock` returns `{ code: 'BUYER_SUSPENDED', enablingTool: 'get_market_standing' }`
  and the appeal returns `VALIDATION_ERROR { reason: 'buyer is not blacklisted' }`.
- An appeal with no evidence key at all is rejected at the boundary by
  `validateToolArgs` (`VALIDATION_ERROR`, missing evidence alternatives) before the handler.

## What works

- The tool is exposed, phase-gated, charges a real fee, clears the persisted blacklist and the
  buyer's markers, and moves persisted standing/reputation.
- It refuses a non-listed buyer and un-corrobated evidence (`APPEAL_DENIED` at
  `:296-307` when an evidence string is supplied but no state corroborates it).

## What is broken or missing

- Evidence is not scoped to the appealed buyer: any historical `buyer_default:` marker opens
  every appeal.
- The outcome is not a decision: `granted` is a literal, and `reviewDraw` is published but unused.
- +10 standing does not restore the 25-point default hit; +30 reputation can over-restore a
  25-point hit. Cash is never restored.
- The list entry is removed but `marketSalePaths.defaults` is not decremented, and the
  score-band blacklist (`blacklistCause: 'band'`) is unappealable - the enabling tool points at
  the read-only `get_market_standing`.
- The tool has no availability gate, so it is advertised even with no blacklist.

## Fix

- Scope evidence to the buyer's own contracts (`clearBuyerDefaultMarkers`-style lookup).
- Record the applied standing/reputation hit on the default and restore exactly that, or state
  the penalty is permanent and drop the restoration claims from the notice.
- Accept band-caused appeals (or add a score-recovery action) and point the block at it.
- Derive `granted` from evidence (and optionally the draw), or delete `reviewDraw`.
- Gate the tool on the presence of a blacklist.

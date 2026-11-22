# Stage 5 — Coordination

This is the central failure of the lens. Notifying pollinators **does not change the outcome**. `notifyPollinators` appends a bounded notice record with zero cost; `pollinatorNoticeActive` is read only to populate a boolean in the spray work-order response; and `beekeeperFallout` is invoked with `coordinated: false` hardcoded, so the notice can never reduce the standing hit or the (already dead) fee dock. Coordination is a bookkeeping flag, not a decision that changes spray timing, exposure, honey or standing.

## What works

- The action is exposed and reachable: `manage_sprayer` is registered (`src/farmbench/tools/registry/sprayer-hygiene.ts:23-146`) with `action: 'notify'`, taking `fieldId`, `apiaryId` (aliases `apiary_id`, `siteId`) at `:115-128`; it is phase-gated `M/A/E` (`:31`). [[lat.md/compliance-trade#Sprayer hygiene and changeover]]
- `notifyPollinators` (`src/farmbench/engine/sprayer-hygiene.ts:383-413`) performs real validation and a real state write: it rejects `NOT_FOUND` if no hygiene seam, `UNKNOWN_FIELD` for a bad field, and `RECORD_CAP_EXCEEDED` at `MAX_POLLINATOR_NOTICES`; on success it appends a `PollinatorNoticeRecord` with id `POLL-<year>-<day>-<fieldId>-<n>` to `hygiene.notices` (`:397-412`). A registered sprayer is required first (`hygieneFor`, with `enablingTool: 'manage_sprayer register'` at `registry/sprayer-hygiene.ts:141-143`). [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- `pollinatorNoticeActive` (`sprayer-hygiene.ts:453-469`) correctly evaluates notice freshness within `POLLINATOR_NOTICE_VALID_DAYS` for a field/year, and `createSprayWorkOrder` surfaces it as `data.pollinatorNoticeActive` (`registry-work-orders.ts:1170`). So the agent can at least read back that a notice was recorded.
- The arguments are expressible through the generated schema: `input-schema-fallbacks.json` `tools.manage_sprayer` includes `action`, `fieldId`, `field_id`, `apiaryId`, `apiary_id`, `machineId`. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **`notifyPollinators` is notice-only.** Its only state effect is `notices: [...current.notices, record]` (`sprayer-hygiene.ts:405-412`); `data.costCents: 0`. It does not change spray status, timing, product, rate, buffer, exposure probability or any colony field. Grep of the callers shows `notifyPollinators` is called only by the `manage_sprayer` tool (`registry/sprayer-hygiene.ts:10,123`) and `pollinatorNoticeActive` only by `registry-work-orders.ts:35,1170`.
- **`coordinated: false` is hardcoded.** The apiary tick calls:
  `beekeeperFallout({ hivesAdjacent: true, bloomSpray: inNectarSeason, coordinated: false })` (`bees.ts:771-775`). It never reads `pollinatorNoticeActive` or the hygiene notices, so a notified spray is punished exactly like an unnotified one — the same 12-point standing hit.
- **Notice status never reaches the hazard.** `createApiarySystem`'s drift branch (`:688-707`) checks only placement, active spray orders and the RNG; it does not look at notices. The `pollinatorNoticeActive` flag is response-only, not persisted on the work order effect in a form the apiary tick consumes.
- **`feeDockShare` is dead.** `beekeeperFallout` returns `feeDockShare: 0.25` on an uncoordinated bloom spray (`apiary-quality.ts:577-582`), but the pollination contract settlement (`:991-1019`) never reads it — the contract pays full `feeCentsPerHive * fulfilledColonies` (or the 0.25 booking-fee share) regardless of coordination. So the documented "docked off the pollination fee" ([lat.md/compliance-trade#Sprayer hygiene and changeover]) does not happen.
- **No enabling signal.** The `spray_field` tool (`registry/field-work.ts:175-188`) does not require or even suggest `manage_sprayer notify` before creating a bloom spray, and there is no domain rejection that tells the agent "notify first". A notification is optional bookkeeping the agent has no reason to discover. [[lat.md/tool-domains#Tool domains#Work-order tools]]

## How to fix

- Wire the notice into the hazard: in `createApiarySystem` (`bees.ts:688-777`), call `pollinatorNoticeActive(state, sprayedFieldId, completedClock)` and replace `coordinated: false` with that boolean; when true, zero the `beekeeperHit` and scale/stop the drift health loss (e.g. a dawn-notified least-toxic pass). Persist the notice reference on the spray work order effect so the tick can find the right field.
- Make `notifyPollinators` change the schedule, not just a ledger: set a `sprayNotifiedAtTick`/`coordinationWindow` on the field or work order that `createSprayWorkOrder` honours (delay the pass outside bloom/foraging, or require an explicit `sprayNowOverride`). Return `enablingTool: 'manage_sprayer notify'` on a bloom-spray warning.
- Apply `feeDockShare` in `pollination settlement` (`bees.ts:991-1019`): when the fallout says coordination was skipped, multiply `settlementCents` by `1 - feeDockShare`, and persist a reconciliation note.
- Add a pre-spray `enablingTool` and an alert with notification status (stage 1), and add a seeded counterfactual test: same seed, same spray schedule, notified vs not-notified — the notified arm must show higher colony health, higher beekeeper standing and higher NAV.

## Evidence

Source-verified: `sprayer-hygiene.ts:10,123,383-413,453-469`; `registry/sprayer-hygiene.ts:23-146`; `registry-work-orders.ts:35,1170`; `bees.ts:688-777,991-1019`; `apiary-quality.ts:572-589`; `registry/field-work.ts:175-188`; `input-schema-fallbacks.json` (`tools.manage_sprayer`). Runtime probe unavailable (environment EIO), see folder README.

# Stage 5 - Coordination

## What works (source-verified)

- `notifyPollinators(state, fieldId, apiaryId, clock)` via `manage_sprayer action=notify` appends a persisted `PollinatorNoticeRecord` (id `POLL-<year>-<day>-<field>-<n>`, capped at `MAX_POLLINATOR_NOTICES`).
- `pollinatorNoticeActive(state, fieldId, clock)` is read by the colony tick (line 1205) and by the spray booking result (registry-work-orders.ts line 2156); a valid notice makes `coordinated` true, which suppresses the drift health loss and the beekeeper fallout.
- The notice is valid for `POLLINATOR_NOTICE_VALID_DAYS` on the same field/year.

## Gaps for an agent

- The notice is **free** (`costCents: 0`), requires no dawn timing, least-toxic product choice or hive relocation - the coordination that the fallout note describes ("dawn timing, least-toxic choice, warning given") is not actually required, only the notice record (Medium).
- Protection is field-wide: any hive linked to the field is shielded, whether or not the beekeeper was actually involved (Medium - the prompt's caveat).
- There is no acknowledgement or response from a beekeeper, and no standing credit for coordinating.

## Fix

Price and condition the notice: charge a small coordination cost, require the spray to occur in a low-drift window, and scope protection to the hives named in the notice.

## Verdict

**Functional, not notice-only** - but weaker than the model it claims.

# Gate roll-up — Executed (superseded index)

Refreshed from the prior packet. Authoritative detail: [05-assignment-and-delegation.md](05-assignment-and-delegation.md), [06-equity-patronage-settlement.md](06-equity-patronage-settlement.md), [13-event-durability.md](13-event-durability.md).

**Result: Pass (structure).** The dispatcher (`invokeToolCore`) validates shape, normalizes alias keys via `normalizeToolArgKeys`, checks phase/availability/idempotency/result codes, invokes the handler, requires `assertStateInvariants`/`assertNoCatalogReferences` before committing, and returns non-destructive rejection envelopes with `stateHashBefore` when nothing moved. Co-op handlers mutate real state synchronously. Night wiring is live: `lending-night.ts#settlementSweepsNight` calls the call/default/failure chain in fixed order, and `transfers-night.ts#patronageNight` runs on day 365.

Caveats: the day-365 patronage pass is a bookkeeping no-op in the reachable path (COOP-N1, Low); the cap-reached notice's enabling tool is stale after the same Night's default (COOP-L3, Low); the co-op receipt id is not persisted as a once-key (COOP-M2, Low).

Evidence class: source-verified. Runtime not re-probed (no dispatcher probe authorized).

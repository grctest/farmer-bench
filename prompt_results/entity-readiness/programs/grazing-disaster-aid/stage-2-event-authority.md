# Stage 2: Event authority

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Event id comes from the state's persisted event list | `disaster-aid.ts:103`, `:128-151` |
| Reachable | Event must cover the loss day | `disaster-aid.ts:384-392` |
| Executed | `FORAGE_DISASTER_EVENTS` membership is checked in `eventCoversLossDay` | `disaster-aid.ts:13-20`, `:140-143` |
| Effective | Non-forage events return `UNLINKED_EVENT` | `disaster-aid.ts:384-392` |
| Observable | `UNLINKED_EVENT` names `get_disaster_aid_status` | `logistics.ts:2237-2244` |
| Settled | No payment on refusal | same |
| Repeatable | Event is year-scoped | `disaster-aid.ts:134-137` |

## Trace and notes

- **F-01 (Medium):** `FORAGE_DISASTER_EVENTS` is shared by feed and grazing aid, and nothing distinguishes which kind an event supports. A drought event can be claimed once as feed aid and again as grazing aid because the dedupe key includes `kind` (`disaster-aid.ts:250-255`). The prompt's "aid-event allowlist gap".
- The event's `startTick`/`expiresAtTick` window is converted to the loss day's phase window (`disaster-aid.ts:144-150`), so a loss day outside the event window is refused.

Findings: F-01.

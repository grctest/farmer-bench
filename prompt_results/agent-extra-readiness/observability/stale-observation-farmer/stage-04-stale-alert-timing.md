# Stage 4 — Stale alert timing

**Claim under test:** confirm `imageryAlerts` fires only after expiry, not before or only at expiry.

**Source-verified.** `src/farmbench/engine/imagery.ts#imageryAlerts` (lines 356–372) filters `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` where `IMAGERY_EXPIRY_WARNING_DAYS = 2` (line 82). The `days <= 2` branch includes days 2, 1, 0 (fresh-but-near-expiry) as well as all negative (stale) days. Severity is `medium` before/on expiry and `low` once stale. This **contradicts the suspected seam** — alerts deliberately start before expiry, as `lat.md/crops.md#Precision imagery and decision support` line 93 states ("Alerts fire from `IMAGERY_EXPIRY_WARNING_DAYS` (2) days before expiry so the reading can be refreshed").

**Runtime-probed (`seed:'1'`, day 8):**
| `validUntilDay` | daysToExpiry | fresh | alert message | severity |
|---|---|---|---|---|
| 20 | +12 | true | *(none)* | — |
| 10 | +2 | true | "expires in 2 day(s)" | medium |
| 7 | −1 | false | "is stale" | low |
| 6 / 5 / 3 | −2 / −3 / −5 | false | "is stale" | low |

Pre-expiry firing is confirmed. Caveat: stale alerts persist indefinitely at `low` severity (no escalation for a long-lapsed reading). F2 (Low).

**Verdict:** PASS — suspected "after-expiry-only" seam is disproved by source and probe.

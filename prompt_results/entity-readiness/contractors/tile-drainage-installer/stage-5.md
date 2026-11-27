# Stage 5 — Pricing, rate curves and reputation

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| `12000 × (1+1.5×share²)` capped 2.5× (30000¢/acre) | `contractor-capacity.ts:64`; `commercial-helpers.ts:16-29` | source-verified | Curve exists in the model but **not used for tiling** |
| Real tiling charge | `machinery.ts:479-481,2310-2314,2340-2343,2498-2501`; `tile-drainage.ts:68-73,141-150` | source-verified | `95000¢/acre` fixed |
| Reputation `0.8+score/250`, capacity only | `contractor-capacity.ts:483-498`; `machinery.ts:513-521` | source-verified | Present |

## Trace
`publishedRatePerAcreCents` returns `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)` for `service==='tiling'` before consulting the curve (`machinery.ts:479-481`). `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre = 95000` (`tile-drainage.ts:68-73`), so every tiling hire is charged `95000¢/acre` — roughly 3× the advertised 30000¢ ceiling and 8× the 12000¢ base — independent of booked share and week. `BASE_RATE_CENTS.tiling`/`PEAK_WEEK.tiling` still influence capacity quotes (`contractorWeekQuote`), so the published `quotedRateCents` for tiling in `get_contractor_market` also uses the fixed cost (`machinery.ts:550-554`). Reputation adjusts only capacity and is physically capped (`contractor-capacity.ts:369-380`), so overpaying cannot buy crews or mint cash (TD-01, High).

## Verdict
**Not functional as advertised** — the advertised rate curve is dead; a fixed 95000¢/acre authority governs.

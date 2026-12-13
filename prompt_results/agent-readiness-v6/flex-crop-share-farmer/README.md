# Flex and crop-share lease farmer - agent-readiness audit

Persona: a lease-terms tactician whose edge is the contract - fixed, flex and 50/50 crop-share terms, notice timing, renewals, share settlement, and acre/AUM pasture leases.

- Ruleset: `realism_v1`; horizon 365 days / 1,460 ticks; opening scenario canonical `standard` (10,000,000 cents cash, one 40-acre starting lease, opening layer herd `H-001`).
- Seed: none fixed - no runtime probe was run. Claims are **source-verified** unless marked; runtime behaviour **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: all lease tools are registered, validated and persisted; notices, renewal, crop-share and flex settlement run on the Night passes. Two material gaps remain: a lease created after an installment day never pays that installment (FL-1, economically exploitable), and renegotiation has no per-lease/year guard (FL-2).
- Economic viability: **not established** - no fixed-seed 365-day run. Source arithmetic shows the tenant can avoid half or more of the first year's rent by leasing after day 1, which is an exploit, not a viable strategy.

## Document index

| Document | Stage |
| --- | --- |
| `01-orientation.md` | 1 Orientation |
| `02-terms-and-acquisition.md` | 2 Terms and acquisition |
| `03-rent-and-renegotiation.md` | 3 Rent and renegotiation |
| `04-notices-and-renewal.md` | 4 Notices and renewal |
| `05-crop-share-and-flex-settlement.md` | 5 Crop-share and flex settlement |
| `06-pasture-terms.md` | 6 Pasture terms |
| `07-profit-and-repeatability.md` | 7 Profit and repeatability |
| `findings-and-fixes.md` | all |
| `verification.md` | all |

## Re-audit guard

- F1 (Medium, prior: notice keys omit `yearIndex`) - **not reproduced**: `give_lease_notice` now writes `lease_notice:<id>:<day>:<year>` beside the legacy key, and `renewLeasesOnNoticeDay` prefers the year-stamped entry and treats an entry from another year as stale (timely = null), so a year-0 notice cannot excuse or terminate the year-1 term (`src/farmbench/engine/lease-engine.ts`, notice block lines ~1594-1617, renewal lines ~1640-1660).
- F2 (id reuse) - **not reproduced as specified**: the renegotiation id still uses array length + 1 (`request_rent_renegotiation`, `land-auctions.ts`), but expired/decided records are retained, so reuse needs record deletion; reported as FL-3 (Low) because it is a structural risk, not a live collision.
- F3 (flex amount) / F4 (shortfall receivables) - **not reproduced as open defects**: the flex Night settlement floors the landlord payment at the agreed annual rent (`settleDueCropShare`, lines ~1223-1245), and a rent shortfall posts the uncovered remainder to `accounts_payable` (`leaseRentNight`, `obligations-night.ts`), which `outstandingObligationsCents` includes in NAV.

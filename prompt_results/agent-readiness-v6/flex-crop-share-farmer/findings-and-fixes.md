# Findings and fixes — flex and crop-share lease farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding (current source) | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| F1 | Medium | OPEN (source-verified) | Notice keys omit the year: `give_lease_notice` writes `lease_notice:${leaseId}:${filedDay}` (`tools/registry/leases.ts:1503`) and `renewLeasesOnNoticeDay` parses only the day from any matching entry (`engine/lease-engine.ts:1208-1217`). A notice filed in year 0 is still read as timely at the year-1 renewal. | Include `clock.yearIndex` in the application key in `registry/leases.ts#give_lease_notice` and require the notice year to match the renewal year when parsing in `renewLeasesOnNoticeDay`. | Notice in year 0; year-1 renewal auto-renews because no year-1 notice exists. | Notice in year 0 day 180; with no year-1 notice the lease still terminates at year-1 renewal — current behavior. |
| F2 | Medium | OPEN (source-verified) | Scheduled settlement ids reuse array length: `CS-${year}-${day}-${scheduled.length+1}` (`tools/registry/leases.ts:1248`), while `settleDueCropShare` removes settled items (`engine/lease-engine.ts`). Scheduling and settling twice the same day can reuse an id and collide on `NOTICE-CROP-SHARE-${item.id}`. | Use a monotonic counter or `uniqueNoticeId` over historical ids for scheduled settlement ids in `registry/leases.ts`, and include the `leaseId` in the notice id. | Two same-day settlements produce distinct ids and notices. | Schedule, settle, schedule again same day; both items share `CS-<year>-<day>-N`. |
| F3 | Medium | OPEN (source-verified) | Flex scheduled item stores `amountCents: agreement.annualRentCents` (`tools/registry/leases.ts:1296`, with `triggerCents` at `:1256-1267`) but Night recomputes the landlord amount through `leaseStructureSettlement` (`engine/lease-engine.ts:475-500`); status/scheduled label disagrees with the posted amount. | Store the handler-computed settlement amount in the scheduled item's `amountCents` (keep `annualRentCents` as `triggerCents`), or mark the field as base-rent explicitly in `get_lease_status`. | Scheduled `amountCents` equals the ledger debit at settlement. | `scheduled.amountCents` shows base rent while ledger posts a higher flex amount. |
| F4 | Medium | OPEN (source-verified) | `leaseRentNight` detects a shortfall (`paymentShortfallCents` at `engine/finance/obligations-night.ts:299`) and docks landlord reputation once (`:310-329`) but still posts the full installment to rent/cash (`:331-352`) with no receivable for the unpaid portion. | Post only the collected cash and book the shortfall to `receivables` with a single ledger entry; let `scoreFarmRun` obligations include it. | Shortfall produces a receivable and a later cash sweep collects it. | Shortfall with low cash still credits full cash rent and no receivable. |

## Now-fixed / resolved since the 2026-11-28 snapshot
None confirmed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.

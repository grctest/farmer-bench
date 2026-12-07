# Stage 4 — Worst time to engage and window consequences

**Gate verdict: Fully functional** (source-verified), with a misleading settlement note (BK-4).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Late accept rejected | Pass | Started/observation-only offer → `POLLINATION_WINDOW_ELAPSED` (`registry-apiary-contracts.ts:371-385`). |
| Cannot backdate | Pass | `acceptedDay = clock.day` (`459`); invariant `acceptedDay < startDay` (`invariants-livestock.ts:549-550`). |
| Stale offer recovery | Pass | Same year/field key → `STALE_OFFER` with `freshOfferId` (`332-351`). |
| `endDay` closes opportunity | Pass | Settlement only at/after `endDay` Night (`bees.ts:1564-1572`); cancel refuses at/after `endDay` (`registry-apiary-contracts.ts:283-296`). |
| Risk strings distinguish bloom vs calendar | Pass | Factors `bees.ts:466-483`. |
| Settlement note truthful | Fail | BK-4. |

## Trace

- **Tool / schema:** `accept_contract`; `cancel_contract`; `inspect_contracts`.
- **Handler:** recomputes the offer list on every accept, so an old offer can
  never be accepted by ID alone (`registry-apiary-contracts.ts:323-331`).
- **Engine mutation:** none for a rejected accept (state returned unchanged).
- **Scheduler / Night:** `contract.yearIndex !== completedClock.yearIndex`
  defers settlement to the contract year; `day < endDay` defers (`bees.ts:1564-1572`).
- **Persisted state / invariants:** phase/window fields validated
  (`invariants-livestock.ts:529-556`).
- **Observation / alert:** rejection payloads include `startDay`, `endDay`,
  `freshOfferId` (`registry-apiary-contracts.ts:289-295,343-350`).
- **Ledger / NAV:** none on rejection.
- **Source symbols:** `pollinationOfferKey`, `POLLINATION_SETTLEMENT_RISK_FACTORS`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

`riskMismatch` compares a structured risk label against free-text delivery
prose (`bees.ts:1691-1693`), so the "offered risk differs" note is emitted for
essentially every delivered contract (`1721-1725`). Tracked as BK-4.

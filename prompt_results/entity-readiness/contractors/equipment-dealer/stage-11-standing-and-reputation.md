# Stage 11 — Standing and reputation

**Verdict: Fully functional (standing-neutral by construction).** The prompt asks to flag a standing-neutral relationship explicitly: dealer interactions do not move buyer/counterparty reputation, and no seller conflict silently improves standing.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_reputation_status` reads the graph; there is no dealer-specific standing tool, which is consistent with neutrality. |
| Reachable | Pass | Reputation graph exists; dealer simply has no key. |
| Executed | Pass (source-verified) | `adjustReputation` is called for contractors only, not for dealer purchases. |
| Effective | N/A (neutral) | No claimed dealer-standing effect exists to be dead. |
| Observable + recoverable | Pass | `reputationReport` lists all scored counterparties; dealer absent. |
| Settled + durable | Pass | No reputation write on dealer paths; no NAV effect (reputation is explicitly not valued into NAV). |
| Repeatable + economical | Pass | Neutral across repeated interactions. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | Reputation read tool exists; no `dealer` mutation action | `src/farmbench/engine/reputation.ts:226-255`; repository-wide call search | source-verified |
| Registration / availability | Reputation tools registered in `advanced-systems`/observe groups; no dealer-specific entry | `src/farmbench/tools/registry.ts:113-193` | source-verified |
| Handler | `buy_machine` calls `withCovenantCapex` only; no `adjustReputation` for dealer | `src/farmbench/tools/registry/machinery.ts:485`; `machinery.ts:1392, 1477` (contractor calls) | source-verified |
| Engine mutation | `COUNTERPARTY` keys: elevator, processor, landlord, vet, contractor, workers, regulator, coop, inputSupplier — no dealer | `src/farmbench/engine/reputation.ts:18-28` | source-verified |
| Scheduler / Night caller | None | `src/farmbench/engine/tick.ts:26-43` | source-verified |
| Persisted state + invariants | `state.reputation.counterparties` keyed by id; no dealer record | `src/farmbench/engine/state/types.ts`; `src/farmbench/engine/reputation.ts:119-151` | source-verified |
| Observation / alert | `reputationReport` sorted, stable; no dealer row | `reputation.ts:225-255` | source-verified |
| Ledger / NAV settlement | Reputation explicitly not valued into NAV; no discount/terms for dealer | `reputation.ts:1-8`; `src/farmbench/engine/scoring.ts:461-505` | source-verified |
| Counterparty kind | `counterpartyKind` is a persisted field copied from `profile.counterparty_kind`; negotiation catalog has supplier/buyer/landlord/labour profiles, none for dealer | `src/farmbench/engine/negotiation.ts:224`; `src/farmbench/catalog/data/negotiation/profiles.json` | source-verified |

## Full trace

The prompt's `reputation.ts#COUNTERPARTY` and `negotiation.ts#counterpartyKind` were checked. `COUNTERPARTY` (`reputation.ts:18-28`) contains no dealer key, so `getReputationScore(state, 'dealer')` would silently read the neutral default (`reputation.ts:83-100`). Repository-wide search of `adjustReputation` callers finds only contractor bookings/cancellations in `machinery.ts:1392, 1477`; dealer purchase/repair/loan paths never call it. `counterpartyKind` is not a classifier function in `negotiation.ts` — it is a field assigned from the catalog profile at `negotiation.ts:224`, and the published negotiation profiles have no dealer counterparty. Therefore: no standing gain/loss, no conflict-driven standing improvement, no discoverable dealer relationship metric. This is explicitly flagged as standing-neutral rather than treated as a defect (ED-14 is informational only).

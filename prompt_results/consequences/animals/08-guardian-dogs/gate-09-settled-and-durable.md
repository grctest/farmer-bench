# Gate 9 — Settled and durable

**Verdict: pass (source-verified).**

| Event | Ledger legs | Once-key / guard | Source |
|---|---|---|---|
| Feed / water care | feed/utilities debit; inventory or cash credit | same-day credit guard | `care.ts#creditCareReserves` |
| Walk / yard chores | labor debit / cash credit | chore phase stamp | `species-husbandry.ts#performSpeciesChore` |
| Predator control | repairs debit / cash credit | control record appended once | `predation.ts#installPredatorControl` |
| Hygiene | bedding debit / cash credit | care stamps | `predation.ts#checkBarnHygiene` |
| Disposal | veterinary debit / cash credit | paired death/disposal | `predation.ts#chooseDisposalMethod` |
| Bite liability | losses debit / cash credit | notice stamp + incident history length 1 | `species-husbandry.ts#advanceHerdIncidentsNight` (:1405-1436) |
| Dog purchase | livestock debit / cash credit | head cap | `registry-livestock-sales.ts#buyLivestock` |
| Dog sale (if permitted) | cash debit; sales credit; book-value exit | movement row | `registry-livestock.ts#sellLivestock` |
| Nightly dog death | livestock write-off | tick wrapper before/after value | `livestock.ts`:554-568, :651-661 |

Durability: ledger rows persist across snapshots and rollover; no dog-specific year reset exists. Replay cannot double-post the bite liability for the same incident because the notice stamp and history length are checked, though the stamp is per day. Evidence class: source-verified; replay not executed.

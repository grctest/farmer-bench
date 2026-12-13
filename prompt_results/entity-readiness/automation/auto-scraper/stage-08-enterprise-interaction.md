# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** The scraper changes the manure chain; the change is a loss and there is no hygiene benefit.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | no effect; with a rule only the advisory notice (`automation.ts:694-711`) |
| Control Night, no power | Pass | source-verified | power gate prevents execution (713-728) |
| Named downstream read | Pass | source-verified | `manure-storage.ts#advanceManureStorageNight` reads `manureReconciliation().fillKg` (558-566, 444-461); field application (`tools/registry/manure.ts:255-278`); paid removal (`tools/livestock/registry-livestock.ts:3095+`) |
| Direction of the delta | **Negative** | source-verified | scraper lowers the herd pool (0.6x), so storage fill and applicable nutrients fall; nothing is credited in exchange |
| Swine handling cost relieved | **Fail** | source-verified | `MANURE_HANDLING_CENTS_PER_HEAD_DAY * head` is based on head, not manureKg (`livestock-tick.ts:1674-1699`), so the scraper does not reduce it |
| Failure not silent | Partial | source-verified | no-op when all herds have 0 manure returns silently (`automation-effects.ts:348`) |

## Trace

Night: scraper (scheduler system) -> herd pool x0.6 -> finance system's manure storage Night (later in the same tick, `finance-system.ts:198`) computes `fillKg = max(0, herdKg - lastHerdKg)` -> less stored mass -> less nutrient for field application. The enterprise is not left unserved; it is left with less manure.

## Defect

AS-H1 (stage 5) is the material one. Add a no-op note (`AS-L2`) when nothing is scraped.

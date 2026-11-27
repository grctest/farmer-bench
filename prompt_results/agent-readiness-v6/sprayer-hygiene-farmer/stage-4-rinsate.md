# Stage 4: Rinsate — sprayer-hygiene-farmer

## Stage verdict

Partially functional (legal/illegal paths real; record bounds and detection source-verified)

## Scope

`manage_sprayer action=rinsate`: legal paid disposal versus illegal seeded detection/fine, bounded records, unique ids, cash/ledger posting and recovery after insufficient funds or record-cap rejection.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer` rinsate action — single registered handler at M/A/E | source-verified |
| Provider schema / fallback / aliases | Fallback JSON includes `legal`; handler defaults `legal = input['legal'] !== false` | source-verified |
| Dispatcher validation | Dispatcher validates keys; cash gate and record cap checked before posting | source-verified |
| Handler | `disposeRinsate` runs a seeded `bernoulli(RINSATE_DETECTION_PROBABILITY,...)` only for illegal disposal | source-verified |
| Engine mutation | Posts `costCents + fineCents` to `crop_protection`/`cash`, appends a bounded `RINSE-` record with `detected`/`fineCents` | source-verified |
| Scheduler / Night caller | No Night caller; detection is resolved synchronously at the call | source-verified |
| Persisted state / invariants | `MAX_RINSATE_RECORDS=12`; ids include year/day/sequence; `assertSprayerHygieneState` validates records | source-verified |
| Observation / alert | Status reports rinsate record count; notices are emitted by compliance paths for violations | source-verified |
| Ledger / NAV / scoring | Fine posts `fines`/`cash` once; NAV reflects the cash outflow and any linked violation | source-verified |

## Positive path

Legal disposal posts 1500c and records a legal entry; illegal disposal with a detected roll posts 25000c fine plus a violation record with a unique id.

## Negative / guard path

Insufficient cash returns `INSUFFICIENT_FUNDS` with no record or fine; a 13th record returns `RECORD_CAP_EXCEEDED`; an unregistered sprayer returns `NOT_FOUND` with an enabling tool.

## Exact source citations

- src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate#RINSATE_DETECTION_PROBABILITY#ILLEGAL_RINSATE_FINE_CENTS

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.

# Findings and fixes

Ranked by severity. Runtime was not re-probed; findings are source-verified.

## M1 — Public-artifact seed guard is empty on the season-report path

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed` (775-807); caller `src/farmbench/season/reports.ts#writeSeasonReport` (340)
- **Why:** The guard scans only the `seeds` array it is given (`results.ts:790-798`). `writeSeasonReport` calls it with no seeds (`reports.ts:340`), so a seed embedded as a plain string under a benign key (not in `PRIVATE_ARTIFACT_KEYS`) is neither stripped nor detected; the `original !== stripped` check cannot see it. The leaderboard path does pass committed seeds (`results.ts:1413-1415`), so the protection is inconsistent across publication paths.
- **Exact fix:** Thread the run/season seed list into `writeSeasonReport` and pass it to the guard, or make the guard require a non-empty seed list whenever the artifact carries run provenance. A commitment may be published; the seed itself may not.
- **Positive regression:** A report containing `{"note":"<seed>"}` throws `public artifact discloses 1 operator seed(s)`.
- **Negative regression:** A report containing only a seed commitment still writes, and a clean report with no seed writes unchanged.

## L1 — Elevator ticket id is day-scoped

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` (1252-1272); guard `src/farmbench/tools/registry/logistics.ts#settle_elevator_ticket` (1413-1429)
- **Why:** The id includes `day`, so a replay on a later day derives a different id and the replay guard does not match it. No double credit occurs only because the lot is consumed by `sellSpotLot` (`logistics.ts:1868-1879`) and the retry returns `UNKNOWN_LOT`.
- **Exact fix:** Make the receipt identity independent of the settlement day (lot + work order + crop year), or record the consumed lot id as a settlement key so a later-day replay returns `ALREADY_SETTLED` regardless of day.
- **Positive regression:** A same-lot replay on day N+1 returns `ALREADY_SETTLED` with the original ticket id.
- **Negative regression:** A genuinely new lot settles normally on any day.

## L2 — Herd movement cap is a retention cap, not an issuance bound

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (54; truncation at 162-175, 482)
- **Why:** The cap slices stored rows to 256. It does not limit how many movement certificates or rows an agent may create; it silently drops the oldest audit history instead. High-water id derivation (`livestock-movements.ts:64-72`) prevents id reuse but not history loss.
- **Exact fix:** Keep the storage cap but archive truncated rows to a durable side log or emit an audit notice with the dropped id range; if issuance is meant to be bounded, add an explicit per-day/per-herd certificate limit.
- **Positive regression:** Exceeding the cap emits a notice naming the dropped id range and the archive retains them.
- **Negative regression:** Normal movement recording below the cap is unchanged and next ids still increment.

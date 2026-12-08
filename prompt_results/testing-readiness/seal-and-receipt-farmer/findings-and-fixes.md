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
- **Re-verified:** `src/farmbench/season/reports.ts:340` still calls `assertPublicArtifactDisclosesNoSeed(artifact)` with no seed list; the seed loop is `src/farmbench/runner/results.ts:790-798`; the leaderboard callers pass seeds at `results.ts:1415` and `:1479`, and `validity/disclosure.ts:91,120` pass one seed (source-verified).
- **Fix assessment:** Valid as written. Threading the run/season seeds into `writeSeasonReport` follows the existing disclosure callers and does not change leaderboard behaviour. Regression to watch: an empty seed list must still fail closed on private key names (`results.ts:804-806`), so the fix must add the seed scan, not replace the key-name comparison.

## L1 — Elevator ticket id is day-scoped

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` (1252-1272); guard `src/farmbench/tools/registry/logistics.ts#settle_elevator_ticket` (1413-1429)
- **Why:** The id includes `day`, so a replay on a later day derives a different id and the replay guard does not match it. No double credit occurs only because the lot is consumed by `sellSpotLot` (`logistics.ts:1868-1879`) and the retry returns `UNKNOWN_LOT`.
- **Exact fix:** Make the receipt identity independent of the settlement day (lot + work order + crop year), or record the consumed lot id as a settlement key so a later-day replay returns `ALREADY_SETTLED` regardless of day.
- **Positive regression:** A same-lot replay on day N+1 returns `ALREADY_SETTLED` with the original ticket id.
- **Negative regression:** A genuinely new lot settles normally on any day.
- **Re-verified:** `elevatorSettlementTicketId` still embeds `day` (`src/farmbench/engine/elevator.ts:1252-1272`), the guard matches the derived id or an echoed `ticketId` (`src/farmbench/tools/registry/logistics.ts:1413-1429`), and `sellSpotLot` consumes the lot (`logistics.ts:1868-1879`) (source-verified).
- **Fix assessment:** Needs improvement. A day-independent id is not enough on its own: `settle_elevator` accepts a partial `quantityBu` (`logistics.ts:1563-1566`) and leaves the remainder in the lot, so a lot+work-order+year key would refuse a legitimate second partial settlement with `ALREADY_SETTLED`. Either include the settled quantity/sequence in the key, make settlement all-or-nothing, or record `{lotId, settledQuantityBu}` as the replay key. The invariant only checks uniqueness of persisted ticket ids (`engine/state/invariants.ts:678-706`), so it does not constrain the format. Regression to watch: same-day full replay must still be refused and a later-day settlement of the remaining quantity must still succeed.

## L2 (Low -> Low, corrected detail) — Herd movement cap is a retention cap, not an issuance bound

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (54; truncation at 162-175, 482)
- **Why:** The cap slices stored rows to 256. It does not limit how many movement certificates or rows an agent may create; it silently drops the oldest audit history instead. High-water id derivation (`livestock-movements.ts:64-72`) prevents id reuse but not history loss.
- **Exact fix:** Keep the storage cap but archive truncated rows to a durable side log or emit an audit notice with the dropped id range; if issuance is meant to be bounded, add an explicit per-day/per-herd certificate limit.
- **Positive regression:** Exceeding the cap emits a notice naming the dropped id range and the archive retains them.
- **Negative regression:** Normal movement recording below the cap is unchanged and next ids still increment.
- **Re-verified (corrected detail):** `HERD_MOVEMENT_CAP = 256` (`src/farmbench/engine/livestock-movements.ts:54`) and the write path slices to the newest 256 (`:162`), but it then re-prepends the earliest purchase row when that row was sliced out (`:163-176`), so the retained array can hold 257 rows. The general pagination reader is `livestock-movements.ts:400-411` (cursor/limit), not `:482`; `:482` is the evasion-marker scan. The core claim - retention, not issuance - is unchanged (source-verified).
- **Fix assessment:** Valid as written. An audit notice plus a durable side log is the least disruptive option; adding a per-day/per-herd issuance limit would be a new game rule and must not silently refuse legitimate moves. Regression to watch: `certificateForHerd` (`livestock-movements.ts:423-462`) scans all retained movements, so archiving must not drop the earliest purchase row that the write path deliberately preserves.

## New findings (enhancement pass)

No new findings. The enhancement pass re-read the seal, archive and ticket paths (`runner/results.ts:697-807`, `season/manifests.ts:255-321`, `persistence/archive.ts:225-301`, `engine/elevator.ts:1252-1292`, `tools/registry/logistics.ts:1397-1429`, `1968-1975`) and found no additional defect that meets the evidence standard. Padding with speculative issues was deliberately avoided.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| M1 | Confirmed (source-verified); fix valid |
| L1 | Confirmed (source-verified); fix needs improvement (partial settlements) |
| L2 | Confirmed, corrected detail (257-row retention; pagination citation) |

Counts: confirmed 2, corrected 1, invalidated 0, new 0. Runtime not re-probed.

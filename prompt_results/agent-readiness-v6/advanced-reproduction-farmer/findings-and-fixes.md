# Findings and fixes

## AR-1 — Medium — Timed AI never receives a sire/semen/nitrogen selection
- **Owner:** `src/farmbench/engine/labor-system.ts:532` (`advanceReproductionNight(next, clock, seed)`), `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (line 232), `src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection` (line 893).
- **Evidence (source-verified):** the Night caller passes no `insemination`; `syncProtocolConception` is called with `args: {}`, so sire/semen selection is default and the nitrogen tank level is undefined.
- **Impact:** the persona cannot influence conception genetics or the nitrogen-cost penalty; the genetics helper is inert on the live path.
- **Fix:** persist the chosen sire/semen on the protocol record at booking (validated against owned sires/semen SKUs) and pass it as `insemination` from the Night caller; keep `syncProtocolConception` as the single probability authority.
- **Positive regression:** book a protocol with a named sire and low nitrogen → Night resolution uses that semen SKU and the lower probability is visible in the alert/status.
- **Negative regression:** no sire supplied → defaults, byte-identical probability to today.

## AR-2 — Medium — The 8-protocol cap is lifetime
- **Owner:** `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` (cap check) + `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS` (`maxSyncProtocols: 8`).
- **Evidence (source-verified):** the array only grows; completed records are never pruned, so after eight protocols (successful or not) the herd can never book another.
- **Fix:** prune or archive completed protocols (keep the newest N for the status read) before the cap check, or count only incomplete/recent records; keep the invariant bound on retained records.
- **Positive regression:** nine sequential protocols across years succeed, with the oldest archived.
- **Negative regression:** eight simultaneous incomplete protocols are impossible (one incomplete per herd) and still refused.

## AR-3 — Medium — Embryo transfer skips breeding readiness
- **Owner:** `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (line 362).
- **Evidence (source-verified):** it checks species and `recipient.breeding.status !== 'open'`, but never calls `breedingReady` (age/condition), unlike `scheduleSyncProtocol`.
- **Fix:** apply the same `breedingReady(recipient)` gate and return `BREEDING_NOT_READY`.
- **Positive regression:** a young or low-condition recipient is refused.
- **Negative regression:** a mature open recipient succeeds as today.

## AR-4 — Low — Unbounded transfers and a one-sided donor trail
- **Owner:** `#transferEmbryo`.
- **Evidence (source-verified):** no cap check on `transfers`, and the record is stored only on the recipient; the donor herd is unchanged.
- **Fix:** cap transfers with a `FOUNDATION_BOUNDS` entry and append a donor-side record (or a donor `lastDonation` stamp).
- **Positive regression:** a donor shows the donation in its status; cap refusal is `RECORD_CAP_EXCEEDED`.
- **Negative regression:** a single transfer leaves the donor's head/value unchanged.

## AR-5 — Low — ET forecast clamps dueDay to 365
- **Owner:** `src/farmbench/engine/advanced-reproduction.ts` lines 460-461.
- **Evidence (source-verified):** `dueDay: Math.min(365, ...)` drops the year rollover.
- **Fix:** carry `dueYearIndex` and compute the ordinal like `scheduleSyncProtocol` does.
- **Positive regression:** a day-350 transfer forecasts into the next year.
- **Negative regression:** an early-year transfer is unchanged.

## Not reproducible now (re-verified)
- `protocolId`, `donorHerdId`, `recipientHerdId` are admitted by the provider key tables/aliases (AR-01).
- `scheduleSyncProtocol` rolls `aiDay` into the next year (`aiYearIndex` from the absolute ordinal).

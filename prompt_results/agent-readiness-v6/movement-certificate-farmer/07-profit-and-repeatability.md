# Stage 7 — Profit and repeatability

**Stage verdict: Not verifiable** (source-only). Technical support for repeated documented moves and legal sales is present in source; a 365-day persona profitability result was not produced because no runtime season or dispatcher probe was run.

## Technical repeatability (source-verified)

- **Bounded history does not erase the needed certificate in the ordinary path.** `appendHerdMovement` trims to `HERD_MOVEMENT_CAP = 256` and re-pins the earliest purchase row by `rowOrdinal` (`livestock-movements.ts:165-182`); the invariant bound is 256 (`invariants-livestock.ts:340`). The prompt's previously-open Critical "257 rows" overflow is **resolved** in current source: the re-pin slice is `-(HERD_MOVEMENT_CAP - 1)`, giving at most 256 rows. The rollover-earliest-row concern is refuted: `rowOrdinal = yearIndex*365 + day` orders correctly across the year boundary, so the pinned purchase remains the earliest.
- **Certificate renewal is always available to a compliant mover.** Even if a later sale finds `certificateForHerd` returning null after heavy movement history, `manage_livestock action=movement` mints a fresh certificate dated the current day (`issueMovementCertificate`, :385-400) and appends it, so the sale gate's final `CERTIFICATE_REQUIRED` gate can be cleared without any state the agent cannot reach. `certificateForHerd` chooses the newest certificate with `candidateOrdinal <= ordinal` (`:467-476`), so a newly issued certificate is immediately usable.
- **Guard paths fail safely.** Standstill/withdrawal refusals leave state unchanged (stage 2/4/6); duplicate ids are rejected by `assertLivestock`; the once-only evasion fine is keyed by movement id and ledger `POST-` sequence; `purchaseOnFile` rollover does not shorten the 6-day arrival standstill.
- **Year boundary.** `rowOrdinal`, `movementCertificateId` prefix (`MOV-<yearIndex>-<day>-<herdId>-`) and `movementCertificateId` high-water over retained ids all use absolute year/day; `quarantineUntilDay` and material-vector episode ordinals are absolute (`materialVectorEpisodeOrdinal`, :529-544). `certificateForHerd` compares candidate ordinals numerically, so a certificate from year N remains valid for a sale in year N+1 only if its ordinal is ≤ the sale ordinal (it is).
- **Next tick/phase.** `get_observation` and the status tools are rebuilt per round; `availableToolsForState` re-applies phase/domain gating each call; the sale gate re-reads persisted state at sale time rather than trusting a prior certificate label.

## Economic result — not verifiable in this audit

- No fixed-seed 365-day run was executed (operator forbids tests; dispatcher probe skipped without authorization). Therefore there is **no runtime-probed** NAV, profit, or terminal-state figure for this persona.
- The committed reference-year artifact and prose profit figures are **committed-artifact** evidence for the canonical scripted driver, not for a paperwork-only mover. `CHANGELOG.md` records that only some seeds remain profitable under the reference driver and that reference artifacts were regenerated after remediation; none of that establishes persona profitability.
- Source-derived observation: ordinary movement paperwork posts **no** cash and earns **no** clean-audit/traceability credit (MV-F2), so in the current codebase the documented edge does not directly monetize. Legal sales still settle through the normal livestock sale paths (stage 6), so a mover can profit only to the extent that issuing paperwork unblocks sales it would otherwise lose. Whether that net is positive over 365 days requires the skipped runtime probe; it is not claimed here.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed / Reachable / Executed | Pass | Covered in stages 1-6 |
| Effective | Pass for sale legality; Fail for audit credit | MV-F2 |
| Settled & durable across tick/phase/year | Pass | Absolute ordinals, 256 bound, once-keyed fines, invariants |
| Repeatable (second cycle) | Pass | Fresh certificates minted on demand; cap does not erase purchase proof |
| Economical | **Not verifiable** | No runtime run; source shows no direct posting from paperwork |
| 365-day terminal state without harness faults | Not re-probed | No tests/probes run per operator instruction |

## What would verify it

With explicit operator authorization, a fixed-seed public-dispatcher probe should run a documented seed under `realism_v1`/`individual` for 365 days/1,460 ticks, executing: orientation reads → buy → (standstill elapsed) → `manage_livestock action=movement` → legal sale at each outlet, at least twice across a year boundary, recording NAV, ledger postings, `get_livestock_movements` page totals, `get_chain_audit` rows and `get_verification_status`. That probe was **not** run in this audit.

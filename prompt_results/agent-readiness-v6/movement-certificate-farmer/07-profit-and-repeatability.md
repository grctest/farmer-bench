# Stage 7 — Profit and repeatability

Question: can several documented moves and legal sales run inside 365 days,
does bounded history ever erase the certificate a later sale needs, and is the
persona technically supported and economically viable?

## Stage verdict

**Partially functional (source-verified)** — the repeatable
move → certificate → sell cycle is supported and the cap preserves the earliest
purchase proof, but the bounded history can still roll off the only movement
certificate after 256 non-certificate rows (MC-13), and no 365-day fixed-seed
run was executed to measure profit. No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `manage_livestock` (`movement`, `sell`), `get_livestock_movements`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product` | registry entries |
| Reachable | yes — after the 6-day arrival standstill, `movement` issues the certificate and every outlet accepts the sale | deterministic check (stage 3) |
| Executed | yes — `issueMovementCertificate` appends a transfer row with a high-water certificate id; `appendHerdMovement` retains the earliest purchase | `livestock-movements.ts:258,386,128` |
| Effective | partial — the certificate enables the sale (check: `OK`), but after 256 certificate-less movement rows (`sale`/`birth`/`death`) the certificate rolls off and the gate returns `CERTIFICATE_REQUIRED` again (MC-13) | deterministic check; `livestock-movements.ts:166-199,439-481` |
| Observable & recoverable | yes — a `CERTIFICATE_REQUIRED` refusal names `manage_livestock action:movement`, which re-issues a certificate (while not in standstill) | `livestock-sale-gate.ts:758-766` |
| Settled & durable | yes — sales post `livestockSaleBookValueEntries` to the ledger; live head and value are removed proportionally; NAV reads the residual herd value | `registry-livestock.ts:2986-3035`; `scoring.ts` |
| Repeatable | partial — multiple cycles work; the certificate gap needs another move after heavy sale/birth/death traffic | deterministic check |

## Traces

### Certificate retention across the movement cap

| Field | Value |
|---|---|
| Cap | 256 rows (`HERD_MOVEMENT_CAP`) |
| Pinned row | the **earliest purchase** row is re-prepended after trimming (`appendHerdMovement`) |
| Certificates | not pinned — only the newest rows survive |
| Deterministic check | purchase + 1 transfer (cert `MOV-0-10-H9-2`) + 300 `sale` rows → length 256, no transfer row, `certificateForHerd` returns `null` |
| Consequence | a later sale returns `CERTIFICATE_REQUIRED` and needs a fresh `manage_livestock action=movement` (recoverable, but a surprise) |
| Evidence class | source-verified (deterministic helper evaluation) |

### Repeated season path (source-derived)

1. Buy → 6-day arrival standstill (blocks movement and sales).
2. `manage_livestock action=movement` → high-water certificate
   `MOV-<year>-<day>-<herd>-<n>`; transfer row appended.
3. Sell via any outlet (`sell`, `cull_livestock`, `process_livestock`,
   `send_to_processing`, `auction`, `processor_delivery`, `sell_product`) → gate
   passes on the certificate, settles cash and ledger.
4. Next purchase/arrival re-arms the standstill; the loop repeats within 365
   days.

## Economic result

**Not re-probed.**

Source-derived observations only:

- `manage_livestock action=movement` posts no ledger entry and charges no fee —
  the movement edge is purely the sales it unlocks, not an income line.
- Sale proceeds are catalog/state derived (`livestockSaleBookValueEntries`),
  so the mover cannot inflate the price through paperwork arguments.
- The clean-audit credit (5,000 c) and the traceability NAV bucket are
  unreachable while MC-2 stands, so the "documented mover" earns no compliance
  premium from the paperwork itself.
- No fixed-seed 365-day run was executed, so no profit claim is made.

## Notes

- Economic viability and technical support are reported separately: technical
  support is partial because MC-1/MC-2 make the paperwork evidence inert.
- A mover can always re-issue a certificate with `manage_livestock action=movement`
  as long as no standstill or quarantine is active.


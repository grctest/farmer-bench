# 28 — M13-10 External Review Register (process + empty register)

Lane A companion register for the external domain-review queue.
No code changes live here; this file defines **where reviewer scope and
findings live** and holds the **register itself** (empty until the first
official season).

## Record format

One row per review engagement. A row is complete only when every field is
filled; a row with an empty verdict blocks promotion of its queue items.

| Field            | Meaning                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| `reviewer`       | Name + affiliation of the domain reviewer.                                                           |
| `date`           | ISO date the findings were recorded.                                                                 |
| `subsystem`      | Engine subsystem under review (crop, livestock, finance, machinery).                                 |
| `queue refs`     | Row numbers from the external-review queue this engagement covers.                                   |
| `constants`      | Catalog constants / bands examined (with `source-register` keys where applicable).                   |
| `findings`       | Reviewer findings: confirmed bands, corrected values, or open questions.                             |
| `band updates`   | Calibration/provenance updates landed from the findings (commit + `calibration:report` re-verified). |
| `verdict`        | `accept` (promote), `accept-with-corrections` (corrections listed), or `reject` (stays in queue).    |
| `promotion vote` | Recorded vote moving the covered queue rows to Complete (or Partial).                                |

Findings that change values land as catalog provenance updates
(`source: <url>`, retrieval date, tolerance) or as an ADR accepting the
estimate (owner + issue per X-06), then calibration tests are updated to the
reviewed bands and `calibration:report` is re-verified — per the queue's
clearing procedure. The register row references those commits.

## Register

No reviewer engagements recorded yet. The first official season must not
start until every queue row it depends on has a completed register row.

| reviewer  | date | subsystem | queue refs | constants | findings | band updates | verdict | promotion vote |
| --------- | ---- | --------- | ---------- | --------- | -------- | ------------ | ------- | -------------- |
| _(empty)_ |      |           |            |           |          |              |         |                |

## Machine-readable mirror

`plans/review-findings.json` holds the same register as JSON (empty array).
Any tooling that gates the first official season on review completion must
read that file, not this document.

(End of file)

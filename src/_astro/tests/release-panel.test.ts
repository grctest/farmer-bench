import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  CatalogProvenanceView,
  ValidityGateRowView,
  ValidityReleaseView,
} from '../src/api/types.ts';
import { ReleasePanel } from '../src/components/play/release-panel.tsx';
import {
  NOT_PUBLISHED_RELEASE_EVIDENCE,
  notPublishedForGate,
} from '../src/game/release-evidence.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#release-panel]]
function textOf(
  view: ValidityReleaseView,
  catalog?: CatalogProvenanceView,
): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(
    createElement(ReleasePanel, {
      release: view,
      ...(catalog ? { catalog } : {}),
    }),
  );
  return window.document.body.textContent ?? '';
}

const GATE_IDS = [
  'V1',
  'V2',
  'V3',
  'V4',
  'V5',
  'V6',
  'V7',
  'V8',
  'V9',
  'V10',
  'V11',
  'V12',
  'V13',
];

function gate(
  id: string,
  overrides: Partial<ValidityGateRowView> = {},
): ValidityGateRowView {
  return {
    id,
    label: `Gate ${id}`,
    state: 'not-evaluated',
    detail: 'release evidence for this gate is not attached to the run',
    verifierClass: 'release tooling',
    ...overrides,
  };
}

function release(gates: readonly ValidityGateRowView[]): ValidityReleaseView {
  return {
    publishable: false,
    reason:
      'No release report is stored with this run, so V1-V13 cannot be decided here.',
    gates,
    missingGateIds: gates
      .filter((row) => row.state !== 'pass')
      .map((row) => row.id),
    summary: {
      rows: [
        {
          id: 'manifest',
          label: 'Run manifest',
          state: 'pass',
          verifierClass: 'run-manifest verifier',
          evidence: 'manifest.json matches the latest state snapshot',
          artifactRef: 'manifest.json',
        },
      ],
      releaseReady: true,
      note: 'Gate evidence is assembled by the release tooling.',
    },
    note: 'The V1-V13 release report is produced by the release tooling.',
  };
}

describe('release panel', () => {
  test('lists every gate, including conditional V10-V12, as not evaluated', () => {
    const text = textOf(release(GATE_IDS.map((id) => gate(id))));
    for (const id of GATE_IDS) expect(text).toContain(id);
    expect(text).toContain('not evaluated');
    expect(text).toContain('conditional');
    expect(text).toContain('not publishable');
    expect(text).toContain('No publication without these gates');
    expect(text).toContain('V12');
  });

  test('run artifact rows keep their verifier and artifact reference', () => {
    const text = textOf(release(GATE_IDS.map((id) => gate(id))));
    expect(text).toContain('Run manifest');
    expect(text).toContain('run-manifest verifier');
    expect(text).toContain('manifest.json');
  });

  test('a failed gate reads fail, never pass, and stays in the missing chips', () => {
    const text = textOf(
      release([
        gate('V1', { state: 'pass', evidence: 'shared seed set' }),
        gate('V10', { state: 'fail', evidence: 'rankedAttempts=2' }),
        ...GATE_IDS.filter((id) => id !== 'V1' && id !== 'V10').map((id) =>
          gate(id),
        ),
      ]),
    );
    expect(text).toContain('rankedAttempts=2');
    expect(text).toContain('fail');
    expect(text).toContain('shared seed set');
  });

  test('names the release evidence it cannot show instead of inventing it', () => {
    const text = textOf(release(GATE_IDS.map((id) => gate(id))));
    expect(text).toContain('Fairness knob pin list');
    expect(text).toContain('Ranked sample size and minimum');
    expect(text).toContain('Scoring policy hash and haircut table');
    expect(text).toContain('not published');
  });

  test('names per-gate evidence for the gates the release report would decide', () => {
    const text = textOf(release(GATE_IDS.map((id) => gate(id))));
    for (const needle of [
      'Reference-year field table',
      'Baseline supplied-versus-recomputed',
      'Registry and band verdicts side by side',
      'Declared-versus-exposed tool lists',
      'Nightly samples',
      'Required exploit-bot and metamorphic ids',
      'Evidence-bundle section checklist',
      'Errata and retention state',
      'Realism parity',
    ]) {
      expect(text).toContain(needle);
    }
    expect(text).toContain('not stored with the run');
  });

  test('shows the catalog register as advisory, never as a gate', () => {
    const text = textOf(release(GATE_IDS.map((id) => gate(id))), {
      provenanceHash: 'b'.repeat(64),
      counts: {
        total: 4,
        sourced: 2,
        decision: 1,
        provisional: 1,
        untagged: 0,
      },
      coverage: { required: 3, covered: 3, coveragePct: 100, missing: [] },
      provisionalGapTotal: 0,
      provisionalGaps: [],
      uncoveredLowConfidence: [],
      retrievalBacked: [],
      constants: [],
      truncated: 0,
      standing: 'advisory',
    });
    expect(text).toContain('Catalog provenance');
    expect(text).toContain('advisory - not a gate');
    expect(text).toContain('4 registered constants');
    expect(text).toContain('publication gate does not consume the register');
  });

  test('the per-gate drawer helper only returns entries for its gate', () => {
    expect(notPublishedForGate('V9').map((entry) => entry.id)).toEqual([
      'V9-security',
    ]);
    expect(notPublishedForGate('V2')).toEqual([]);
    const ids = NOT_PUBLISHED_RELEASE_EVIDENCE.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(
      NOT_PUBLISHED_RELEASE_EVIDENCE.every((entry) => entry.reason.length > 20),
    ).toBe(true);
  });
});

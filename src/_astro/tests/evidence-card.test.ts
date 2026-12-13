import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { RunListItem, RunReportView } from '../src/api/types.ts';
import {
  EvidenceCard,
  gateStateLabel,
  type ValidityRow,
  type ValiditySummary,
} from '../src/components/play/evidence-card.tsx';

function render(element: ReactElement): Window {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window;
}

function textOf(element: ReactElement): string {
  return render(element).document.body.textContent ?? '';
}

const item: RunListItem = {
  runRef: 'run_0123456789abcdef',
  provider: 'test-provider',
  modelKey: 'test-model',
  runId: 'run-abc123',
  outcome: 'completed',
  hasResultCard: true,
  hasManifest: true,
  hasArchive: true,
};

type ReportFixture = RunReportView & { readonly validity?: ValiditySummary };

function report(overrides: Partial<ReportFixture> = {}): ReportFixture {
  return { item, ...overrides };
}

function textWithValidity(validity: ValiditySummary | undefined): string {
  return textOf(createElement(EvidenceCard, { report: report({ validity }) }));
}

describe('EvidenceCard', () => {
  test('shows the run id, outcome and a release-ready badge', () => {
    const text = textWithValidity({
      rows: [{ id: 'manifest', label: 'Manifest', state: 'pass' }],
      releaseReady: true,
    });
    expect(text).toContain('run-abc123');
    expect(text).toContain('completed');
    expect(text).toContain('Release-ready');
  });

  test('marks a report that is not release-ready', () => {
    const text = textWithValidity({
      rows: [{ id: 'manifest', label: 'Manifest', state: 'fail' }],
      releaseReady: false,
    });
    expect(text).toContain('Not release-ready');
  });

  test('says the gate summary is not reported when validity is absent', () => {
    const text = textOf(createElement(EvidenceCard, { report: report() }));
    expect(text).toContain('Gate summary not reported');
    expect(text).not.toContain('Release-ready');
  });

  test('renders every gate state as text, not color alone', () => {
    const states: ValidityRow['state'][] = [
      'pass',
      'fail',
      'missing-verifier',
      'self-attested',
      'not-reported',
    ];
    const text = textWithValidity({
      rows: states.map((state, index) => ({
        id: `gate-${index}`,
        label: `Gate ${index}`,
        state,
      })),
      releaseReady: false,
    });
    for (const state of states) {
      expect(text).toContain(gateStateLabel(state));
    }
  });

  test('renders gate ids, labels, details and the note', () => {
    const text = textWithValidity({
      rows: [
        {
          id: 'archive',
          label: 'Archive hash',
          state: 'missing-verifier',
          detail: 'No verifier recorded.',
        },
      ],
      releaseReady: false,
      note: 'Two gates need attention.',
    });
    expect(text).toContain('archive');
    expect(text).toContain('Archive hash');
    expect(text).toContain('missing verifier');
    expect(text).toContain('No verifier recorded.');
    expect(text).toContain('Two gates need attention.');
  });

  test('renders provenance with title-cased keys and monospace values', () => {
    const window = render(
      createElement(EvidenceCard, {
        report: report({
          provenance: { model_key: 'test-model', seed_hash: 'abc123' },
        }),
      }),
    );
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Model Key');
    expect(text).toContain('test-model');
    expect(text).toContain('Seed Hash');
    const values = [...window.document.querySelectorAll('dd')];
    expect(values.length).toBe(2);
    for (const value of values) {
      expect(value.className).toContain('font-mono');
    }
  });

  test('shows an honest empty state when nothing is reported', () => {
    const text = textOf(createElement(EvidenceCard, { report: report() }));
    expect(text).toContain('No report evidence yet.');
  });

  test('keeps the download action', () => {
    const window = render(createElement(EvidenceCard, { report: report() }));
    const button = window.document.querySelector('button');
    expect(button?.textContent).toContain('Download JSON');
  });
});

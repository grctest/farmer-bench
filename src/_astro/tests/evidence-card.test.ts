import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  CatalogProvenanceView,
  RunListItem,
  RunReportView,
} from '../src/api/types.ts';
import {
  EvidenceCard,
  gateStateLabel,
  type ValidityRow,
  type ValiditySummary,
} from '../src/components/play/evidence-card.tsx';
import { groupedHash } from '../src/components/game/lens-library.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#evidence-card]]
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
  test('shows the run id, outcome and a verified-artifacts badge', () => {
    const text = textWithValidity({
      rows: [{ id: 'manifest', label: 'Manifest', state: 'pass' }],
      releaseReady: true,
    });
    expect(text).toContain('run-abc123');
    expect(text).toContain('completed');
    expect(text).toContain('Run artifacts verified');
  });

  test('marks a report whose run artifacts are incomplete', () => {
    const text = textWithValidity({
      rows: [{ id: 'manifest', label: 'Manifest', state: 'fail' }],
      releaseReady: false,
    });
    expect(text).toContain('Run artifacts incomplete');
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

  const register: CatalogProvenanceView = {
    provenanceHash: 'a'.repeat(64),
    counts: { total: 3, sourced: 1, decision: 1, provisional: 1, untagged: 0 },
    coverage: { required: 2, covered: 2, coveragePct: 100, missing: [] },
    provisionalGapTotal: 1,
    provisionalGaps: ['gap-constant'],
    uncoveredLowConfidence: [],
    retrievalBacked: [],
    constants: [
      {
        id: 'sourced-constant',
        tag: 'sourced',
        domain: 'weather',
        unit: 'mm',
        value: null,
        registerEntry: 'noaa_ncei_normals: weather normals',
        testId: 'weather-band',
        decision: null,
        decisionExpiresOn: null,
      },
      {
        id: 'decision-constant',
        tag: 'decision',
        domain: 'agronomy',
        unit: 'pH',
        value: '5.8',
        registerEntry: 'decision accept (soil-ph-optimum, until 2027-12-31)',
        testId: null,
        decision: 'accept',
        decisionExpiresOn: '2027-12-31',
      },
      {
        id: 'provisional-constant',
        tag: 'provisional',
        domain: 'weather',
        unit: 'mm/year',
        value: '805 mm/year',
        registerEntry: 'provisional weather-normals-unverified (weather)',
        testId: null,
        decision: null,
        decisionExpiresOn: null,
      },
    ],
    truncated: 0,
    standing: 'advisory',
  };

  test('renders the catalog provenance register as advisory evidence', () => {
    const text = textOf(
      createElement(EvidenceCard, {
        report: report({ catalogProvenance: register }),
      }),
    );
    expect(text).toContain('Catalog provenance');
    expect(text).toContain('advisory evidence, not a gate');
    expect(text).toContain(groupedHash(register.provenanceHash));
    expect(text).toContain('Current register hash');
    expect(text).toContain('it is not a hash the run recorded');
    expect(text).toContain('Run-scoped tag split');
    expect(text).toContain('Sourced 1');
    expect(text).toContain('Decision 1');
    expect(text).toContain('Provisional 1');
    expect(text).toContain('Untagged 0');
    expect(text).toContain('2 / 2');
    expect(text).toContain('every required constant has a register row');
    expect(text).toContain('every low-confidence source row is enumerated');
    expect(text).toContain('gap-constant');
    expect(text).toContain('sourced-constant');
    expect(text).toContain('decision-constant');
    expect(text).toContain('accept until 2027-12-31');
    expect(text).toContain('Test id: weather-band');
    expect(text).toContain('No retrieval evidence recorded');
  });

  test('marks retrieval-backed constants', () => {
    const text = textOf(
      createElement(EvidenceCard, {
        report: report({
          catalogProvenance: {
            ...register,
            retrievalBacked: ['sourced-constant'],
          },
        }),
      }),
    );
    expect(text).toContain('Retrieval evidence recorded');
    expect(text).toContain('No retrieval evidence recorded');
  });

  test('filters to the attention rows first when a constant is untagged', () => {
    const text = textOf(
      createElement(EvidenceCard, {
        report: report({
          catalogProvenance: {
            ...register,
            counts: { ...register.counts, untagged: 1 },
            constants: [
              ...register.constants,
              {
                id: 'untagged-constant',
                tag: 'untagged',
                domain: null,
                unit: null,
                value: null,
                registerEntry: null,
                testId: null,
                decision: null,
                decisionExpiresOn: null,
              },
            ],
          },
        }),
      }),
    );
    expect(text).toContain('Needs attention only');
    expect(text).toContain('Showing 2 of 4 - 2 hidden');
    expect(text).toContain('untagged-constant');
    expect(text).not.toContain('decision-constant');
  });

  test('names an untagged constant instead of giving it a default tag', () => {
    const text = textOf(
      createElement(EvidenceCard, {
        report: report({
          catalogProvenance: {
            ...register,
            counts: { ...register.counts, untagged: 1, provisional: 0 },
            constants: [
              {
                id: 'untagged-constant',
                tag: 'untagged',
                domain: null,
                unit: null,
                value: null,
                registerEntry: null,
                testId: null,
                decision: null,
                decisionExpiresOn: null,
              },
            ],
          },
        }),
      }),
    );
    expect(text).toContain('Untagged 1');
    expect(text).toContain('untagged-constant');
    expect(text).toContain(
      'No source or provisional entry covers this constant',
    );
  });

  test('omits the catalog section when the server does not report one', () => {
    const text = textOf(createElement(EvidenceCard, { report: report() }));
    expect(text).not.toContain('Catalog provenance');
  });
});

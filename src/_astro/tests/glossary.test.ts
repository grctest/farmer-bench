import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { GlossaryDialog } from '../src/components/game/glossary-dialog.tsx';
import {
  GLOSSARY,
  glossaryMatch,
  searchGlossary,
} from '../src/game/glossary.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#glossary]]
function textOf(element: ReturnType<typeof createElement>): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window.document.body.textContent ?? '';
}

describe('glossary', () => {
  test('searches term, aliases and definitions', () => {
    expect(searchGlossary('basis').map((term) => term.id)).toContain('basis');
    expect(
      searchGlossary('total mixed ration').map((term) => term.id),
    ).toContain('tmr');
    expect(searchGlossary('mould toxins').map((term) => term.id)).toContain(
      'mycotoxin',
    );
  });

  test('filters by category', () => {
    const money = searchGlossary('', 'money');
    expect(money.length).toBeGreaterThan(0);
    expect(money.every((term) => term.category === 'money')).toBe(true);
  });

  test('matches an exact term or alias', () => {
    expect(glossaryMatch('NAV')?.id).toBe('nav');
    expect(glossaryMatch('net worth')?.id).toBe('nav');
    expect(glossaryMatch('nothing here')).toBeUndefined();
  });

  test('every entry has a definition and unique id', () => {
    const ids = new Set(GLOSSARY.map((term) => term.id));
    expect(ids.size).toBe(GLOSSARY.length);
    expect(GLOSSARY.every((term) => term.definition.length > 20)).toBe(true);
  });

  test('defines the people, contract and spray-limit terms', () => {
    for (const query of [
      'span of control',
      'overtime',
      'CDL',
      'axle',
      'PHI',
      'REI',
      'lien',
      'covenant',
      'clawback',
    ]) {
      expect(glossaryMatch(query)).toBeDefined();
    }
  });

  test('defines the nutrient, water and sensor terms', () => {
    for (const query of [
      'nitrogen',
      'leaching',
      'split application',
      'MRTN',
      'P2O5',
      'build-up',
      'lime',
      'pH band',
      'incorporation',
      'runoff',
    ]) {
      expect(glossaryMatch(query)).toBeDefined();
    }
  });

  test('defines the spatial layer, strip and day-close terms', () => {
    for (const query of [
      'burn',
      'day close',
      'quality channel',
      'sensitivity',
      'layer',
      'headland',
      'zone strip',
    ]) {
      expect(glossaryMatch(query)).toBeDefined();
    }
  });

  test('defines the town-board information terms', () => {
    for (const query of [
      'rumour',
      'reliability band',
      'knowledge flag',
      'town event',
    ]) {
      expect(glossaryMatch(query)).toBeDefined();
    }
    expect(searchGlossary('', 'information').length).toBeGreaterThan(0);
  });
});

describe('handbook dialog', () => {
  test('renders matching terms with their category', () => {
    const text = textOf(
      createElement(GlossaryDialog, {
        open: true,
        initialQuery: 'dockage',
        onClose: () => undefined,
      }),
    );
    expect(text).toContain('Farm handbook');
    expect(text).toContain('Dockage');
    expect(text).toContain('crops');
  });

  test('renders an empty state for no match', () => {
    const text = textOf(
      createElement(GlossaryDialog, {
        open: true,
        initialQuery: 'zzzzzz',
        onClose: () => undefined,
      }),
    );
    expect(text).toContain('No term matches');
  });
});

describe('recent feature terms', () => {
  test('defines parasite, apiary, stand, covenant and market terms', () => {
    for (const query of [
      'parasite load',
      'worm burden',
      'drench',
      'deworming',
      'days to clean',
      'varroa treatment window',
      'mite window',
      'final stand fraction',
      'final stand',
      'covenant cure',
      'cure by day',
      'market rhythm',
    ]) {
      expect(glossaryMatch(query)).toBeDefined();
    }
  });

  test('keeps the new terms in their domains', () => {
    expect(glossaryMatch('parasite load')?.category).toBe('animals');
    expect(glossaryMatch('drench')?.category).toBe('animals');
    expect(glossaryMatch('varroa treatment window')?.category).toBe('animals');
    expect(glossaryMatch('final stand fraction')?.category).toBe('crops');
    expect(glossaryMatch('covenant cure')?.category).toBe('money');
    expect(glossaryMatch('market rhythm')?.category).toBe('market');
  });
});

describe('terms in hints', () => {
  test('finds mentioned terms and caps the list', async () => {
    const { glossaryTermsIn } = await import('../src/game/glossary.ts');
    const found = glossaryTermsIn(
      'Treatment creates a withdrawal window; check moisture and dockage before sale.',
    );
    expect(found.map((term) => term.id)).toContain('withdrawal');
    expect(found.length).toBeLessThanOrEqual(4);
    expect(glossaryTermsIn('')).toEqual([]);
  });
});

describe('sprayer and seed production terms', () => {
  test('defines the sprayer hygiene and seed identity vocabulary', () => {
    for (const query of [
      'rinsate',
      'buffer',
      'mode of action',
      'seed SKU',
      'isolation distance',
      'refuge',
      'seed purity',
      'relicense seed',
      'trait licence',
    ]) {
      expect(glossaryMatch(query)).toBeDefined();
    }
  });
});

describe('pasture terms', () => {
  test('defines AUM, rest, residual and stocking density', () => {
    for (const query of [
      'AUM',
      'animal-unit month',
      'rest',
      'rest days',
      'residual',
      'stocking density',
      'AU per ha',
    ]) {
      expect(glossaryMatch(query)).toBeDefined();
    }
  });
});

describe('terms in hints - short aliases', () => {
  test('a one-letter alias does not match every sentence', async () => {
    const { glossaryTermsIn } = await import('../src/game/glossary.ts');
    expect(
      glossaryTermsIn('Hire a worker. New hires ramp up for 14 days.'),
    ).toEqual([]);
    expect(glossaryTermsIn('Nitrogen loss after rain.')).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'nitrogen' })]),
    );
  });

  test('two-letter aliases need word boundaries', async () => {
    const { glossaryTermsIn } = await import('../src/game/glossary.ts');
    expect(glossaryTermsIn('Because the fence broke.')).toEqual([]);
    expect(glossaryTermsIn('Stocking 2 au per acre.')).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: 'animal-unit' })]),
    );
  });
});

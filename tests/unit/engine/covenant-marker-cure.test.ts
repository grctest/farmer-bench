/** Covenant input markers are year-scoped and cleared when their cause is cured. */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  COVENANT_NEW_DEBT_MARKER,
  covenantMarkerKey,
  withCovenantMarker,
} from '../../../src/farmbench/engine/credit.ts';
import {
  checkLenderCovenants,
  covenantInputsFromState,
  LENDER_PACKAGE_DOCUMENTS,
  recordLienRelease,
} from '../../../src/farmbench/engine/lender.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#p1-lien-covenants]]
const catalog = await loadCatalogBundle();

describe('covenant marker cure', () => {
  test('a marker breaches only in the year it was recorded', () => {
    const base = buildStartingState(catalog);
    const marked = withCovenantMarker(base, COVENANT_NEW_DEBT_MARKER);
    expect(
      covenantInputsFromState(marked, 1_000_000).newDebtWithoutConsent,
    ).toBe(true);
    const nextYear = {
      ...marked,
      clock: { ...marked.clock, yearIndex: marked.clock.yearIndex + 1 },
    };
    expect(
      covenantInputsFromState(nextYear, 1_000_000).newDebtWithoutConsent,
    ).toBe(false);
  });

  test('a granted waiver prices the breach once and keeps the breach input marker', () => {
    const base = buildStartingState(catalog);
    const marked = withCovenantMarker(base, COVENANT_NEW_DEBT_MARKER);
    const clock = { ...marked.clock, day: 306, phase: 'night' as const };
    const checked = checkLenderCovenants(marked, clock, 1_000_000);
    const applications = checked.programsState?.applications ?? [];
    // The waiver prices the breach; deleting the input marker would excuse the
    // violation before the cure window can default the line.
    expect(
      applications.includes(
        covenantMarkerKey(COVENANT_NEW_DEBT_MARKER, marked.clock.yearIndex),
      ),
    ).toBe(true);
    expect(
      applications.some((entry) => entry.startsWith('covenant_waiver:')),
    ).toBe(true);
    expect(
      checked.notices.some((notice) => notice.code === 'COVENANT_BREACH'),
    ).toBe(true);
  });

  test('a lien release clears the current-year collateral-sale marker', () => {
    const applications = [
      'collateral_pledge:LOT-1',
      'lender_payoff:LOT-1',
      covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 0),
    ];
    const released = recordLienRelease(applications, 'LOT-1', 0);
    expect(released).toContain('lien_release:LOT-1');
    expect(
      released.some((entry) =>
        entry.startsWith(`${COVENANT_COLLATERAL_SALE_MARKER}:`),
      ),
    ).toBe(false);
  });

  test('a lien release in a later year keeps a prior-year collateral-sale marker', () => {
    const applications = [
      'collateral_pledge:LOT-1',
      'lender_payoff:LOT-1',
      covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 0),
      covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 1),
    ];
    const released = recordLienRelease(applications, 'LOT-1', 1);
    expect(released).toContain('lien_release:LOT-1');
    expect(
      released.includes(covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 0)),
    ).toBe(true);
    expect(
      released.includes(covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, 1)),
    ).toBe(false);
  });

  test('lender consent reads only the current year collateral-sale marker', () => {
    const base = buildStartingState(catalog);
    const borrow = findTool('borrow_operating_line');
    if (borrow === undefined) throw new Error('missing borrow_operating_line');
    const yearIndex = base.clock.yearIndex + 1;
    const clock = {
      yearIndex,
      day: 1,
      phase: 'morning' as const,
      ticks: yearIndex * 365 * 4,
    };
    const documents = LENDER_PACKAGE_DOCUMENTS.map((document) =>
      document === 'cash_flow_projection'
        ? `lender_doc:${yearIndex}:${document}:verified`
        : `lender_doc:${yearIndex}:${document}`,
    );
    const invoke = (markerYearIndex: number) =>
      borrow.invoke(
        {
          ...base,
          clock,
          programsState: {
            applications: [
              ...documents,
              covenantMarkerKey(
                COVENANT_COLLATERAL_SALE_MARKER,
                markerYearIndex,
              ),
            ],
            funds: {},
          },
        },
        { amountCents: 1_000, consent: true },
        { seed: 'covenant-marker-cure', catalog },
      );
    const stale = invoke(yearIndex - 1);
    expect(stale.code).toBe('OK');
    expect((stale.data as { consentGranted: boolean }).consentGranted).toBe(
      true,
    );
    expect(stale.state.programsState?.applications).toContain(
      `lender_consent:new_debt:${yearIndex}`,
    );
    expect(stale.state.programsState?.applications).not.toContain(
      covenantMarkerKey(COVENANT_NEW_DEBT_MARKER, yearIndex),
    );
    const current = invoke(yearIndex);
    expect((current.data as { consentGranted: boolean }).consentGranted).toBe(
      false,
    );
    expect(current.state.programsState?.applications).toContain(
      covenantMarkerKey(COVENANT_NEW_DEBT_MARKER, yearIndex),
    );
  });
});

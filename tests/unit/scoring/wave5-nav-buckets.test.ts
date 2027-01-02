/** Wave 5: land-enterprise and certification NAV buckets settle once. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  certificationReinstatementFeeCents,
  suspendCertification,
} from '../../../src/farmbench/engine/certifications.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  enrollLandEnterprise,
  terminateLandEnterprise,
} from '../../../src/farmbench/engine/land-enterprises.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeDetailedNav,
  computeNav,
  reconcileNavBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function dataOf(result: { readonly data?: unknown }): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

// @lat: [[scoring#NAV and outcomes#Optional NAV buckets and settlement posting]]
describe('land-enterprise NAV settles once', () => {
  test('enrollment moves NAV exactly once through cash and the audit bucket stays out of the total', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const before = computeNav(state);
    const enrolled = enrollLandEnterprise(
      state,
      field.id,
      'hunting_lease',
      Math.min(10, field.acres),
      state.clock,
    );
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const payment = enrolled.data.amountCents;
    expect(payment).toBeGreaterThan(0);

    const after = computeNav(enrolled.state);
    expect(after.cash - before.cash).toBe(payment);
    expect(accountBalanceCents(enrolled.state.ledger, 'cash')).toBe(
      enrolled.state.finance.cashCents,
    );
    expect(after.total - before.total).toBe(payment);
    // Enrollment-time payment authority books the whole payment into cash, so
    // there is no receivable left to carry: the memo bucket stays at zero
    // rather than labelling the same cash a second time (CF-08).
    expect(after.landEnterpriseReceivable).toBe(0);
    expect(after.total).toBe(before.total + payment);
    expect(reconcileNavBreakdown(after).balanced).toBe(true);

    const ended = terminateLandEnterprise(
      enrolled.state,
      enrolled.data.enrollment.id,
      enrolled.state.clock,
    );
    if (!ended.ok) throw new TypeError('terminate failed');
    const clawback = -ended.data.amountCents;
    const settled = computeNav(ended.state);
    expect(settled.total).toBe(after.total - clawback);
    expect(settled.landEnterpriseReceivable).toBe(0);
  });
});

// @lat: [[scoring#NAV and outcomes#Optional NAV buckets and settlement posting]]
describe('certification NAV matches the fee ledger', () => {
  test('a certified fee is carried once and a suspension adds only the unpaid reinstatement fee', async () => {
    const run = await createRun({ seed: 'wave5-certification-nav' });
    const session = createSession(run);
    const before = computeNav(run.state);
    const cashBefore = run.state.finance.cashCents;
    const marketingBefore = accountBalanceCents(run.state.ledger, 'marketing');

    const applied = await invokeTool(session, 'apply_certification', {
      certification: 'organic_transitional',
      acres: 10,
    });
    expect(applied.code).toBe('OK');
    const appliedData = dataOf(applied);
    const feeCents = Number(appliedData['feeCents']);
    const applicationId = String(appliedData['applicationId']);
    expect(feeCents).toBeGreaterThan(0);
    // The ledger holds exactly the application fee the bucket capitalizes.
    expect(
      accountBalanceCents(session.run.state.ledger, 'marketing') -
        marketingBefore,
    ).toBe(feeCents);
    expect(session.run.state.finance.cashCents).toBe(cashBefore - feeCents);

    const certified = computeDetailedNav(session.run.state);
    expect(certified.certificationNavCents).toBe(feeCents);
    // Cash paid the fee and the certified bucket carries it back: one fee,
    // one place, so enrolment is NAV-neutral rather than a second asset.
    expect(certified.total).toBe(before.total);

    const application =
      session.run.state.extendedSystems?.certifications?.applications.find(
        (entry) => entry.id === applicationId,
      );
    if (application === undefined) throw new TypeError('missing application');
    const definition = run.catalog.certifications.certifications.find(
      (entry) => entry.id === application.certificationId,
    );
    if (definition === undefined) throw new TypeError('missing definition');
    expect(feeCents).toBe(
      Math.round(definition.fee_cents_per_acre * application.acres),
    );

    const suspendedState = {
      ...session.run.state,
      extendedSystems: {
        ...session.run.state.extendedSystems,
        certifications: suspendCertification(
          session.run.state.extendedSystems?.certifications,
          applicationId,
          session.run.state.clock,
        ),
      },
    };
    const suspended = computeDetailedNav(suspendedState);
    // The negative leg is the reinstatement fee still owed, not a repost of
    // the paid application fee: the ledger and cash do not move on suspension.
    expect(suspended.certificationNavCents).toBe(
      -certificationReinstatementFeeCents(definition, application.acres),
    );
    expect(suspended.certificationNavCents).toBe(-feeCents);
    expect(suspendedState.ledger).toBe(session.run.state.ledger);
    expect(suspendedState.finance.cashCents).toBe(cashBefore - feeCents);
    expect(suspended.total).toBe(before.total - 2 * feeCents);
    expect(reconcileNavBreakdown(suspended).balanced).toBe(true);
  });
});

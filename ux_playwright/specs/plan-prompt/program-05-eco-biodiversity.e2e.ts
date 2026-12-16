import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Biodiversity ecosystem program - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Ecosystems card featuring biodiversity
 * when the farm has set-aside or intercropped habitat; a habitat-strip chip on
 * the farm map; the enrollment wizard; an imagery-freshness chip; the
 * five-year timeline.
 *
 * Analysis (Partially supported): the engine can enroll habitat acres, check
 * remote-sensing imagery freshness, verify habitat-acre-year credits and claw
 * back on exit, but the dashboard has no habitat map, no imagery-freshness
 * chip, no five-year timeline and no certification-collision decision.
 *
 * Results (prompt_results/entity-readiness/programs/eco-biodiversity):
 * partially functional; findings 0 critical, 1 high, 7 medium, 4 low - EB-01
 * the same acre-year can be paid twice, EB-02 remote-sensing evidence is
 * advisory only, EB-03 the season tool shrinks the 5-year term, EB-07 one
 * habitat acre can back both a certification and a credit; 40 acres yield 40
 * habitat-acre-years = 88,000c against a 16,000c fee.
 */
const prompt = loadPrompt('plan-prompt/program-05-eco-biodiversity.md');

/** Open the Programs desk, where the biodiversity program lives. */
async function programs(page: Page) {
  await openOffice(page, 'Programs');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('button', { name: 'Guided application' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can enroll habitat acres and see the unit, rate, term and fee without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await expect(office.getByText('Program records', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no biodiversity card exists - nothing renders habitat-acre-year, the rate, the five-year term or the per-acre fee; only the generic program list does; EB-06 confirms get_ecosystem_markets does not enumerate programs or terms, so the id eco-biodiversity must be known from outside the tool surface',
    );
    await expect(office.getByText(/habitat-acre-year/i).first()).toBeVisible();
    await plainLanguage(page);
  });

  test('Habitat practice and fresh remote-sensing evidence are required and shown as real records.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no habitat practice or imagery evidence is shown - freshness is decided engine-side and never displayed as a capture date or age; EB-02 shows a missing imagery order only adds 5% uncertainty and marks the result advisory, so credits still issue without any imagery',
    );
    await expect(office.getByText(/captured day \d+/i)).toBeVisible();
  });

  test('The five-year term and early-exit clawback are explained before enrollment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no enrollment wizard shows the five-year term, and the clawback on exit has no preview component; EB-03 shows the in-season tool persists a 1-year term and 1-year permanence, so the five-year commitment is never experienced when using it',
    );
    await expect(office.getByText(/five-year term/i)).toBeVisible();
  });

  test('A stacking conflict with carbon or water quality is blocked and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: a conflict is only a shared-field warning or a code - no stacking panel shows the other contract and explains the block; EB-08 notes the documented programStackingAllowed is not the ecosystem gate, and the catalog-term enrollment tool never calls ecosystemStackingConflict',
    );
    await expect(office.getByText(/stacking/i).first()).toBeVisible();
  });

  test('A pollinator-certification overlap is surfaced as its own decision, not hidden inside a generic conflict.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no certification-overlap row exists - certification records live in the Certification desk and nothing checks them against a habitat enrollment; EB-07 confirms one habitat acre can back both a pollinator-friendly certification and a biodiversity credit with no collision control',
    );
    await expect(
      office.getByText(/pollinator-friendly certification/i),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Keep certification' }),
    ).toBeVisible();
  });

  test('Payment posts once per acre-year and the NAV change is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no payment is posted and no NAV delta is shown for a biodiversity credit; EB-10 subtracts the already-expensed registry fee from NAV and does not net the pending clawback, and EB-11 leaves the manual settle as a free-text note',
    );
    await expect(office.getByText(/NAV delta/i)).toBeVisible();
  });

  test('The habitat strip is visible on the map and in text form.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no habitat strip exists on the farm map, and no text-equivalent strip list is rendered',
    );
    await expect(office.getByText(/habitat strip/i).first()).toBeVisible();
  });

  test('Contract, imagery history and payments survive the year boundary and are inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no contract exists, so there is no imagery history or payment record surviving a year boundary; EB-04 lets a cancelled or expired record verify again, and EB-12 shows the Night auto-settlement cannot fire inside a 365-day horizon',
    );
    await expect(office.getByText(/imagery history/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the map view, wizard or receipt; every number carries its unit (`habitat-acre-year`, acres, $).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no map view, wizard or receipt exists, application ids print in mono, and no credit number is shown with its habitat-acre-year unit',
    );
    await expect(office.getByText(/habitat-acre-year/i).first()).toBeVisible();
  });

  test('The wizard previews habitat acres, fee, expected credits, five-year term, stacking and certification results before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    await office.getByRole('button', { name: 'Guided application' }).click();
    await expect(
      office.getByText('Program application', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic application wizard previews only echoed plan lines - no habitat acres, fee, expected credits, five-year term or certification result; EB-05 makes measurement uncertainty a caller argument defaulting to zero rather than a property of the imagery evidence',
    );
    await expect(office.getByText(/estimate until verified/i)).toBeVisible();
  });

  test('Enrolling and verifying each end in a receipt stage with a next step, and the NAV delta is announced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: nothing can be enrolled or verified, so no receipt stage with a next step exists and no NAV delta is announced',
    );
    await expect(office.getByText(/added to NAV/i)).toBeVisible();
  });

  test('Verify is never disabled without the reason and the capture date beside it; missing habitat reads "not recorded", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await programs(page);
    test.fail(
      true,
      'gap: no verify action or habitat acre readout exists, so neither the capture-date reason nor a "not recorded" value is shown',
    );
    await expect(office.getByText(/not recorded/i).first()).toBeVisible();
  });

  test('The habitat overlay has a text equivalent and at 360 px no horizontal overflow; targets are 44 px, axe is clean, and a test names the certification-overlap decision.', async ({
    page,
  }) => {
    await startFarm(page);
    await programs(page);
    test.fail(
      true,
      'gap: no habitat overlay exists, and the certification-overlap decision cannot be named',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByRole('button', { name: 'Keep certification' }),
    ).toBeVisible();
  });
});

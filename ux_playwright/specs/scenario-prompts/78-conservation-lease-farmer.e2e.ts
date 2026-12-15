import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Conservation-lease farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Land desk with an Enterprises tab; a
 * parcel card with enrolled acres; an enrollment dialog; a duty calendar; a
 * clawback preview; a termination dialog; a payment history; an
 * opportunity-cost comparison; suggestion cards and journal/inbox lines.
 */
const prompt = loadPrompt('scenario-prompts/78-conservation-lease-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The enrollment dialog states the payment, the restricted acres, the duties and the clawback before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Land desk has no Enterprises tab and no enrollment dialog, so payment, restricted acres, duties and clawback are never stated together',
    );
    await expect(office.getByRole('dialog', { name: /enroll/i })).toBeVisible();
  });

  test('A conservation easement stops cropping on the enrolled acres and a hunting lease does not.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Easements table exists on the desk...
    await expect(office.getByText('Easements').first()).toBeVisible();
    // ...but no enrollment states each kind's restriction.
    test.fail(
      true,
      'gap: there is no enrollment to compare kinds; the Easements table lists encumbrances without a per-kind cropping restriction',
    );
    await expect(office.getByText(/no cropping/i).first()).toBeVisible();
  });

  test('Every duty has a due date, an acknowledgement state and a consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk lists lease obligations...
    await expect(office.getByText('Lease obligations').first()).toBeVisible();
    // ...but with no acknowledgement state or consequence per duty.
    test.fail(
      true,
      'gap: lease obligations are deadline lines only - no acknowledgement state and no consequence of a miss',
    );
    await expect(office.getByText(/acknowledg/i).first()).toBeVisible();
  });

  test('Termination previews the clawback and the cash available.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no termination dialog, so a clawback and the cash available are never previewed',
    );
    await expect(office.getByText(/clawback/i).first()).toBeVisible();
  });

  test('The payment appears once in cash and NAV, and the history says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no payment history and no statement that an annual payment is counted once in cash and NAV',
    );
    await expect(
      office.getByRole('region', { name: /payment history/i }),
    ).toBeVisible();
  });

  test('The opportunity-cost comparison labels its crop estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no opportunity-cost comparison of annual payment against crop contribution',
    );
    await expect(office.getByText(/crop contribution/i).first()).toBeVisible();
  });

  test('Any value the engine does not publish - a future payment, a NAV attribution - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    // ...but no future payment or NAV attribution shows an unavailable state.
    test.fail(
      true,
      'gap: future payment and NAV attribution have no surface at all, so their unavailable state cannot be shown',
    );
    await expect(office.getByText(/not published|unavailable/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or enterprise id appears on the enrollment dialog; kinds and fields are labelled choices.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment dialog with labelled kind and field choices',
    );
    await expect(
      office.getByRole('combobox', { name: /kind/i }),
    ).toBeVisible();
  });

  test('Acres is a bounded whole number with its unit and default, and the annual payment updates from it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment acres control, so no bounds, unit, default or live annual payment exists',
    );
    await expect(office.getByRole('slider', { name: /acres/i })).toBeVisible();
  });

  test('An ineligible kind is disabled with its reason, and a missing payment band reads "not published", never $0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no kind picker, so no kind can be disabled with a reason and no payment band can read "not published"',
    );
    await expect(office.getByText(/band not published/i).first()).toBeVisible();
  });

  test('The review shows payment, restricted acres, duties, clawback and foregone crop before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment review stage and no in-dialog receipt restating payment, restricted acres, duties, clawback and foregone crop',
    );
    await expect(office.getByRole('button', { name: 'Review' })).toBeVisible();
  });

  test('At 360 px both dialogs have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the parcel card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Land desk', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment or termination dialog to measure at 360 px, axe-scan, or close with Escape and focus return to a parcel card',
    );
    await expect(
      office.getByRole('region', { name: /enrollment/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});

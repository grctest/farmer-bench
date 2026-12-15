import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Land-and-capital expansion farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Land desk with a parcel map, a lease
 * board, the auction sheet, the water card and the expansion ledger; the
 * Finance desk for credit and covenants; the Workforce panel for machinery and
 * contractor capacity.
 */
const prompt = loadPrompt('scenario-prompts/11-land-expansion-leasing-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A lease row shows structure, rent or share basis, next installment and notice window with days remaining.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: lease rows print acres, rent and a notice-days badge, but no rent/share basis, next installment or notice-window countdown with days remaining',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/next installment/i)).toBeVisible();
  });

  test('An auction preview shows reserve context, competitor bids, fees and closing costs before a bid is confirmed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the auction sheet lists reserve and opening bid, but there is no bid preview with competitor bids, fees or closing costs before confirmation',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Land auctions/)).toBeVisible();
    await expect(office.getByText(/closing costs/i)).toBeVisible();
  });

  test('Acquired or leased acres materialize as plantable fields with visible ids, and no parcel is listed twice.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a parcel card lists fields, but there is no acquisition receipt showing the materialized plantable fields and a no-double-listing check',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/plantable fields?/i)).toBeVisible();
  });

  test('A liened parcel cannot be sold from the UI, and the block names the loan and the release action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Land desk does not show a lien on a parcel or block its sale with the loan and release action named',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cannot be sold until/i)).toBeVisible();
  });

  test('Water rights show source, volume left and curtailment, and a curtailed right blocks irrigation with a reason.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Water desk publishes curtailment, but the right does not show volume left beside it and no blocked-irrigation reason is stated on the Land desk',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/volume left/i)).toBeVisible();
  });

  test('A burst pipe or failed infrastructure asset is visible with repair cost and the fields it blocks.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Water desk can flag a burst pipe and repair cost, but it does not name the fields the failure blocks',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/burst pipe/i).first()).toBeVisible();
    await expect(office.getByText(/fields? blocked/i)).toBeVisible();
  });

  test('Rent, interest, property tax and lease installments appear once on the payable wall and match the ledger.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no payable wall that reconciles rent, interest, property tax and lease installments once against the ledger',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/payable wall/i)).toBeVisible();
  });

  test('NAV after an acquisition separates land, machinery, water, automation, cash and debt.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Finance desk shows a single NAV figure; the acquisition receipt does not split it into land, machinery, water, automation, cash and debt',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/automation/i)).toBeVisible();
  });

  test('No tool name, JSON or internal loan id on the Land desk; a lien reads "First Ag - loan L-12".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no lien line identifies a lender and loan as "First Ag - loan L-12"; the desk still prints record ids in monospace',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/loan L-12/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: bid within cash plus headroom, acres, $/acre, mm, kWh and %, with term and installment defaults.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no bid control is bounded by cash plus headroom, and mm, kWh and % figures are not labelled together on one acquisition surface',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\bmm\b/)).toBeVisible();
  });

  test('The deal is visible before commitment: price or rent, fees, closing costs, cash and debt effect, and the deadline it lands against.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no acquisition preview puts price or rent, fees, closing costs, cash and debt effect and the deadline on one sheet',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cash before/i)).toBeVisible();
  });

  test('The acquisition ends in an in-dialog receipt with the NAV buckets separated, and a flex rent is marked estimate until settled.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the acquisition receipt does not separate NAV buckets and no lease row marks a flex rent as an estimate until settlement',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/estimate until settled/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names the notice-window countdown and the lien block.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no notice-window countdown or lien block on the Land desk to name in the 360 px and axe test',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/notice window/i)).toBeVisible();
  });
});

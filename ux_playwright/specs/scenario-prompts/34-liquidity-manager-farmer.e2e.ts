import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Liquidity-manager farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk with a "Cash room" header,
 * the payable wall, the credit card stack, the covenant board, the collateral
 * shelf and the alerts inbox; the Settlement desk for postings.
 */
const prompt = loadPrompt('scenario-prompts/34-liquidity-manager-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The projection is labeled payables-only and lists what it does not model.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no cash projection drawer, so it is neither labelled payables-only nor lists the receivables and scheduled income it omits',
    );
    await expect(
      office.getByRole('region', { name: /^Cash projection$/ }),
    ).toBeVisible();
  });

  test('A credit preview shows rate, fees, cash in, debt after and covenant effect from engine values.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no credit dialog previews rate, fees, cash in, debt after and covenant effect together; the operating-line panel is a static readout',
    );
    await expect(
      office.getByRole('region', { name: /^Credit preview$/ }),
    ).toBeVisible();
  });

  test('Every payable row shows its date and funding source, and no high-severity alert is truncated.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: obligation rows carry a due day and an enabling tool but no funding source, and the list is capped by a scrolling max-height with no severity guarantee',
    );
    await expect(office.getByText(/funding source/i).first()).toBeVisible();
  });

  test('Covenant status shows threshold, current value, headroom and the next remedy.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no covenant board renders a threshold, current value, headroom or remedy; covenants appear only as records when reported',
    );
    await expect(
      office.getByRole('region', { name: /^Covenant board$/ }),
    ).toBeVisible();
  });

  test('A lien block names the loan and offers the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no blocked sale names the loan behind a lien and links its release; the lender shelf lists lots and a payoff verb only',
    );
    await expect(
      office.getByRole('region', { name: /^Lien block$/ }),
    ).toBeVisible();
  });

  test('Cash and debt reconcile to the ledger after every borrowing or repayment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown').first()).toBeVisible();
    test.fail(
      true,
      'gap: the NAV residual check reconciles assets and liabilities, but no per-transaction receipt reconciles cash and debt after a borrowing or repayment',
    );
    await expect(
      office.getByRole('region', { name: /^Posting receipt$/ }),
    ).toBeVisible();
  });

  test('The recap states solvency and the bankruptcy classification if reached, with both NAV bases.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Solvency').first()).toBeVisible();
    test.fail(
      true,
      'gap: the header states solvency only as a one-word KPI; no season recap carries the bankruptcy classification and both NAV bases',
    );
    await expect(
      office.getByRole('region', { name: /^Season recap$/ }),
    ).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the Cash room, a credit card or a receipt; the line, loan and asset are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: the obligations list prints the enabling tool name verbatim in a mono chip on the Cash room',
    );
    await plainLanguage(page);
  });

  test('Every amount is bounded by the headroom or balance, unit-labelled, and defaulted to a defensible value; an over-limit entry shows its error at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: no draw or repay amount field is rendered with a bound, a $ unit and a default; the desk only prints the line readout',
    );
    await expect(
      office.getByRole('region', { name: /^Credit dialog$/ }),
    ).toBeVisible();
  });

  test("Cash, debt, headroom and covenant state sit next to the choice, and the projection's payables-only scope is visible on the drawer itself.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no credit choice carrying cash, debt, headroom and covenant state beside it, and no projection drawer to scope',
    );
    await expect(
      office.getByRole('region', { name: /^Credit card stack$/ }),
    ).toBeVisible();
  });

  test('A borrowing ends in an in-dialog receipt, and a test names it: drawing the line updates cash and debt together and the covenant headroom after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: no borrowing receipt shows cash and debt settling together with covenant headroom after',
    );
    await expect(
      office.getByRole('region', { name: /^Borrowing receipt$/ }),
    ).toBeVisible();
  });
});

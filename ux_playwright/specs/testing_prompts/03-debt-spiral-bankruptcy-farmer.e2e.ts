import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Debt-spiral / bankruptcy farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance desk (cash, debt, NAV cards), the
 * Payables wall, the Lender desk (credit request, covenant detail, collateral
 * pledge/release), Settlement desk (last Night ticket), and the Integrity
 * desk's distress summary.
 */
const prompt = loadPrompt('testing_prompts/03-debt-spiral-bankruptcy-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A credit denial names each failing signal and the change that would flip it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    test.fail(
      true,
      'gap: the lender shelf shows advance, receipts and covenant day but no credit decision card - a denial never lists the failing signal or the change that would flip it',
    );
    await expect(office.getByText(/would flip|what would change/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('The payable wall and the forecast show the shortfall before it arrives, with estimates labeled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Obligations panel lists deadlines and amounts but there is no projected cash-flow forecast, no shortfall day and no estimate labels on a curve',
    );
    await expect(office.getByText(/shortfall/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Interest and penalties post exactly once per Night and reconcile to the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: no Night settlement ticket itemizes interest and penalties with a once-only marker and a reconcile check to the ledger',
    );
    await expect(office.getByText(/posted once|once per (night|pass)/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('A lien is visible on the asset and on any blocked sale, with the release path.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Collateral').first()).toBeVisible();
    await expect(office.getByText('Covenants').first()).toBeVisible();
    test.fail(
      true,
      'gap: the collateral table shows a lien per asset but no sale is shown blocked by it, and the release path exists only as a payoff button on a pledged lot',
    );
    await expect(office.getByText(/release the lien/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The bankruptcy reason is identical in the refusal, the snapshot and the score.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: 'Guided haul & settle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no terminal check is published in the refusal, the snapshot and the score, so the reasons cannot be compared',
    );
    await expect(office.getByText(/refusal.*snapshot|snapshot.*score/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A repayment that clears a covenant is shown clearing it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Covenants').first()).toBeVisible();
    test.fail(
      true,
      'gap: the covenant panel lists metrics and headroom but no repayment flow shows a breach clearing afterwards',
    );
    await expect(office.getByText(/clears? the covenant|covenant cleared/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('No raw tool name, JSON or account id appears on the Lender or Finance desk; products, assets and covenants are picked by human name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    test.fail(
      true,
      'gap: obligation rows print raw enabling tool names and collateral rows print raw asset ids in monospace; there is no product, asset or covenant picker by human name',
    );
    await expect(office.getByText(/human name/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Every money field is bounded, dollar-labelled and defaulted (full repayment pre-filled), and an unpublished number reads "not published", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    test.fail(
      true,
      'gap: money fields live in generic action forms with no pre-filled full repayment and no "pay all" shortcut; missing figures read "not reported", not "not published"',
    );
    await expect(office.getByText(/pay all/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test("A draw's deal block (cash before/after, new debt, covenant effect, runway delta) is visible before the confirm, and the receipt repeats it after.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    test.fail(
      true,
      'gap: no draw dialog exists with a deal block showing cash before/after, new debt, covenant effect and runway delta, and no receipt repeats it',
    );
    await expect(office.getByText(/runway/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The forecast stays visually distinct from settled ledger values, and each assumption is listed under the curve.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: no cash-flow forecast exists, so estimates are never styled apart from settled ledger values and no assumptions are listed under a curve',
    );
    await expect(office.getByText(/assumption/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The credit and terminal dialogs are keyboard-complete with Escape and focus return, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Lender shelf').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the credit and terminal dialogs do not exist to check at 360 px or with axe',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });
});

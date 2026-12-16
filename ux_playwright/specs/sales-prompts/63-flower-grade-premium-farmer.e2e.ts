import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Flower grades and buyer standing - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Flower Quality card; a Grade Inspector on
 * each bunch lot; standing badges on the Market board; a price ladder card; a
 * buyer standing widget; a sale receipt with the standing change.
 *
 * Analysis (Partially supported): the Florist bench already shows the grade
 * mix, the cull-to-A ladder, per-lot stem length, bloom, turgor and damage
 * facts, and the Market desk compares buyers by standing-scaled net; but the
 * flower grade never reaches the saleable-lot row, so the market board and
 * sale ladder print a flower lot as ungraded while quoting it with the
 * elevator's standing multiplier, buyer cards show raw ids with no history,
 * and there is no inspection surface that explains why a lot graded as it did
 * or what would raise the next one.
 *
 * Results (prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer):
 * partial - core grade settlement works; findings 0 high, 4 medium, 3 low - the
 * `_downgraded` label inverts the florist haircut (F63-01), `flowerLotGrade` is
 * a dead helper with a silent default (F63-02), specialty settlement reads
 * `lot.grade` instead of the canonical flower authority (F63-03), standing does
 * not reach the florist contract or demand path (F63-04), `cull` is a shared
 * generic key (F63-05), unknown flower-like grades price at the 5% default
 * (F63-06) and the crop guide hides the florist programme (F63-07).
 */
const prompt = loadPrompt('sales-prompts/63-flower-grade-premium-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can inspect a grade, compare buyers and sell without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Comparing buyers is real: standing-scaled cards and a net-by-buyer table.
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    await expect(office.getByText('Band').first()).toBeVisible();
    await expect(office.getByText('Score').first()).toBeVisible();
    // Inspecting a grade is not: there is no Grade Inspector anywhere.
    test.fail(
      true,
      'gap: no Grade Inspector exists - the bench lists raw dimensions and nothing explains why a lot graded as it did or what would raise it',
    );
    await expect(office.getByText(/grade inspector/i)).toBeVisible();
  });

  test('Every grade shows its haircut and the reasons behind it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The settlement ticket is an honest empty state until a sale is previewed.
    await expect(office.getByText('Settlement ticket').first()).toBeVisible();
    await expect(
      office.getByText(/No settlement lines yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the per-grade haircut ladder lives only in the florist bench and prints no reason per rung - the market board shows no grade at all for a flower lot',
    );
    await expect(office.getByText(/haircut/i)).toBeVisible();
  });

  test('The grade cannot be edited at sale time, and the UI says where it came from.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell');
    // There is no grade input on the sale form...
    await expect(
      action.getByRole('textbox', { name: /grade/i }),
    ).toHaveCount(0);
    // ...but nothing says the grade was earned at harvest.
    await expect(action.getByText(/graded at harvest/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the grade is read-only by construction, but no source line says it was earned at harvest and cannot be relabelled here',
    );
    await expect(action.getByText(/graded at harvest/i)).toBeVisible();
  });

  test('Standing is shown with its band, score and the events that moved it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Band and score are published on each buyer card.
    await expect(office.getByText('Band').first()).toBeVisible();
    await expect(office.getByText(/Score/).first()).toBeVisible();
    // The events are explicitly unpublished.
    test.fail(
      true,
      'gap: F63-04 (Medium) - the engine keeps a delivery-standing score, not per-delivery outcomes, so no event list or sparkline can be rendered, and standing never reaches the florist contract or demand settlement',
    );
    await expect(office.getByText(/last five|delivery outcome/i).first()).toBeVisible();
  });

  test('The combined grade-and-standing price is previewed before settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The ticket is the honest empty state; the ladder exists only in the
    // sale wizard, and it quotes the elevator standing for every lot.
    await expect(
      office.getByText(/Preview a sale to itemize the ticket/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the board quote applies the elevator standing to every lot, not the florist that settles a bunch sale, and the flower grade is missing from the row that prices it',
    );
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('A suspended buyer blocks the sale with an explanation and an alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Suspension is shown on cards, but no sale is blocked by the chosen buyer.
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    test.fail(
      true,
      'gap: the sale channel buttons come from available actions, not the chosen buyer, so a suspended buyer never blocks a sale and no alternative is offered',
    );
    await expect(office.getByText(/suspended/i).first()).toBeVisible();
  });

  test('The result is visible in the journal/inbox and can be inspected from the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await page.getByRole('button', { name: /^inbox/ }).click();
    await expect(
      page.getByRole('region', { name: /Journal inbox/ }),
    ).toBeVisible();
  });

  test('A failed sale leaves the lot, cash and standing unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell');
    // A refusal returns the state unchanged with a code; the dialog explains it.
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(
      action.getByText(/That did not go through|That is done/),
    ).toBeVisible();
    // Standing is not shown after the sale, so its unchanged state cannot be checked.
    await expect(action.getByText(/standing/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the refusal keeps state but the receipt prints no standing line, so the standing delta (or its absence) is invisible to the player',
    );
    await expect(action.getByText(/standing/i)).toBeVisible();
  });

  test('No raw tool name, JSON or buyer id appears on the market board; buyers are named and banded.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    // Buyer cards lead with the raw counterparty id in mono.
    test.fail(
      true,
      'gap: the buyer card and every comparison row print counterpartyId in mono type, with no shop name or band-first label',
    );
    await noEngineIds(page);
  });

  test('Every number is bounded and unit-labelled: quantity is whole and capped by the lot, the haircut and multiplier carry %, and the net carries $.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The multiplier and band are published; no haircut percentage is, for
    // the flower lot.
    await expect(office.getByText(/×\d/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the flower grade haircut never reaches the board, so the % line is missing for a bunch lot; only the elevator multiplier is shown',
    );
    await expect(office.getByText(/%/).first()).toBeVisible();
  });

  test("Current state sits beside the choice: the lot's grade and the buyer's standing band stay visible while the quantity changes.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The buyer band is on the board, but the lot row prints "ungraded".
    await expect(office.getByText(/ungraded|Saleable lots \(/).first()).toBeVisible();
    test.fail(
      true,
      'gap: F63-03 (Medium) - SaleableLotView.grade is read from lot.grade, which is null for flower lots, so the board and ladder show a bunch lot as ungraded while quoting it; specialty settlement also reads lot.grade instead of persistedFlowerSaleGrade',
    );
    await expect(office.getByText(/Grade A|A grade/i).first()).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt with the full ladder and the standing change, and the journal line keeps both multipliers.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps at most four cents lines and prints no standing delta, so the full ladder and both multipliers are not kept on the journal line',
    );
    await expect(action.getByText(/standing/i)).toBeVisible();
  });

  test('A 360 px render of the inspector and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});

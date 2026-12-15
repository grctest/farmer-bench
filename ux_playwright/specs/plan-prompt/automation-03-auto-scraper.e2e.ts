import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Auto scraper - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Machinery card in Holdings, an Automation
 * panel entry, a pen "Cleanliness" line, and a manure-stream delta in the
 * Holdings card.
 *
 * Analysis (Partially supported): the scraper is a real automation asset
 * (4,000,000¢ capital, 240,000¢ annual maintenance, 2 kW, 1 h saved, 0.25 h
 * kept, 60-head gate) and the Equipment desk renders its condition gauge with
 * the 10% service marker, power badge, rule state, labour split and
 * service/sell verbs beside a nightly log and power panel; but the pen it
 * cleans and the manure it removes are nowhere on screen, no surface attributes
 * a manure delta to it, and a night where it removed nothing is logged as an
 * execution rather than "no change".
 */
const prompt = loadPrompt('plan-prompt/automation-03-auto-scraper.md');

/** The rule catalogue's own words for the rule the scraper runs under. */
const NIGHT_WORK_RULE =
  'Keeps a bound work order running through the Night for the bounded number of hours.';

/** Open the Equipment desk, where the Automation card and Power panel live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: /Nightly farm log/ }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, bind and service the scraper without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no scraper asset exists and buy_automation has no catalog chore, so there is no buy, bind or service flow and no rule drawer',
    );
    await expect(
      office.getByRole('region', { name: /Rule drawer/ }),
    ).toBeVisible();
  });

  test('Purchase and service show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the purchase and service paths are the generic tool-index forms - the 4,000,000¢ capital, 2 kW draw, 60-head gate and the 240,000¢ annual upkeep are never previewed together',
    );
    await expect(office.getByText(/240,000/)).toBeVisible();
  });

  test('Nightly results and condition events appear in the log.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: /Nightly farm log \(0\)/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the log is empty and no scraper execution or condition event is rendered with its outcome - the notices are engine sentences with no herd and no kilograms attributed',
    );
    await expect(office.getByText(/Auto scraper/).first()).toBeVisible();
  });

  test('The manure-stream reduction is visible and attributed to the scraper.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      "gap: the pen does not exist as a UI entity - the Manure desk lists lagoons, pits and stockpiles but no per-herd manure stock, the herd projection drops manureKg, and the scraper's notice names neither herd nor kilograms",
    );
    await expect(
      office.getByRole('region', { name: /pen cleanliness/i }),
    ).toBeVisible();
  });

  test('Power loss or a worn condition stops it with a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no scraper asset there is no stopped-machine state and no named next action - the power panel reports aggregate load and paused assets only',
    );
    await expect(office.getByText(/Check power/)).toBeVisible();
  });

  test('The 60-head minimum and cap are enforced clearly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the 60-head gate and the asset cap appear only after a refusal, and the cap header renders only once an asset exists',
    );
    await expect(office.getByText(/60 head/)).toBeVisible();
    await expect(office.getByText(/of 20|asset cap/i)).toBeVisible();
  });

  test('Labour saved and remaining appear in the crew panel.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(
      page.getByText(/employed · wages, skills, and standing duties/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the crew panel carries no automation labour line - 1 h saved and 0.25 h kept live only in the Equipment desk header and card',
    );
    await expect(page.getByText(/1 h\/day saved/)).toBeVisible();
    await expect(page.getByText(/0\.25 h still/)).toBeVisible();
  });

  test('Resale updates cash and NAV once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no scraper asset exists, so no resale line, single cash/NAV update or unbound-rule statement is shown',
    );
    await expect(office.getByText(/unbound/i).first()).toBeVisible();
  });

  test('The scraper card states condition as a percentage with a text state, the 2 kW load against supply, the bound rule and the last run in player words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    // The rule catalogue carries the player-words summary...
    await expect(office.getByText(/Keeps a bound work order running/)).toBeVisible();
    test.fail(
      true,
      'gap: no scraper card exists with a text condition state, the 2 kW against supply, the bound rule in player words and a last run - the rule is a raw overnight_work_continuation badge on the asset card',
    );
    await expect(office.getByText(/2 kW of/)).toBeVisible();
  });

  test('Buy and Service preview the cash line, the power change and the effect before confirmation, and the receipt settles each once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the generic tool-index forms preview nothing about capital, power or manure relief, and the receipt does not settle each once',
    );
    await expect(office.getByText(/cash before/i)).toBeVisible();
  });

  test('The 40% reduction is labelled an estimate until the weekly settled delta, and a missing delta is not shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no manure delta is shown at all, so the 40% removal is neither labelled an estimate nor replaced by a settled weekly figure - and a missing delta has no "no change" state',
    );
    await expect(office.getByText(/about 40%/)).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('At 360 px the card and dialogs do not overflow horizontally, and axe is clean with the purchase dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no purchase dialog to open, and the rule Edit/Cancel pair shares one line instead of wrapping',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Purchase dialog' }),
    ).toBeVisible();
  });

  test('A night that did not scrape reads "no change - no power / no rule / worn out", never an avoided-manure figure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: /Nightly farm log/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a no-op night is recorded as an execution (asset_executed:auto_scraper) while the nightly log stays silent - there is no "no change" wording and no avoided-manure figure to guard against',
    );
    await expect(office.getByText(/no change -/)).toBeVisible();
  });
});

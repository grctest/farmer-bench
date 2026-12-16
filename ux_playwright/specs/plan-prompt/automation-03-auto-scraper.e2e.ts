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
 *
 * Results (prompt_results/entity-readiness/automation/auto-scraper):
 * partially functional; findings 0 critical, 1 high, 4 medium, 6 low - the only
 * effect is `herd.manureKg * 0.6`, destroying 40% of the pool that feeds
 * manure storage and field nutrients with no destination or hygiene benefit
 * (AS-H1); service re-bills the annual fee per wear cycle (AS-M1), labour is
 * credited for worn or unbound assets (AS-M2), schemas hide `linkedId`/
 * `assetId` (AS-M3) and outage args are rejected (AS-M4).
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
      'gap: the purchase and service paths are the generic tool-index forms - the 4,000,000¢ capital, 2 kW draw, 60-head gate and the 240,000¢ annual upkeep are never previewed together; AS-M1 re-bills 240,000 c per ~100-night wear cycle (~1.12M/year against the advertised 240,000)',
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
      "gap: the pen does not exist as a UI entity - the Manure desk lists lagoons, pits and stockpiles but no per-herd manure stock, the herd projection drops manureKg, and the scraper's notice names neither herd nor kilograms; AS-H1 (High): the effect multiplies `herd.manureKg` by 0.6 with no storage credit, mass-ledger entry or hygiene benefit, so it removes mass from the pool that feeds storage, field application and paid removal",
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
      'gap: with no scraper asset there is no stopped-machine state and no named next action - the power panel reports aggregate load and paused assets only; the power gate itself is live (2 kW against backup, `power_unavailable` notice)',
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
      'gap: the 60-head gate (SCALE_NOT_MET) and the 20-asset cap (RECORD_CAP_EXCEEDED) appear only after a refusal, and the cap header renders only once an asset exists',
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
      'gap: the crew panel carries no automation labour line - 1 h saved and 0.25 h kept live only in the Equipment desk header and card; AS-M2 credits the saving and charges 450 c/night upkeep for a worn or rule-unbound scraper',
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
      'gap: no scraper asset exists, so no resale line, single cash/NAV update or unbound-rule statement is shown; the engine prices resale at capital x condition and posts once, but AS-L4 leaves the bound rule pointing at the sold asset',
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
      'gap: no scraper card exists with a text condition state, the 2 kW against supply, the bound rule in player words and a last run - the rule is a raw overnight_work_continuation badge on the asset card; AS-M3 hides `assetId`, which is needed to disambiguate the rule kind shared with the grain dryer and egg collector',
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
      'gap: the generic tool-index forms preview nothing about capital, power or manure relief, and the receipt does not settle each once; AS-L5 also leaves the engine service function without the 100%-condition guard the tool has',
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
      'gap: no manure delta is shown at all, so the 40% removal is neither labelled an estimate nor replaced by a settled weekly figure - and a missing delta has no "no change" state; the engine removes 40% of the standing pool per run (0.6 multiplier), not 40% of the accumulation rate',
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
      'gap: a no-op night is recorded as an execution (asset_executed:auto_scraper) while the nightly log stays silent - there is no "no change" wording and no avoided-manure figure to guard against; with no manure the effect returns no notes and no wear is charged, yet the execution row is not a no-op label',
    );
    await expect(office.getByText(/no change -/)).toBeVisible();
  });
});

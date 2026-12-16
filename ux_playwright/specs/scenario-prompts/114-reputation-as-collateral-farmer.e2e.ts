import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Reputation-as-collateral farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Standing ledger and counterparty cards
 * on the Finance desk, the elevator terms preview in the grain sale wizard,
 * the professional fee quote when hiring a vet or nutritionist, the
 * buyer-status card on the Market desk; suggestion cards ("Your elevator
 * standing qualifies for a better basis"); journal and inbox results.
 *
 * Analysis (Partially supported): a counterparty directory with bands, a
 * buyer-suspension label and a standing multiplier on the sale estimate
 * already exist, but they are split across the Neighbours desk, the Market
 * desk and the grain wizard with no Finance-desk standing strip, no
 * posted-versus-your-terms preview, no professional fee quote that states
 * whether a discount applied, no persistent default record and no recovery
 * planner.
 *
 * Results (prompt_results/agent-readiness-v6/reputation-as-collateral-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 2 medium, 0 low
 * (REP-01, REP-02); reputation is one persisted bounded authority that prices
 * sales, terms and blocks across outlets and defaults are remembered, but the
 * declared multiplier is not applied to every professional fee (REP-01) and a
 * score-band blacklist has no remediation path (REP-02).
 */
const prompt = loadPrompt('scenario-prompts/114-reputation-as-collateral-farmer.md');

/** The farm office dialog opened on the Neighbours desk. */
async function neighboursDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Neighbours');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Standing is shown per counterparty with its band and sources.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Counterparties', { exact: true })).toBeVisible();
    await expect(office.getByText(/\d+ of \d+ records/)).toBeVisible();
    test.fail(
      true,
      'gap: rows show a bare standing number and a risk badge - band words (Trusted/Watch/Suspended) and source lines ("3 settled contracts, 0 late payments") are never rendered',
    );
    await expect(office.getByText(/Trusted|Suspended/).first()).toBeVisible();
    await expect(
      office.getByText(/settled contracts|late payments/).first(),
    ).toBeVisible();
  });

  test('The elevator terms preview shows posted versus your terms before the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Buyer standing', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no terms preview exists - the elevator block carries queue days, handling and freight only, with no posted basis beside the farm basis and no $/bu delta',
    );
    await expect(office.getByText(/posted/i).first()).toBeVisible();
    await expect(office.getByText(/\/bu/).first()).toBeVisible();
  });

  test('Each professional fee says whether a standing discount was applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Counterparties', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the vet and nutritionist multiplier is engine-only - no fee quote states "standing discount applied" or "no standing discount at this provider"; REP-01: the nutritionist and agronomist status readouts publish a price multiplier that never reaches cash (only the vet fee is discounted)',
    );
    await expect(office.getByText(/standing discount/i)).toBeVisible();
  });

  test('A suspended buyer names the reason and the alternative outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Buyer standing', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/No buyer standing reported|Not published \(/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the buyer card names a suspension band but links no alternative outlet and offers no remedy - the remedy lives only in the sale-gate banner; REP-02: a score-band blacklist has only a read-only enabling tool, unlike the persisted-list blacklist which has appeal_contract_default',
    );
    await expect(
      office.getByRole('button', { name: /alternative outlet|Try the co-op/i }),
    ).toBeVisible();
  });

  test('A default persists across seasons and shows what retires it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Counterparties', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: default memory has no UI - a Defaults count appears only if a raw record field carries one, and nothing shows a season, amount or retiring plan',
    );
    await expect(office.getByText(/seasons remaining/i)).toBeVisible();
    await expect(office.getByText(/payment plan/i)).toBeVisible();
  });

  test('Standing effects are reflected in NAV and the history explains each move.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no standing attribution exists in the NAV buckets (and the desk does not say so), and the history is a capped mention list whose reputation rows carry no signed delta or cause',
    );
    await expect(office.getByText(/\+\d+|-\d+/).first()).toBeVisible();
    await expect(office.getByText(/cause/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or counterparty id appears on the board, the terms preview or the fee quote; ids live only in a hover title or disclosure when they disambiguate two counterparties.', async ({
    page,
  }) => {
    await startFarm(page);
    await neighboursDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the board leads with raw ids in monospace - every row\'s identity is the id plus kind, with no band in its accessible name and no disclosure pattern',
    );
    await expect(
      page.getByRole('button', { name: /Trusted|Warm|Neutral/ }).first(),
    ).toBeVisible();
  });

  test('Every counterparty field is a picker and every money and multiplier value is bounded, unit-labelled ($, $/bu, signed %) and keeps tabular figures; an unpublished multiplier shows "not published" rather than a blank or a zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    // The buyer card already marks unpublished fields instead of zeroing them.
    await expect(
      office.getByText(/Not published \(|No buyer standing reported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no counterparty field is a picker with a band beside it, and no multiplier is bounded or shown as a signed percentage on the board',
    );
    await expect(office.getByText(/[+-]\d+%/).first()).toBeVisible();
  });

  test('The terms preview and the fee quote show current state (band, source summary) next to the choice, and the full deal - posted versus your terms, cash after - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Buyer standing', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: neither the terms preview nor a fee quote exists, so the band and source summary never sit beside the choice and no cash-after block precedes commitment',
    );
    await expect(office.getByText(/posted/i).first()).toBeVisible();
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('The sale, payment and fee dialogs end in an in-dialog receipt with the standing delta and the new band, and the board is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await neighboursDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the dialogs end in the generic receipt with no standing delta or new band, and the counterparty board has not been shown axe-clean (band words are missing, so card names cannot read the counterparty and band as shown)',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/standing delta/i).first()).toBeVisible();
  });

  test('A test names the behaviour: posted-versus-your-terms rendering, the applied/not-offered fee label, and the suspended-buyer remedy link.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await neighboursDesk(page);
    await expect(office.getByText('Buyer standing', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: none of the three behaviours is on screen - there is no posted-versus-your-terms table, no applied/not-offered fee label and no suspended-buyer remedy link',
    );
    await expect(office.getByText(/posted/i).first()).toBeVisible();
    await expect(office.getByText(/not offered/i).first()).toBeVisible();
    await expect(office.getByText(/alternative outlet/i).first()).toBeVisible();
  });
});

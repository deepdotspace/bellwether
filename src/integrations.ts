/**
 * Integration allowlist and billing.
 *
 * Only integrations listed here can be called through this app; any other name
 * answers 404. Every call needs a signed-in user.
 *
 * - 'developer': The app owner pays.
 * - 'user': The calling user pays.
 */

export const integrations: Record<
  string,
  { billing: 'developer' | 'user'; anonymous?: boolean }
> = {
  // Odds, price history and results (src/brief-core.ts, src/scoring.ts).
  polymarket: { billing: 'developer' },
  // Headlines for the Edition and market analysis (src/edition.ts, src/analyst.ts).
  newsapi: { billing: 'developer' },
  // The brief, the Edition and market analysis.
  anthropic: { billing: 'developer' },
  // The Edition and swing alert emails (src/brief-core.ts).
  email: { billing: 'developer' },
}

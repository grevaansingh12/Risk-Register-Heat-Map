# Security

## Reporting a vulnerability

Please report security issues privately, not in a public issue: use **Report a vulnerability** on this repository's Security tab, or email singhgrevaan@yahoo.com with "Security" in the subject. Include the URL, steps to reproduce and what you expected to happen. I aim to reply within 5 business days.

In scope: the code in this repository and the site it deploys to GitHub Pages. Out of scope: GitHub's own platform, denial of service by flooding, and reports from automated scanners with no demonstrated impact.

## How the Risk Register is hardened

**Untrusted input: backups and browser storage.** A JSON backup can come from anyone, and browser storage can be edited, so both go through the same strict validator (`src/model/store.ts`). Files over 1 MB or with more than 500 risks are refused. Every field is type-checked and rebuilt from scratch: text is length-capped and stripped of control and bidirectional-override characters (which can make text display differently from what is stored), dates must be real calendar dates, choices must come from fixed lists, and IDs must be short, simple and unique. Before this change, a crafted backup could make the app crash every time it loaded. A render guard (`src/Guard.tsx`) now catches anything unexpected, lets the user download the saved data and resets to the sample instead of showing a blank page.

**Spreadsheet formula injection (CWE-1236).** In the CSV export, any text that starts with `=`, `+`, `-`, `@`, a tab or a carriage return, even after leading spaces, gets a `'` prefix so Excel and Google Sheets treat it as text. In the Excel export, user text is always written as a text cell; only the app's own score and ALE formulas are formulas.

**Dependencies.** `exceljs` is loaded only when the user exports to Excel, and its `uuid` dependency is overridden to a patched version (GHSA-w5hq-g745-h8pq).

**Content Security Policy.** Set in `index.html`: `default-src 'none'` with only the sources the page needs, no inline or third-party scripts, `object-src`, `frame-src`, `base-uri` and `form-action` all locked down, and Trusted Types enforced (`require-trusted-types-for 'script'`) so DOM-injection sinks like `innerHTML` can't be fed a string.

**Clickjacking.** GitHub Pages can't send `X-Frame-Options` or a `frame-ancestors` header, and `frame-ancestors` is ignored in a meta tag, so the page refuses to render inside another site's frame and shows a link to open it in its own tab instead.

**Supply chain.** GitHub Actions are pinned to full commit SHAs; the workflow starts with no token permissions and grants each job only what it needs; checkout doesn't keep the token; `npm ci --ignore-scripts` installs exactly the lockfile without running install scripts; `npm audit signatures` verifies package signatures; and the deploy fails on any high or critical advisory in shipped dependencies. Dependabot opens weekly update PRs for npm packages and the pinned actions.

**No secrets, no server.** The site is static: no backend, no API keys, no cookies, no analytics or third-party requests.

## Known limits

- GitHub Pages controls the response headers, so policies that only work as headers (`frame-ancestors`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`) can't be set. Moving to a host with header control (for example Cloudflare Pages or Netlify) would allow them.
- `style-src` allows only same-origin stylesheets; styles that libraries set from script go through the CSSOM, which CSP does not restrict.

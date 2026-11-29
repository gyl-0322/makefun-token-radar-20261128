# Launch Observatory

[![make.fun bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Live rank](https://make.fun/badge/token-radar-01/gyl-0322/makefun-token-radar-20261128/rank.svg)](https://make.fun/bounty/token-radar-01)
[![Live reward](https://make.fun/badge/token-radar-01/gyl-0322/makefun-token-radar-20261128/reward.svg)](https://make.fun/bounty/token-radar-01)

Offline protocol research dashboard for [make.fun token radar](https://make.fun/bounty/token-radar-01). **Not submitted.**

The model reads the supplied sealed snapshot, fits a robust category-relative market-cap/TVL multiple, shrinks sparse peer sets toward the global median, and applies bounded momentum and tracking-age factors. Each row shows a scenario interval, evidence quality and an explicit research plan. It does not predict a launch, allocation or return. Existing tokens and possible wrapped products have separate views.

## Build

Node 22.18+; no runtime dependencies or network.

```sh
node main.ts --input /input/snapshot.json --output out
node --test test/*.test.js
```

Open `out/dashboard/index.html`. Search, category/status/watchlist filters, sortable columns, pagination, protocol details and methodology work offline. `--preview` builds the page before screenshot capture; a normal build requires the three real screenshots shipped here and creates the dossier with the unmodified official vendor library.

Model source: `dashboard/model.js`. Generated board contains all snapshot protocols; the watchlist is retained, never re-inferred. Farm plans are $0 research and hypothetical small-use plans, not verified program eligibility or executed actions. The snapshots do not establish current fees, rewards, URLs, revenues or token issuance intentions.

Screenshots were captured from this implementation in a real local Chrome browser. They show the supplied 2026-11-14 snapshot. The official snapshot remains an external build input. The official vendor library and starter license retain their original notices. All other model and page code was written for this project.

A make.fun submission still needs owner-controlled authentication/signatures and a compliant dedicated build record. No private task brief, local harness history, wallet address or credentials are included in this repository.

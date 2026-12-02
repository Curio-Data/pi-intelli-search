# Documentation and Gallery Images

The [repository README](../../README.md) and its generated package views display the pipeline banner (`01.png`), download charts and sponsor banner. The native package's gallery image is the same pipeline banner; Architecture uses a more detailed illustration.

## `blog-banner.png`: Launch Blog Post Banner

The README formerly used this engraving-style banner to link to the [launch post](https://blog.curiodata.pro/posts/22-pi-intelli-search/). Its [Project Background section](../../README.md#project-background) now links to the post as text.

**Source:** Custom illustration (August 2026).

## `01.png`: Pipeline Diagram

A five-stage pipeline diagram (Search -> Fetch -> Extract -> Collate -> Cache And Suggest) arranged in a clockwise cycle, rendered in a pen-and-ink botanical illustration style.

The banner was drawn for the native `Pi` extension, hence the host named in the image. The MCP and DeepSeek Harness packages use the same five-stage engine.

**Source:** Custom illustration (created for v0.3.2).

## `06.png`: Comparison Infographic

Historical artwork, formerly used in the README and native package gallery. Its MiniMax M2.7 labels and per-session price are not current defaults or a cost estimate for an arbitrary session. Its description of other extensions as having no reusable cache does not apply to all the tools in the [dated comparison](../COMPARISON.md). The gallery entry in [`package.json`](../../package.json) now selects `01.png`.

**Source:** Custom illustration (created for v0.5.0). Replaced the previous `02.png` from v0.3.2.

## `07B.png`: Five-Stage Pipeline Infographic

The [Architecture pipeline overview](../ARCHITECTURE.md#pipeline-overview) displays the detailed `intelli_research` diagram formerly used in the README's pipeline section. Its five numbered stages are Search, Fetch, Extract, Collate and Cache Suggest. The stage labels name the defaults at the time of illustration: Perplexity Sonar for search and MiniMax M2.7 for extraction and collation. See [native model configuration](../PI-CONFIGURATION.md#model-configuration) for current selections.

### Regeneration

When regenerating `07B.png`, label all three model stages by their roles and omit model names and default badges.

**Source:** Custom illustration.

## Download Charts and Sponsor Banner

[`scripts/plot-downloads.mts`](../../scripts/plot-downloads.mts) generates `downloads-light.svg` and `downloads-dark.svg` for the README's [Downloads section](../../README.md#downloads). The [Sponsor section](../../README.md#sponsor) displays `sponsor.png`.

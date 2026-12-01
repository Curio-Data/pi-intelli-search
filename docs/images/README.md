# Documentation and Gallery Images

The [repository README](../../README.md) and its generated package views display the pipeline banner (`01.png`), download charts and sponsor banner. Architecture and the `Pi` package gallery use different pipeline illustrations.

## `blog-banner.png`: Launch Blog Post Banner

The README formerly used this engraving-style banner to link to the [launch post](https://blog.curiodata.pro/posts/22-pi-intelli-search/). Its [Documentation section](../../README.md#documentation) now links to the post as text.

**Source:** Custom illustration (August 2026).

## `01.png`: Pipeline Diagram

A five-stage pipeline diagram (Search -> Fetch -> Extract -> Collate -> Cache And Suggest) arranged in a clockwise cycle, rendered in a pen-and-ink botanical illustration style.

**Source:** Custom illustration (created for v0.3.2).

## `06.png`: Comparison Infographic

The `pi.image` field in [`package.json`](../../package.json) selects this illustration for the [`Pi` package gallery](https://pi.dev/packages/@curio-data/pi-intelli-search). Formerly embedded in the README, it compares `intelli-search` with a single-fetch workflow. The seven labels expand the fetch and cache operations of the five-stage pipeline for comparison.

**Source:** Custom illustration (created for v0.5.0). Replaced the previous `02.png` from v0.3.2.

## `07B.png`: Five-Stage Pipeline Infographic

The [Architecture pipeline overview](../ARCHITECTURE.md#pipeline-overview) displays the detailed `intelli_research` diagram formerly used in the README's pipeline section. Its five numbered stages are Search, Fetch, Extract, Collate and Cache Suggest. The search label names the default model at the time of illustration; the model is configurable.

### Regeneration

When regenerating `07B.png`, label the search stage "Configured Search Model" rather than a model name to avoid tying the artwork to future defaults.

**Source:** Custom illustration.

## Download Charts and Sponsor Banner

[`scripts/plot-downloads.mts`](../../scripts/plot-downloads.mts) generates `downloads-light.svg` and `downloads-dark.svg` for the README's [Downloads section](../../README.md#downloads). The [Sponsor section](../../README.md#sponsor) displays `sponsor.png`.

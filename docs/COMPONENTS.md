# Third-Party Components

This document lists third-party software used by the native `pi-intelli-search` extension and standalone Model Context Protocol (MCP) package, along with their licences and provenance. Third-party runtime packages are consumed as dependencies, not copied into repository-owned source. The standalone build bundles only the shared engine and adapter source and leaves third-party packages external (`scripts/build-mcp.mjs`).

## Capability Map

The map distinguishes shared dependencies from native-only peers and MCP-only runtime dependencies. Acronyms used across this document:

| Acronym | Expansion |
|---|---|
| TLS | Transport Layer Security |
| HTTP | Hypertext Transfer Protocol |
| HTML | Hypertext Markup Language |
| DOM | Document Object Model |
| LLM | large language model |
| API | application programming interface |
| JSON | JavaScript Object Notation |
| TUI | terminal user interface |
| SDK | software development kit |
| stdio | standard input/output |
| MCP | Model Context Protocol |

| Capability | Dependency | Where It Is Used |
|---|---|---|
| Fetch pages using a browser TLS and HTTP profile | Wreq-js | Both packages |
| Convert HTML to Markdown | Defuddle | Both packages |
| Provide the document on which Defuddle operates | Linkedom | Both packages |
| Call models through the host's authentication system | Pi AI | Native host |
| Register extension tools and handle host events | Pi Coding Agent | Native host |
| Display progress in the terminal | Pi TUI | Native host |
| Define tool inputs and JSON schemas | TypeBox | Native peer and standalone runtime dependency |
| Serve tools, report progress and receive cancellation over stdio | MCP Server SDK | Standalone server |

## Runtime Dependencies

Both engine packages declare these dependencies. The package manager installs them separately from the project's own code.

### `wreq-js`

- **Repository:** https://github.com/sqdshguy/wreq-js
- **Attribution:** The installed manifest names Oleksandr Herasymov as author. The package licence names `will-work-for-meal` and Oleksandr Herasymov as copyright holders; the project's [NOTICE](../NOTICE) names `sqdshguy`.
- **Licence:** MIT
- **Usage:** Browser-grade TLS/HTTP fingerprinting for page fetching in `src/core/fetch.ts`. [_wreq-js_](https://github.com/sqdshguy/wreq-js) provides the shared fetch transport.

### `defuddle`

- **Repository:** https://github.com/kepano/defuddle
- **Author:** Kepano
- **Licence:** MIT
- **Usage:** [_Defuddle_](https://github.com/kepano/defuddle) extracts HTML content through `defuddle/node` in `src/core/fetch.ts`, stripping navigation, ads and sidebars to produce Markdown.
- **Transitive dependencies:** Defuddle's MathML conversion is provided by `mathml-to-latex` 1.8.0 (MIT), whose converter loads the Extensible Markup Language (XML) parser `@xmldom/xmldom` 0.9.12 (MIT) externally rather than embedding a private copy. The 0.15.0 security review covers exactly this parser provenance; see [the compatibility matrix](COMPATIBILITY.md#release-candidate-verification) for the audited versions.

### `linkedom`

- **Repository:** https://github.com/WebReflection/linkedom
- **Author:** Andrea Giammarchi
- **Licence:** ISC
- **Usage:** [_Linkedom_](https://github.com/WebReflection/linkedom) supplies the `document` object consumed by Defuddle's Node.js mode in `src/core/fetch.ts`.

## Peer Dependencies

The hosting `Pi` runtime provides these packages; the native extension does not bundle them. For the three `@earendil-works` packages, MIT below is the manifest declaration. It differs from the project's `NOTICE`; see [Licence Compliance](#license-compliance) before redistributing them.

### `typebox`

- **Repository:** https://github.com/sinclairzx81/typebox
- **Author:** Sinclair
- **Licence:** MIT
- **Usage:** [_TypeBox_](https://github.com/sinclairzx81/typebox) supplies JSON Schema and parameter type definitions for tool inputs. The native extension uses the host peer; the standalone server declares its own runtime dependency.

### `@earendil-works/pi-ai`

- **Repository:** https://github.com/earendil-works/pi
- **Author:** Mario Zechner
- **Licence:** MIT
- **Usage:** Native LLM calls use `Pi`'s authentication system through the required `ctx.modelRegistry.streamSimple()` facade; a host without that facade receives a version error. See [Native Models and Authentication](ARCHITECTURE.md#native-models-and-authentication) for the supported host boundary.
- **Compatibility:** Host interfaces also supply the provider data used for [citation recovery](ARCHITECTURE.md#native-citation-harvesting). See the [native compatibility matrix](COMPATIBILITY.md#native-pi-extension-curio-datapi-intelli-search) for the versions tested.

### `@earendil-works/pi-coding-agent`

- **Repository:** https://github.com/earendil-works/pi
- **Author:** Mario Zechner
- **Licence:** MIT
- **Usage:** Extension API types (`ExtensionAPI`, `ExtensionContext`, event types).

### `@earendil-works/pi-tui`

- **Repository:** https://github.com/earendil-works/pi
- **Author:** Mario Zechner
- **Licence:** MIT
- **Usage:** Tool-output progress rendering via `Text`. Supplied as a peer dependency by the hosting `Pi` runtime.

## Standalone Package

The `@curio-data/mcp-intelli-search` artefact shares the fetch dependencies above but declares `typebox` as a runtime dependency rather than a host peer. It neither installs nor imports `Pi` libraries. Third-party packages remain external to its bundle, preserving native fetch assets and their package-level licences.

### `@modelcontextprotocol/server`

- **Repository:** https://github.com/modelcontextprotocol/typescript-sdk
- **Author:** Anthropic, PBC and contributors
- **Licence:** The installed manifest declares Apache-2.0. The shipped `LICENSE` states that contributions originally licensed under MIT remain under MIT where the authors have not granted relicensing consent.
- **Usage:** Model Context Protocol serving over standard input/output (stdio): tool registration, input-schema validation, progress notifications, cancellation and transport framing. The software development kit (SDK) is declared only by the standalone package and never enters the native extension's runtime. The companion `@modelcontextprotocol/client` package is a development dependency used by the protocol test suite. Both are lockfile-pinned at 2.3.1.

[_esbuild_](https://esbuild.github.io/) bundles the internal engine and adapter source during development. Its [source repository](https://github.com/evanw/esbuild) is MIT-licensed. It is a root development dependency, not a standalone runtime dependency. The standalone inference adapter uses the built-in fetch transport against the [_OpenRouter_](https://openrouter.ai) API; no provider SDK is bundled.

<a id="license-compliance"></a>
## Licence Compliance

The native extension and standalone server ship the project's [licence](../LICENSE) and [attribution notice](../NOTICE). This inventory describes the named packages, not every transitive library or native binary.

For the three `@earendil-works/pi-*` peers listed above, the installed package manifests declare MIT, while the project's `NOTICE` lists Apache-2.0. That discrepancy remains unresolved. Check the upstream licence and attribution for the versions being redistributed rather than treating this inventory as a compliance determination.

## Original Code

The project code is licensed under Apache-2.0. The generated top-level domain list in [`src/core/tlds.ts`](../src/core/tlds.ts) is external data used to recognise possible source addresses. Its header identifies the IANA root zone list and the version used. The runtime packages listed above retain their separate licences.

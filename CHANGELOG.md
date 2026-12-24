# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.7] - 2026-12-24

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.3.3` (from `0.3.2`), which also moves
  `falkordb` to `0.12`.
- Requests to the language model no longer follow HTTP redirects. A server at `llmEndpoint` that
  answers with a redirect is now an error; use its final URL as `llmEndpoint`.
  (FalkorDB/text-to-cypher#292)

## [0.2.6] - 2026-12-08

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.3.2` (from `0.3.1`), which also moves `genai`
  to `0.7.7` and `falkordb` to `0.11.4`. Changes that reach the Node.js bindings:
  - **Errors after self-healing**: when the query runs but no answer can be generated from its
    result, even after self-healing, the response now has `status: "error"` and an `error`
    message (with `tokenUsage`) instead of `status: "success"` with no answer.
    (FalkorDB/text-to-cypher#253)
  - **Model listing keys**: `listModels`/`listModelsByProvider` send the client's `apiKey` only
    to the provider of the client's `model`; other providers use their own environment variable.
    (FalkorDB/text-to-cypher#248)
  - **Model listing with `llmEndpoint`**: only the endpoint's models are returned, under the
    provider of the client's model, without the curated catalog; an endpoint that can't be
    listed rejects instead of returning the catalog. A model name that names no provider is
    listed with Ollama's protocol, the one it chats with, and the error suggests `openai::<name>`
    for an OpenAI-compatible server. (FalkorDB/text-to-cypher#253) In `listModels`, an
    OpenAI-compatible endpoint's models keep the `openai::` prefix, so a returned name can be
    passed back as `model`.
  - **Query cleaning and validation**: valid generated queries are no longer broken or rejected
    by the cleaner and the validator. (FalkorDB/text-to-cypher#249)
  - **Results**: path values are parsed instead of failing, and text values are escaped in the
    results given to the model. (FalkorDB/text-to-cypher#250)
  - **UDFs** (`discoverUdfs`): functions are listed to the model under the names they must be
    called by. (FalkorDB/text-to-cypher#255)
- Model names are normalized with the library's own `normalize_model_name`, so `provider:model`
  now also works for `groq`, `cohere`, `deepseek` and `xai`, and with the provider in any letter
  case (`Anthropic:claude-3`). In `provider::model` the provider must still be lowercase.

- Building from source needs Rust 1.95 or newer (`rust-version` in `Cargo.toml`), the minimum
  of `text-to-cypher` 0.3.2 and `falkordb` 0.11.4.

### Added
- `listModelsByProvider` accepts `groq`, `cohere`, `deepseek` and `xai`, the providers
  `listModels` already returns models for.

## [0.2.5] - 2026-11-23

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.3.1` (from `0.2.7`), which also moves `genai`
  to `0.7.5`. Changes that reach the Node.js bindings:
  - **Schema discovery** (`discoverSchema`, and the schema given to the model): properties holding
    `localdatetime`, `date`, `localtime`, `duration` and `vecf32` values were silently left out of
    the schema; they are now reported as `DateTime`, `Date`, `Time`, `Duration` and `Vector`.
    Labels and relationship types that need escaping (spaces, dashes) are now discovered instead
    of failing silently.
  - **Query validation**: `DROP`/`DELETE` inside string literals, comments or escaped names (e.g.
    `WHERE n.note = 'please delete'`) no longer get a generated query rejected as dangerous.
  - **Result formatting**: temporal values are rendered as ISO strings, maps and vectors are
    formatted cleanly, and property keys are escaped in results passed to the model.

### Fixed
- README: the `discoverSchema` example used `nodes`/`relationships`; the JSON fields are
  `entities` and `relations`.

## [0.2.4] - 2026-08-03

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.2.7`. Picks up normalization of FalkorDB
  parameter headers in LLM-generated Cypher (missing `CYPHER` keyword and comma-separated
  parameter pairs no longer cause parse errors, e.g. with gpt-5 / gpt-5-mini).
- Synced bundled `templates/` with upstream `0.2.7` (adds `falkordb_reference.txt`).

## [0.2.1] - 2026-07-05

### Added
- **Answer confidence**: responses now include a model self-reported confidence score (0-100)
  for each answer.

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.2.2` (readable shortest-path results and the
  new answer-confidence feature). The change is backward-compatible — it only adds the optional
  `confidence?: number` field to `TextToCypherResponse`.

## [0.2.0] - 2026-06-21

### Added
- **UDF context**: surface a FalkorDB instance's user-defined functions to the model so generated
  Cypher can call them (`RETURN library.function(...)`). New `ClientOptions` fields:
  - `discoverUdfs?: boolean` — discover instance UDFs via `GRAPH.UDF LIST` during query generation
    (off by default; client-level, also applies to `cypherOnly`).
  - `udfs?: UdfLibraryInput[]` — a caller-supplied catalog (takes precedence over `discoverUdfs`)
    to avoid an extra discovery round-trip when the UDF list is already known.

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.2.0` (UDF context + falkordb-rs `0.9.0`). The
  binding's existing public TypeScript API is unchanged; the new options are additive and opt-in.

## [0.1.18] - 2026-06-20

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.1.21` — brings falkordb-rs `0.8.9`, a
  read-only retry policy, and gated FalkorDB tracing under the hood. The binding's public TypeScript
  API is unchanged (patch release).

### CI
- Re-enabled the macOS **x64** and **universal-apple-darwin** release targets (previously disabled).

## [0.1.17] - 2026-06-10

### Added
- Added `llmEndpoint` client option for OpenAI-compatible local providers such as LM Studio.
- Added support for `openai:` single-colon model prefixes in addition to `openai::`.

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.1.20`.

## [0.1.16] - 2026-06-03

### Added
- New `examples/token-usage.js` example demonstrating how to read aggregated
  `tokenUsage` (`promptTokens`, `completionTokens`, `totalTokens`) from responses for
  both the full `textToCypher` pipeline and the generation-only `cypherOnly` path.
- README and examples documentation for token-usage tracking and a clearer note that
  model discovery merges each provider's live list with a curated static catalog.

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.1.19`. `listModels()` /
  `listModelsByProvider()` now merge live provider results with a curated static model
  catalog, so providers with a curated list return their well-known models even when no
  matching API key is configured.

## [0.1.15] - 2026-06-02

### Added
- Token usage reporting: `TextToCypherResponse` now includes an optional `tokenUsage`
  field aggregating `promptTokens`, `completionTokens`, and `totalTokens` across all LLM
  calls made while serving a request (cypher generation, final answer, self-healing
  retries, and skill tool-call rounds). Present on successful responses and omitted when
  no tokens were consumed.

### Changed
- Bumped the `text-to-cypher` Rust dependency to `0.1.18`.

## [0.1.10] - 2026-01-12

### Added
- Model discovery functionality with two new methods:
  - `listModels()` - Lists all available AI models across all providers
  - `listModelsByProvider(provider)` - Lists models from a specific provider (OpenAI, Anthropic, Gemini, Ollama)
- Comprehensive model list covering:
  - OpenAI models (GPT-4o, GPT-4 Turbo, GPT-3.5 Turbo, etc.)
  - Anthropic Claude models (Claude 3.5 Sonnet, Claude 3 Opus, etc.)
  - Google Gemini models (Gemini 2.0 Flash, Gemini 1.5 Pro, etc.)
  - Ollama models (Llama 2, Llama 3, Mixtral, Phi-3)
- New example file `examples/list-models.js` demonstrating model discovery
- Documentation section in README.md for Model Discovery API
- Test coverage for model listing functionality

## [0.1.0] - 2025-12-23

### Added
- Initial release of @falkordb/text-to-cypher
- NAPI-RS bindings for the text-to-cypher Rust library
- `TextToCypher` class with the following methods:
  - `textToCypher(graphName, question)` - Convert natural language to Cypher and execute
  - `textToCypherWithMessages(graphName, messages)` - Support for conversation history
  - `cypherOnly(graphName, question)` - Generate Cypher without execution
  - `discoverSchema(graphName)` - Discover and return graph schema
- TypeScript definitions for all public APIs
- Comprehensive documentation:
  - README.md with usage examples
  - INTEGRATION.md for FalkorDB Browser integration
  - CONTRIBUTING.md for developers
- Examples:
  - basic-usage.js - JavaScript example
  - typescript-usage.ts - TypeScript example
- Test suite using Vitest
- GitHub Actions CI/CD:
  - Build workflow for multiple platforms (Linux, macOS, Windows)
  - Test workflow
  - Release workflow with automatic npm publishing
- Support for multiple AI models:
  - OpenAI (GPT-4, GPT-4 Turbo, GPT-4o Mini, etc.)
  - Anthropic (Claude 3)
  - Google (Gemini)
- Pre-built binaries for:
  - Linux x64 (glibc and musl)
  - Linux ARM64 (glibc and musl)
  - macOS x64 (Intel)
  - macOS ARM64 (Apple Silicon)
  - Windows x64

### Technical Details
- Built with NAPI-RS for high-performance native Node.js bindings
- Async/await support throughout the API
- Proper error handling and propagation from Rust to JavaScript
- Zero runtime dependencies

[0.2.1]: https://github.com/FalkorDB/text-to-cypher-node/releases/tag/v0.2.1
[0.2.0]: https://github.com/FalkorDB/text-to-cypher-node/releases/tag/v0.2.0
[0.1.18]: https://github.com/FalkorDB/text-to-cypher-node/releases/tag/v0.1.18
[0.1.17]: https://github.com/FalkorDB/text-to-cypher-node/releases/tag/v0.1.17
[0.1.16]: https://github.com/FalkorDB/text-to-cypher-node/releases/tag/v0.1.16
[0.1.15]: https://github.com/FalkorDB/text-to-cypher-node/releases/tag/v0.1.15
[0.1.0]: https://github.com/FalkorDB/text-to-cypher-node/releases/tag/v0.1.0

/**
 * Tests for text-to-cypher-node
 *
 * These tests don't require a live FalkorDB instance or API keys by default.
 * Live provider model discovery tests are skipped unless API key env vars are set.
 */

import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TextToCypher } from '../index';
import type { TextToCypherResponse, TokenUsage } from '../index';

describe('TextToCypher', () => {
  describe('constructor', () => {
    it('should create a new instance with valid options', () => {
      const client = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: 'test-key',
        falkordbConnection: 'falkor://localhost:6379',
      });

      expect(client).toBeInstanceOf(TextToCypher);
    });

    it('should accept different AI models', () => {
      const models = [
        'gpt-4o-mini',
        'gpt-4o',
        'openai:local-model',
        'anthropic:claude-3',
        'gemini:gemini-2.0-flash-exp',
        'groq:llama-3.1-8b-instant',
        'Anthropic:claude-3',
        'ollama:llama3:8b',
      ];

      models.forEach((model) => {
        const client = new TextToCypher({
          model,
          apiKey: 'test-key',
          falkordbConnection: 'falkor://localhost:6379',
        });
        expect(client).toBeInstanceOf(TextToCypher);
      });
    });

    it('should accept a custom LLM endpoint', () => {
      const client = new TextToCypher({
        model: 'openai::local-model',
        apiKey: 'test-key',
        falkordbConnection: 'falkor://localhost:6379',
        llmEndpoint: 'http://localhost:1234/v1',
      });

      expect(client).toBeInstanceOf(TextToCypher);
    });

    it('should accept discoverUdfs', () => {
      const client = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: 'test-key',
        falkordbConnection: 'falkor://localhost:6379',
        discoverUdfs: true,
      });

      expect(client).toBeInstanceOf(TextToCypher);
    });

    it('should accept a caller-supplied udfs catalog', () => {
      const client = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: 'test-key',
        falkordbConnection: 'falkor://localhost:6379',
        udfs: [
          {
            name: 'geo',
            functions: [
              { name: 'distance' },
              { name: 'within', signatureHint: '(a, b)', description: 'point in region' },
            ],
          },
        ],
      });

      expect(client).toBeInstanceOf(TextToCypher);
    });

    it('should accept both udfs and discoverUdfs together', () => {
      const client = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: 'test-key',
        falkordbConnection: 'falkor://localhost:6379',
        discoverUdfs: true,
        udfs: [{ name: 'mylib', functions: [{ name: 'Foo' }] }],
      });

      expect(client).toBeInstanceOf(TextToCypher);
    });
  });

  describe('API methods', () => {
    let client: TextToCypher;

    beforeEach(() => {
      client = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: 'test-key',
        falkordbConnection: 'falkor://localhost:6379',
      });
    });

    it('should have textToCypher method', () => {
      expect(typeof client.textToCypher).toBe('function');
    });

    it('should have textToCypherWithMessages method', () => {
      expect(typeof client.textToCypherWithMessages).toBe('function');
    });

    it('should have cypherOnly method', () => {
      expect(typeof client.cypherOnly).toBe('function');
    });

    it('should have discoverSchema method', () => {
      expect(typeof client.discoverSchema).toBe('function');
    });

    // Note: These tests will fail if there's no actual FalkorDB connection
    // They are included to demonstrate the test structure
    it('should reject with error when connection fails', async () => {
      const client = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: 'invalid-key',
        falkordbConnection: 'falkor://invalid:9999',
      });

      await expect(client.textToCypher('test', 'test question')).rejects.toThrow();
    });
  });

  describe('message formatting', () => {
    let client: TextToCypher;

    beforeEach(() => {
      client = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: 'test-key',
        falkordbConnection: 'falkor://localhost:6379',
      });
    });

    it('should accept messages with different roles', async () => {
      const messages = [
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi' },
        { role: 'system', content: 'System message' },
      ];

      // This will fail without a real connection, but tests the interface
      await expect(client.textToCypherWithMessages('test', messages)).rejects.toThrow();
    });

    it('should reject invalid message roles', async () => {
      const messages = [{ role: 'invalid-role', content: 'Hello' }];

      await expect(client.textToCypherWithMessages('test', messages)).rejects.toThrow(
        /Invalid message role/
      );
    });
  });

  describe('Model Discovery', () => {
    let client: TextToCypher;
    const createLiveClient = (apiKey: string) =>
      new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey,
        falkordbConnection: 'falkor://localhost:6379',
      });

    beforeEach(() => {
      client = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: 'test-key',
        falkordbConnection: 'falkor://localhost:6379',
      });
    });

    it('should have listModels method', () => {
      expect(typeof client.listModels).toBe('function');
    });

    it('should have listModelsByProvider method', () => {
      expect(typeof client.listModelsByProvider).toBe('function');
    });

    (process.env.TEXT_TO_CYPHER_MODEL_DISCOVERY_API_KEY ? it : it.skip)(
      'should list all available models with live credentials',
      async () => {
        const liveClient = createLiveClient(process.env.TEXT_TO_CYPHER_MODEL_DISCOVERY_API_KEY!);
        const models = await liveClient.listModels();

        expect(Array.isArray(models)).toBe(true);
        expect(models.length).toBeGreaterThan(0);
      }
    );

    (process.env.OPENAI_API_KEY ? it : it.skip)(
      'should list OpenAI models with live credentials',
      async () => {
        const liveClient = createLiveClient(process.env.OPENAI_API_KEY!);
        const models = await liveClient.listModelsByProvider('openai');

        expect(Array.isArray(models)).toBe(true);
        expect(models.length).toBeGreaterThan(0);
      }
    );

    (process.env.ANTHROPIC_API_KEY ? it : it.skip)(
      'should list Anthropic models with live credentials',
      async () => {
        const liveClient = createLiveClient(process.env.ANTHROPIC_API_KEY!);
        const models = await liveClient.listModelsByProvider('anthropic');

        expect(Array.isArray(models)).toBe(true);
        expect(models.length).toBeGreaterThan(0);
      }
    );

    (process.env.GEMINI_API_KEY ? it : it.skip)(
      'should list Gemini models with live credentials',
      async () => {
        const liveClient = createLiveClient(process.env.GEMINI_API_KEY!);
        const models = await liveClient.listModelsByProvider('gemini');

        expect(Array.isArray(models)).toBe(true);
        expect(models.length).toBeGreaterThan(0);
      }
    );

    it('should handle Ollama when not running', async () => {
      // Ollama might not be running in CI, so we expect this to potentially fail
      try {
        const models = await client.listModelsByProvider('ollama');
        expect(Array.isArray(models)).toBe(true);
      } catch (error: any) {
        // Expected when Ollama is not running
        expect(error.message).toContain('Failed to list models');
      }
    });

    (process.env.OPENAI_API_KEY ? it : it.skip)(
      'should handle provider name case-insensitively',
      async () => {
        const liveClient = createLiveClient(process.env.OPENAI_API_KEY!);
        const modelsLower = await liveClient.listModelsByProvider('openai');
        const modelsUpper = await liveClient.listModelsByProvider('OPENAI');
        const modelsMixed = await liveClient.listModelsByProvider('OpenAI');

        expect(modelsLower).toEqual(modelsUpper);
        expect(modelsLower).toEqual(modelsMixed);
      }
    );

    it('should reject invalid provider', async () => {
      await expect(client.listModelsByProvider('invalid-provider')).rejects.toThrow(
        /Unknown provider/
      );
    });

    it('should name every supported provider when rejecting an unknown one', async () => {
      await expect(client.listModelsByProvider('invalid-provider')).rejects.toThrow(
        'openai, anthropic, gemini, ollama, groq, cohere, deepseek, xai'
      );
    });

    // listModels already returns Groq, Cohere, DeepSeek and xAI models; listModelsByProvider
    // accepts the same providers.
    it.each(['groq', 'cohere', 'deepseek', 'xai', 'XAI'])(
      'should accept %s as a provider',
      async (provider) => {
        const noKeyClient = new TextToCypher({
          model: 'gpt-4o-mini',
          apiKey: '',
          falkordbConnection: 'falkor://localhost:6379',
        });
        try {
          const models = await noKeyClient.listModelsByProvider(provider);
          expect(Array.isArray(models)).toBe(true);
        } catch (error: any) {
          // Without a key the provider may refuse the listing; the provider name itself is valid.
          expect(error.message).not.toContain('Unknown provider');
          expect(error.message).toContain('Failed to list models');
        }
      },
      30000
    );

    // text-to-cypher >= 0.1.19 merges each provider's live list with a curated static
    // catalog, so catalog-backed providers return well-known models even without an API key.
    it('should return curated models without an API key', async () => {
      const noKeyClient = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: '',
        falkordbConnection: 'falkor://localhost:6379',
      });
      for (const provider of ['openai', 'anthropic', 'gemini']) {
        const models = await noKeyClient.listModelsByProvider(provider);
        expect(Array.isArray(models)).toBe(true);
        expect(models.length).toBeGreaterThan(0);
      }
    }, 30000);

    it('should aggregate curated models across providers without an API key', async () => {
      const noKeyClient = new TextToCypher({
        model: 'gpt-4o-mini',
        apiKey: '',
        falkordbConnection: 'falkor://localhost:6379',
      });
      const models = await noKeyClient.listModels();
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
      // Non-OpenAI providers are namespaced with a provider prefix.
      expect(models.some((model) => model.includes('::'))).toBe(true);
    }, 30000);
  });

  // text-to-cypher >= 0.3.2: a custom endpoint is one server for the provider of the client's
  // model, so only that provider is listed, with the endpoint's own models.
  describe('Model Discovery with a custom endpoint', () => {
    let server: Server;
    let endpoint: string;
    let requests: { url: string; authorization?: string }[];

    beforeEach(async () => {
      requests = [];
      // An OpenAI-compatible server (like LM Studio or vLLM) that only serves GET /v1/models.
      server = createServer((req, res) => {
        requests.push({ url: req.url ?? '', authorization: req.headers.authorization });
        if (req.method === 'GET' && req.url === '/v1/models') {
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(
            JSON.stringify({
              object: 'list',
              data: [
                { id: 'local-model-a', object: 'model' },
                { id: 'local-model-b', object: 'model' },
              ],
            })
          );
          return;
        }
        res.writeHead(404, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'not found' } }));
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
    });

    afterEach(async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    });

    const endpointClient = (model: string) =>
      new TextToCypher({
        model,
        apiKey: 'local-key',
        falkordbConnection: 'falkor://localhost:6379',
        llmEndpoint: endpoint,
      });

    it('should list only the endpoint models under the model provider', async () => {
      const models = await endpointClient('openai:local-model-a').listModels();

      // The curated catalog is not added, and the names keep `openai::` so they can be passed
      // back as `model` (a bare `local-model-a` would be used with Ollama's protocol).
      expect(models.sort()).toEqual(['openai::local-model-a', 'openai::local-model-b']);
      expect(requests.every((request) => request.authorization === 'Bearer local-key')).toBe(true);
    }, 30000);

    it('should list the endpoint models for the model provider only', async () => {
      const client = endpointClient('openai:local-model-a');

      expect((await client.listModelsByProvider('openai')).sort()).toEqual([
        'local-model-a',
        'local-model-b',
      ]);
    }, 30000);

    it('should reject when the endpoint cannot be listed', async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));

      await expect(endpointClient('openai:local-model-a').listModels()).rejects.toThrow(
        /Failed to list models/
      );
    }, 30000);

    // text-to-cypher >= 0.3.3: a redirect could send the key and the prompt to another host.
    it('should not follow a redirect from the endpoint', async () => {
      const redirecting = createServer((_req, res) => {
        res.writeHead(307, { location: `${endpoint}/models` });
        res.end();
      });
      await new Promise<void>((resolve) => redirecting.listen(0, '127.0.0.1', resolve));
      try {
        const client = new TextToCypher({
          model: 'openai:local-model-a',
          apiKey: 'local-key',
          falkordbConnection: 'falkor://localhost:6379',
          llmEndpoint: `http://127.0.0.1:${(redirecting.address() as AddressInfo).port}/v1`,
        });

        await expect(client.listModels()).rejects.toThrow(/Failed to list models/);
        expect(requests).toEqual([]);
      } finally {
        await new Promise<void>((resolve) => redirecting.close(() => resolve()));
      }
    }, 30000);

    it('should hint at openai:: when a name without a provider meets an OpenAI-only endpoint', async () => {
      // A name that names no provider is used with Ollama's protocol, which this server lacks.
      await expect(endpointClient('Qwen/Qwen2.5-7B-Instruct').listModels()).rejects.toThrow(
        "name it 'openai::Qwen/Qwen2.5-7B-Instruct'"
      );
    }, 30000);
  });

  describe('TokenUsage', () => {
    it('should expose an optional tokenUsage field on the response type', () => {
      const usage: TokenUsage = {
        promptTokens: 10,
        completionTokens: 5,
        totalTokens: 15,
      };

      const response: TextToCypherResponse = {
        status: 'success',
        answer: 'ok',
        tokenUsage: usage,
      };

      expect(response.tokenUsage).toBeDefined();
      expect(response.tokenUsage?.promptTokens).toBe(10);
      expect(response.tokenUsage?.completionTokens).toBe(5);
      expect(response.tokenUsage?.totalTokens).toBe(15);
    });

    it('should allow responses without tokenUsage', () => {
      const response: TextToCypherResponse = {
        status: 'error',
        error: 'boom',
      };

      expect(response.tokenUsage).toBeUndefined();
    });
  });

  describe('Confidence', () => {
    it('should expose an optional confidence field on the response type', () => {
      const response: TextToCypherResponse = {
        status: 'success',
        answer: 'The cities are A, B, C, and D.',
        confidence: 100,
      };

      expect(response.confidence).toBe(100);
    });

    it('should allow responses without confidence', () => {
      const response: TextToCypherResponse = {
        status: 'success',
        answer: 'ok',
      };

      expect(response.confidence).toBeUndefined();
    });
  });
});

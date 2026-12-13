/**
 * Choices for a deployment on the Workers Free plan.
 * Source: developers.cloudflare.com/workers-ai/platform/pricing (checked 2026-12-13).
 */

/** Models that answer 403 (error 5035) without a paid billing method, so they are not listed. */
export const PAID_ONLY_MODEL_IDS: ReadonlySet<string> = new Set([
  "@cf/moonshotai/kimi-k2.6",
  "@cf/moonshotai/kimi-k2.7-code",
  "@cf/zai-org/glm-5.2",
  "@cf/zai-org/glm-5.3",
  "@cf/zai-org/glm-5.3-flash",
  "@cf/deepseek-ai/deepseek-v4-flash-0731",
  "@cf/deepseek-ai/deepseek-v4.1-flash-1017",
  "@cf/deepseek-ai/deepseek-v4-pro-0813",
  "@cf/thinkingmachines/inkling-2-small",
]);

/** Used, in this order, when the visitor has not picked a model of that type yet. */
export const PREFERRED_MODEL_IDS = {
  "Text Generation": ["@cf/google/gemma-4-26b-a4b-it", "@cf/zai-org/glm-4.7-flash"],
  "Text to Image": ["@cf/black-forest-labs/flux-2-klein-4b"],
} as const;

/** Models that think before answering unless told not to, which makes chat feel stuck. */
const THINKING_MODEL_IDS: ReadonlySet<string> = new Set([
  "@cf/google/gemma-4-26b-a4b-it",
  "@cf/zai-org/glm-4.7-flash",
]);

type Fetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** Wraps a Workers AI fetch so chat requests to thinking models answer directly. */
export const withThinkingDisabled = (modelId: string, baseFetch: Fetch): Fetch => {
  if (!THINKING_MODEL_IDS.has(modelId)) {
    return baseFetch;
  }
  return async (input, init) => {
    if (typeof init?.body !== "string") {
      return baseFetch(input, init);
    }
    const body = JSON.parse(init.body) as Record<string, unknown>;
    const response = await baseFetch(input, {
      ...init,
      body: JSON.stringify({ ...body, chat_template_kwargs: { enable_thinking: false } }),
    });
    // Out of quota would only fail again; anything else gets one try without the extra option.
    if (response.ok || response.status === 429) {
      return response;
    }
    return baseFetch(input, init);
  };
};

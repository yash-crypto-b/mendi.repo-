import OpenAI from "openai";
import { createPatch } from "diff";
import { config } from "../lib/config.js";
import { incrementTokenUsage } from "../lib/supabase.js";

function extractText(response) {
  if (response.output_text) {
    return response.output_text;
  }

  return response.output
    ?.flatMap((item) => item.content ?? [])
    .map((content) => content.text ?? "")
    .join("\n")
    .trim();
}

function fallbackPlan(instruction) {
  const content = `# Mendi proposal\n\n${instruction}\n`;

  return {
    files: [
      {
        path: "MENDI_PROPOSAL.md",
        previousContent: "",
        content
      }
    ],
    summary: "Created a proposal file because no OpenAI API key is configured."
  };
}

function parseGeneratedJson(text) {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  return JSON.parse(cleaned);
}

export async function generateChanges({ instruction, repo, files, githubId, userOpenAiKey }) {
  if (!config.openai.apiKey && !userOpenAiKey) {
    return fallbackPlan(instruction);
  }

  const openai = new OpenAI({
    apiKey: userOpenAiKey || config.openai.apiKey
  });

  const prompt = [
    "You are Mendi, an AI coding assistant for non-technical users.",
    "Return minimal, context-aware code changes as strict JSON.",
    "Schema: { \"summary\": string, \"files\": [{ \"path\": string, \"previousContent\": string, \"content\": string }] }.",
    "Do not include markdown fences. Preserve existing behavior unless the user asks otherwise.",
    "",
    `Repository: ${repo}`,
    `User instruction: ${instruction}`,
    "",
    "Relevant files:",
    JSON.stringify(files ?? [], null, 2)
  ].join("\n");

  const response = await openai.responses.create({
    model: config.openai.model,
    input: prompt,
    reasoning: { effort: "high" }
  });

  const usage = response.usage?.total_tokens ?? response.usage?.totalTokens ?? 0;
  await incrementTokenUsage(githubId, usage);

  const generated = parseGeneratedJson(extractText(response));

  return {
    ...generated,
    usage: {
      totalTokens: usage
    }
  };
}

export function addDiffs(changeSet) {
  return {
    ...changeSet,
    files: changeSet.files.map((file) => ({
      ...file,
      diff: createPatch(file.path, file.previousContent ?? "", file.content ?? "", "before", "after")
    }))
  };
}

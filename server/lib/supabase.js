import { createClient } from "@supabase/supabase-js";
import { config } from "./config.js";

let client;

export function getSupabase() {
  if (!config.supabase.url || !config.supabase.serviceRoleKey) {
    return null;
  }

  if (!client) {
    client = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: {
        persistSession: false
      }
    });
  }

  return client;
}

export async function upsertUserProfile(profile) {
  const supabase = getSupabase();

  if (!supabase) {
    return;
  }

  const { error } = await supabase.from("users").upsert(profile, {
    onConflict: "github_id"
  });

  if (error) {
    throw error;
  }
}

export async function incrementTokenUsage(githubId, totalTokens) {
  const supabase = getSupabase();

  if (!supabase || !githubId || !totalTokens) {
    return;
  }

  const { data } = await supabase
    .from("users")
    .select("token_usage")
    .eq("github_id", githubId)
    .maybeSingle();

  const nextUsage = Number(data?.token_usage ?? 0) + Number(totalTokens);

  const { error } = await supabase
    .from("users")
    .update({ token_usage: nextUsage, updated_at: new Date().toISOString() })
    .eq("github_id", githubId);

  if (error) {
    throw error;
  }
}

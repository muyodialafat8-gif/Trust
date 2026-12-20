
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const out = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json" }
  });

const hash = async (value: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(value)
      )
    )
  ).map(x => x.toString(16).padStart(2, "0")).join("");

Deno.serve(async req => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  if (req.method !== "POST") {
    return out({ error: "POST only" }, 405);
  }

  try {
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const body = await req.json();
    const action = String(body.action || "");
    const username = String(body.username || "").trim().toLowerCase();

    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
      return out({
        error: "Username must be 3–30 letters, numbers, dots, underscores or hyphens."
      }, 400);
    }

    const email = username + "@username.trust.invalid";

    if (action === "signup") {
      const name = String(body.full_name || "").trim();
      const password = String(body.password || "");
      const code = String(body.invite_code || "").trim();

      if (name.length < 2 || password.length < 10 || !code) {
        return out({
          error: "Enter your full name, a password of at least 10 characters and your invitation code."
        }, 400);
      }

      const { data: invite } = await db
        .from("trust_invites")
        .select("*")
        .eq("code_hash", await hash(code))
        .is("revoked_at", null)
        .maybeSingle();

      if (
        !invite ||
        invite.uses >= invite.max_uses ||
        (invite.expires_at && new Date(invite.expires_at) < new Date())
      ) {
        return out({
          error: "Invitation code invalid, expired or used."
        }, 403);
      }

      const { data: existing } = await db
        .from("trust_members")
        .select("user_id")
        .eq("username_norm", username)
        .maybeSingle();

      if (existing) {
        return out({ error: "Username already taken." }, 409);
      }

      const { data: created, error: createError } =
        await db.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: name,
            username
          }
        });

      if (createError || !created.user) {
        return out({
          error: createError?.message || "Signup failed."
        }, 400);
      }

      const { error: profileError } = await db
        .from("trust_members")
        .insert({
          user_id: created.user.id,
          username,
          full_name: name
        });

      if (profileError) {
        await db.auth.admin.deleteUser(created.user.id);
        return out({
          error: "Profile creation failed: " + profileError.message
        }, 500);
      }

      await db
        .from("trust_invites")
        .update({ uses: invite.uses + 1 })
        .eq("id", invite.id);

      await db
        .from("trust_accounts")
        .insert({
          owner_id: created.user.id,
          account_type: "personal"
        });

      const { data: login, error: loginError } =
        await db.auth.signInWithPassword({
          email,
          password
        });

      if (loginError || !login.session) {
        return out({ message: "Account created. Sign in now." });
      }

      return out({
        access_token: login.session.access_token,
        user: login.user,
        profile: {
          username,
          full_name: name,
          role: "member"
        }
      });
    }

    if (action === "login") {
      const { data, error } = await db.auth.signInWithPassword({
        email,
        password: String(body.password || "")
      });

      if (error || !data.user || !data.session) {
        return out({
          error: "Incorrect username or password."
        }, 401);
      }

      const { data: profile } = await db
        .from("trust_members")
        .select("username,full_name,role,is_active")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (!profile || !profile.is_active) {
        return out({ error: "Member account inactive." }, 403);
      }

      return out({
        access_token: data.session.access_token,
        user: data.user,
        profile
      });
    }

    return out({ error: "Unknown action." }, 400);

  } catch (error) {
    return out({ error: String(error) }, 500);
  }
});

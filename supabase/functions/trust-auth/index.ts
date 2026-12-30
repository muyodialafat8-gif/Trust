
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return response({ error: "Method not allowed" }, 405);
  }

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!url || !anonKey || !serviceKey) {
      return response({ error: "Server configuration incomplete" }, 500);
    }

    const admin = createClient(url, serviceKey);
    const auth = createClient(url, anonKey);

    const body = await req.json();
    const action = body.action;

    if (action === "signup") {
      const fullName = String(body.full_name || "").trim();
      const username = String(body.username || "")
        .trim()
        .toLowerCase();
      const password = String(body.password || "");

      if (fullName.length < 2 || fullName.length > 80) {
        return response({ error: "Enter a valid full name." }, 400);
      }

      if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        return response({
          error: "Username must be 3–24 characters using letters, numbers or underscores."
        }, 400);
      }

      if (password.length < 10 || password.length > 72) {
        return response({
          error: "Password must be at least 10 characters."
        }, 400);
      }

      const email = `${username}@username.trust.invalid`;

      const { data: existing } = await admin
        .from("profiles")
        .select("id")
        .ilike("username", username)
        .maybeSingle();

      if (existing) {
        return response({ error: "Username is already taken." }, 409);
      }

      const { data: created, error: createError } =
        await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
            username,
          },
        });

      if (createError || !created.user) {
        return response({
          error: createError?.message || "Registration failed."
        }, 400);
      }

      const { error: profileError } = await admin
        .from("profiles")
        .update({
          full_name: fullName,
          username,
        })
        .eq("id", created.user.id);

      if (profileError) {
        await admin.auth.admin.deleteUser(created.user.id);
        return response({ error: "Could not create member profile." }, 500);
      }

      const { data: login, error: loginError } =
        await auth.auth.signInWithPassword({
          email,
          password,
        });

      if (loginError || !login.session) {
        return response({ error: "Account created. Please sign in." }, 200);
      }

      return response({
        success: true,
        access_token: login.session.access_token,
        refresh_token: login.session.refresh_token,
        session: login.session,
        user: login.user,
      });
    }

    if (action === "login") {
      const username = String(body.username || "")
        .trim()
        .toLowerCase();
      const password = String(body.password || "");

      if (!/^[a-z0-9_]{3,24}$/.test(username) || !password) {
        return response({ error: "Invalid username or password." }, 400);
      }

      const email = `${username}@username.trust.invalid`;

      const { data, error } = await auth.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.session) {
        return response({ error: "Invalid username or password." }, 401);
      }

      return response({
        success: true,
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        session: data.session,
        user: data.user,
      });
    }

    return response({ error: "Unknown authentication action." }, 400);

  } catch {
    return response({ error: "An unexpected server error occurred." }, 500);
  }
});

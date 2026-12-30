
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return reply({ error: "Method not allowed." }, 405);
  }

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!url || !anonKey) {
      return reply({ error: "Server configuration incomplete." }, 500);
    }

    const authorization = req.headers.get("Authorization") || "";

    if (!authorization.startsWith("Bearer ")) {
      return reply({ error: "Please sign in first." }, 401);
    }

    const supabase = createClient(url, anonKey, {
      global: {
        headers: { Authorization: authorization },
      },
    });

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      return reply({ error: "Invalid login session." }, 401);
    }

    const body = await req.json();
    const action = String(body.action || "");
    const provider = String(body.provider || "").toLowerCase();

    if (action === "provider_status") {
      return reply({
        success: true,
        currency: "UGX",
        providers: {
          mtn: {
            name: "MTN Mobile Money",
            configured: false,
            mode: "not_connected",
          },
          airtel: {
            name: "Airtel Money",
            configured: false,
            mode: "not_connected",
          },
        },
        message: "Payment providers await secure server configuration."
      });
    }

    if (action === "initiate_payment") {
      const amount = Number(body.amount);
      const phone = String(body.phone || "").replace(/\s+/g, "");

      if (!["mtn", "airtel"].includes(provider)) {
        return reply({ error: "Choose MTN or Airtel Money." }, 400);
      }

      if (!Number.isFinite(amount) || amount <= 0) {
        return reply({ error: "Enter a valid UGX amount." }, 400);
      }

      if (!/^\+?256\d{9}$/.test(phone)) {
        return reply({
          error: "Enter a valid Ugandan mobile number, e.g. 2567XXXXXXXX."
        }, 400);
      }

      return reply({
        success: false,
        status: "not_configured",
        message:
          "Payment initiation is disabled. The provider's official API credentials and callback verification must be configured before money can move."
      }, 501);
    }

    return reply({ error: "Unknown payment operation." }, 400);

  } catch (error) {
    console.error("TRUST payment service error:", error);
    return reply({ error: "Payment service temporarily unavailable." }, 500);
  }
});
